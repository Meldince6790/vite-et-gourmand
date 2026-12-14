# Pré-production — Vite & Gourmand

Document décrivant l’environnement de pré-production tel qu’il est configuré dans le dépôt (Docker Compose, Dockerfiles, `.env.example`).  
Il est cohérent avec le `README.md` et `docs/livrables/documentation-technique.md`.

---

## 1. Objectif de l'environnement de pré-production

### Rôle

La pré-production permet d’exécuter l’application complète dans des conditions proches d’un déploiement réel : images de production, secrets externalisés, bases authentifiées, sondes de santé et redémarrage automatique des conteneurs.

Elle s’exécute localement via Docker Compose. Cette pile locale ne configure ni certificat TLS ni reverse proxy HTTPS. Le nom public `viteetgourmand.ooguy.com` est documenté dans le dépôt, dans le [déploiement en production](./deploiement-production.md). Il n’est pas une adresse de cette pile locale. Les adresses `localhost` de ce document restent celles de la préproduction.

### Objectifs recherchés

- Valider le fonctionnement de la stack (frontend, API, MariaDB, MongoDB) sans mode développement embarqué dans les images.
- Vérifier l’injection des variables d’environnement et le refus de démarrage lorsque les secrets critiques manquent.
- Contrôler l’ordre de démarrage (bases saines avant le backend).
- Disposer d’un socle reproductible. Ce socle a servi au déploiement public du 14 décembre 2026, documenté à part. Il ne le remplace pas : la production ajoute Caddy, le HTTPS et une publication des ports limitée à l’hôte.

### Différences avec un environnement de développement

| Aspect | Développement typique | Pré-production actuelle (dépôt) |
|--------|----------------------|----------------------------------|
| Frontend | Serveur Vite (`npm run dev`), hot-reload | Build Vite → fichiers `dist/` servis par **nginx** |
| Backend | Souvent bind mount + rechargement | Image figée, `NODE_ENV=production`, pas de bind mount applicatif |
| Dépendances Node | Toutes (y compris `devDependencies`) | Backend : `npm ci --omit=dev` |
| Processus | Souvent root / npm wrapper | Backend : utilisateur Linux **`node`**, `CMD ["node", "src/app.js"]` |
| Bases | Parfois sans auth / ports ouverts | MariaDB : utilisateur applicatif + root ; MongoDB : authentifiée |
| Secrets | Défauts locaux fréquents | Variables critiques **obligatoires** via `.env` |

---

## 2. Architecture de déploiement

### Services

| Composant | Technologie | Rôle dans Compose |
|-----------|-------------|-------------------|
| Frontend | React + Vite | Interface utilisateur (bundle de production) |
| Serveur web | nginx 1.27 (Alpine) | Sert `dist/` et gère le routage SPA |
| Backend | Node.js 24 + Express | API REST métier |
| MariaDB | Image `mariadb:10.11` | Données relationnelles |
| MongoDB | Image `mongo:7` | Agrégats statistiques |

### Échanges

1. Le navigateur charge l’application sur le port hôte **5173** (nginx, port conteneur 80).
2. Le navigateur appelle l’API sur **3000** (`VITE_API_URL`, valeur embarquée au build frontend).
3. Le backend joint MariaDB sur l’hôte Docker `mysql:3306` et MongoDB via `MONGO_URI` (hôte `mongo`).
4. Les quatre services communiquent sur le réseau bridge **`vite-gourmand`**.

### Schéma

```text
                    Navigateur
                         |
              http://localhost:5173
                         |
              +----------v-----------+
              | frontend (nginx)     |
              | dist / React Router  |
              +----------+-----------+
                         |
              http://localhost:3000
                         |
              +----------v-----------+
              | backend (Express)    |
              | GET /health          |
              +-----+---------+------+
                    |         |
         réseau vite-gourmand |
               /              \
              /                \
     +------v-------+    +-----v------+
     | mysql        |    | mongo      |
     | MariaDB      |    | auth       |
     | volume data  |    | volume data|
     +--------------+    +------------+
```

---

## 3. Conteneurisation Docker

Fichier d’orchestration : `docker-compose.yml` à la racine.

### Frontend (`frontend/Dockerfile`)

1. Stage **build** (`node:24-bookworm`) : `npm ci`, copie du code, `npm run build`.
2. Génération du dossier **`dist/`** (artefacts Vite de production).
3. Stage **runtime** : `nginx:1.27-alpine` ; copie de `dist/` vers `/usr/share/nginx/html`.
4. Configuration `frontend/nginx.conf` :
   - `try_files $uri $uri/ /index.html` pour le fallback **React Router** ;
   - cache long (`immutable`) sur les assets hashés `/assets/` ;
   - `Cache-Control: no-cache` (voire `no-store` pour `index.html`) sur l’entrée SPA, pour éviter qu’un HTML périmé référence un ancien bundle.
5. **`VITE_API_URL`** : build-arg obligatoire ; sans valeur, le build échoue. Compose la lit depuis `.env` (`${VITE_API_URL:?…}`). Toute modification du frontend ou de cette URL impose un rebuild de l’image (pas de bind mount de code).

Ports : hôte **5173** → conteneur **80**.  
`restart: unless-stopped`. Dépend de `backend`.

### Backend (`backend/Dockerfile`)

| Élément | Valeur réelle |
|---------|----------------|
| Image de base | `node:24-bookworm-slim` |
| Installation | `npm ci --omit=dev` puis nettoyage du cache npm |
| Environnement | `NODE_ENV=production` (Dockerfile + Compose) |
| Utilisateur | `USER node` (non-root) après `COPY --chown=node:node` |
| Démarrage | `CMD ["node", "src/app.js"]` (signaux SIGTERM/SIGINT transmis au process Node) |

Ports : hôte **3000** → **3000**.  
Healthcheck Compose : requête HTTP interne vers `/health`.  
Pas de volume de code source monté.

### Bases de données

#### MariaDB (`mysql`)

- Image `mariadb:10.11`.
- Variables : `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` (issues de `.env`, obligatoires côté service mysql).
- Init (volume vierge uniquement) : `00-mark-init-incomplete.sh` → `01-vite_gourmand.sql` (schéma et catalogue définitif) → contrôle schéma `02-validate-schema.sh` → contrôle catalogue `04-validate-catalogue.sh` (**8 menus / 19 plats / 26** associations `menu_plat`, 0 plat orphelin). Le marqueur est retiré seulement si ce dernier contrôle réussit. `enrich_catalogue_menus.sql` n’est plus monté ; il sert aux bases anciennes encore à 3 menus.
- Volume déjà existant : les scripts d’init ne sont pas rejoués ; compléter au besoin avec `database/apply-enrich-catalogue.sh` ou les migrations manuelles `migrate_catalogue_*.sql` (sans wipe). **Ne pas** utiliser `docker compose down -v` comme mise à jour ordinaire.
- Volume nommé **`mysql_data`** → `/var/lib/mysql`.
- **Aucun port publié** sur l’hôte (accès réseau Docker uniquement : `docker compose exec mysql …`).
- Healthcheck : `healthcheck.sh --connect --innodb_initialized`, et absence de `/var/lib/mysql/.vg-init-incomplete`. Les effectifs du catalogue n’y figurent pas. Un volume déjà en service n’a pas ce fichier.

#### MongoDB (`mongo`)

- Image `mongo:7`.
- Auth root + utilisateur applicatif créé par `database/mongo-init-app-user.sh`.
- Volume nommé **`mongo_data`** → `/data/db`.
- **Aucun port publié** sur l’hôte (accès réseau Docker uniquement : `docker compose exec mongo …`).
- Healthcheck : `mongosh` authentifié (`admin`) avec `ping`.

---

## 4. Variables d'environnement

### Pourquoi

Séparer la configuration du code : secrets, origines CORS, URL d’API du navigateur, identifiants des bases, clés des services externes (e-mails, OpenRouteService).

### Injection

| Mécanisme | Usage |
|-----------|--------|
| Fichier `.env` à la racine | Lu automatiquement par Docker Compose (modèle : `.env.example`) |
| `environment:` / `args:` dans Compose | Injection dans les conteneurs / build frontend |
| `dotenv` dans le backend | Chargement éventuel d’un `.env` selon le contexte d’exécution |

Les variables marquées `${VAR:?…}` dans Compose **bloquent le démarrage** si elles sont absentes.

Les credentials MariaDB / Mongo ne sont appliqués qu’à la **première** initialisation d’un volume vide.

### Variables critiques

| Variable | Rôle |
|----------|------|
| `JWT_SECRET` | Signature des jetons d’authentification |
| `JWT_EXPIRES` | Durée de validité des JWT |
| `VITE_API_URL` | URL de l’API embarquée dans le bundle frontend (build-time) |
| `FRONTEND_URL` | URL de référence du front (environnement backend) |
| `CORS_ORIGIN` | Origine autorisée par l’API |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Compte applicatif MariaDB |
| `MYSQL_ROOT_PASSWORD` | Mot de passe root MariaDB (init) |
| `MONGO_URI` | URI MongoDB authentifiée utilisée par le backend |
| `MONGO_ROOT_*` / `MONGO_APP_*` | Comptes Mongo (init + utilisateur applicatif) |
| `EMAIL_PROVIDER` / `EMAIL_FROM` / `CONTACT_TO` | Configuration e-mails (`log` ou `resend`) |
| `RESEND_API_KEY` | Clé Resend (si `EMAIL_PROVIDER=resend`) |
| `ORS_API_KEY` | Clé OpenRouteService (frais de livraison) |
| `TRUST_PROXY` | Proxies de confiance (`0` par défaut ; `1` derrière un reverse proxy) |

Autres variables présentes : `PORT`, `ORS_BASE_URL`, `ORS_TIMEOUT_MS`, `CATERER_ADDRESS`, `CATERER_LATITUDE`, `CATERER_LONGITUDE`.

Sous Compose, le backend utilise `DB_HOST=mysql` et une `MONGO_URI` pointant vers l’hôte `mongo`, indépendamment d’un éventuel `DB_HOST=localhost` destiné à un usage hors conteneur.

---

## 5. Sécurisation de l'environnement

Mesures **effectivement** en place dans cet environnement :

| Domaine | Mise en œuvre |
|---------|----------------|
| MariaDB | Utilisateur applicatif (`MYSQL_USER` / `DB_USER`) + `MYSQL_ROOT_PASSWORD` obligatoires |
| MongoDB | Authentification root ; utilisateur applicatif `readWrite` ; URI avec `authSource` ; port non publié |
| Secrets | Externalisés dans `.env` ; pas de secret de production codé en dur dans les Dockerfiles |
| Processus backend | Utilisateur Linux **`node`** (non-root) |
| CORS | Origine unique via `CORS_ORIGIN` |
| Authentification API | JWT (`JWT_SECRET` / `JWT_EXPIRES`) |
| Mots de passe comptes | Hash **bcrypt** (application) |
| Abuse HTTP | Rate limiting login, contact, inscription et création de commande (+ estimation livraison) |
| Comptes désactivés | Recontrôle `actif` à chaque requête JWT |
| TRUST_PROXY | Opt-in ; désactivé par défaut |
| Erreurs API | Filtrage des messages techniques (`safeErrorMessage`) |
| Avis | Endpoints publics limités aux avis **Validé** (staff JWT pour le reste) |

MariaDB et MongoDB ne sont **pas** exposés hors du réseau Compose.

---

## 6. Vérification de l'état des services

### Endpoint `/health`

- Route : `GET /health`
- Réponse : `{"status":"ok"}`. Le code HTTP 200 se constate avec la commande de la section 7, qui affiche ce nombre. Le corps seul ne l’affiche pas.
- Sans accès base de données ni effet métier
- Utilisée par le healthcheck du service `backend`

### Healthchecks Docker

| Service | Contrôle |
|---------|----------|
| `mysql` | Connexion InnoDB initialisée |
| `mongo` | `db.adminCommand('ping')` avec authentification admin |
| `backend` | `fetch('http://127.0.0.1:3000/health')` |

### Dépendances et démarrage contrôlé

```text
mysql (healthy) ──┐
                  ├──► backend ──► frontend
mongo (healthy) ──┘
```

Le backend ne démarre qu’après `condition: service_healthy` sur MariaDB et MongoDB.  
Le frontend dépend de `backend` (démarrage après création du service backend).

Politique de redémarrage commune : `restart: unless-stopped`.

Arrêt propre du backend : handlers **SIGTERM** / **SIGINT** (fermeture HTTP, pool MariaDB, déconnexion MongoDB) dans `backend/src/app.js`.

---

## 7. Validation de la pré-production

Vérifications réalisables sur la stack actuelle :

| Contrôle | Méthode indicative | Résultat attendu |
|----------|--------------------|------------------|
| Démarrage complet | `docker compose up --build -d` | Quatre services Up ; mysql / mongo / backend healthy |
| Frontend | `curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:5173/` | Le nombre affiché est `200` |
| SPA (rafraîchissement) | La même commande sur `http://localhost:5173/menus` | Le nombre affiché est `200`, page `index.html` servie par nginx |
| Backend / API | `curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/menus` | Le nombre affiché est `200` |
| Health | `curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/health`, puis `curl -fsS http://localhost:3000/health` | `200`, puis le corps `{"status":"ok"}` |
| MariaDB | `docker compose exec mysql …` | Connexion avec l’utilisateur applicatif ; schéma initialisé |
| MongoDB | `docker compose exec mongo mongosh …` (auth) | `ping` OK ; backend journalise la connexion Mongo au démarrage |

Prérequis : fichier `.env` renseigné à partir de `.env.example`.

### Contrôles automatisés locaux (indicatifs)

Exécutés hors Compose, sur le poste de développement :

| Suite | Résultat constaté |
|-------|-------------------|
| Backend (`cd backend && npm test`) | 236 / 236, relevé historique de cette préproduction, antérieur au 14 décembre 2026 |
| Frontend mappings images (`cd frontend && npm test`) | 9 / 9, même époque. La campagne du 14 décembre 2026 compte 26 tests frontend |

Ces totaux ne sont pas ceux de la dernière campagne. Le 14 décembre 2026 : 462 tests backend, 26 tests frontend, construction du frontend et ESLint réussis. Les 21 tests d’intégration MariaDB, réussis lors d’une campagne antérieure, n’ont pas été relancés ce jour-là. Le détail et les essais sur AWS sont dans le [déploiement en production](./deploiement-production.md).

Ces suites ne remplacent pas les contrôles manuels du catalogue, des images et des parcours.

---

## 8. Limites de la préproduction locale

Cette section décrit la pile lancée sur le poste de développement. Elle ne décrit pas l’instance AWS.

Le 14 décembre 2026, une installation publique a été mise en service à l’adresse [https://viteetgourmand.ooguy.com](https://viteetgourmand.ooguy.com). Elle reprend les images et les services de cette préproduction, puis ajoute Caddy, le HTTPS et une écoute locale des ports 5173 et 3000. La validation locale ne remplace pas les contrôles faits sur cette instance, et l’inverse non plus : un essai sur AWS ne rejoue pas à lui seul les tests d’intégration.

| Élément | Préproduction locale | Production du 14 décembre 2026 |
|---------|----------------------|--------------------------------|
| HTTPS | Non configuré | Assuré par Caddy sur l’hôte |
| Nom de domaine | `localhost` | `viteetgourmand.ooguy.com` |
| Ports du site et de l’API | Publiés pour la machine hôte | Limités à `127.0.0.1` par une surcharge non versionnée |
| CI/CD | Absent du dépôt | Toujours absent |
| Sauvegardes automatiques | Absentes | Une sauvegarde MariaDB ponctuelle a été faite ; elle n’est pas automatique et n’a pas été restaurée pour essai |
| Supervision | Sondes Compose uniquement | Même limite, plus la réponse HTTPS de Caddy |
| Tests de charge | Non documentés | Non documentés |

Les URL `http://localhost:5173` et `http://localhost:3000` restent réservées au poste de développement. Elles ne sont pas les adresses des visiteurs.

---

## 9. Conclusion

L’environnement défini par le `docker-compose.yml` et les Dockerfiles du projet constitue une **pré-production fonctionnelle** : frontend servi en fichiers statiques par nginx, API Express en mode production, bases MariaDB et MongoDB persistantes et authentifiées, secrets externalisés, sondes de santé et démarrage ordonné des services.

Il a servi de base au déploiement public du 14 décembre 2026. La procédure, les écarts de configuration et les limites encore ouvertes sont dans le [déploiement en production](./deploiement-production.md). Les sauvegardes automatiques, la supervision et une chaîne de déploiement ne font pas partie de cette préproduction locale.
