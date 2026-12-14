# Vite & Gourmand

Vite & Gourmand est une application web de gestion pour un traiteur. Elle présente les prestations, permet de consulter les menus et de passer une commande en ligne, puis donne au personnel les outils du quotidien : catalogue, commandes, avis et comptes.

Le projet est réalisé dans le cadre de l’évaluation en cours de formation du titre professionnel Développeur Web et Web Mobile. L’entreprise montrée dans l’interface sert de cadre à cette démonstration.

Quatre profils utilisent l’application. Le visiteur consulte le site et peut créer un compte. Le client commande et suit ses prestations. L’employé gère l’activité. L’administrateur ajoute la gestion des comptes employés et les statistiques.

L’application dispose d’une préproduction locale, lancée avec Docker Compose. Depuis le 14 décembre 2026, une version publique est aussi en service : [https://viteetgourmand.ooguy.com](https://viteetgourmand.ooguy.com). Elle correspond au commit `04ddbae` de `main`. Le déploiement est décrit dans la [documentation de production](./docs/livrables/deploiement-production.md). Les adresses `localhost` de ce README restent celles du poste de développement.

![Page d’accueil sur ordinateur : bandeau vert Vite & Gourmand, titre de présentation, photographie d’un buffet et carte d’avis](./docs/livrables/images/charte-graphique/accueil-ordinateur.png)

Les autres écrans, dont l’affichage sur smartphone, sont réunis dans la [charte graphique](./docs/livrables/charte-graphique.md).

## Sommaire

1. [Fonctionnalités](#1-fonctionnalités)
2. [Technologies](#2-technologies)
3. [Architecture](#3-architecture)
4. [Installation avec Docker](#4-installation-avec-docker)
5. [Développement local hors Docker](#5-développement-local-hors-docker)
6. [Configuration et services externes](#6-configuration-et-services-externes)
7. [Bases de données](#7-bases-de-données)
8. [Comptes de démonstration](#8-comptes-de-démonstration)
9. [Sécurité](#9-sécurité)
10. [Tests et validation](#10-tests-et-validation)
11. [Structure du projet](#11-structure-du-projet)
12. [Documentation](#12-documentation)
13. [Organisation Git](#13-organisation-git)
14. [Auteur](#auteur)

## 1. Fonctionnalités

| Profil | Possibilités |
|--------|----------------|
| Visiteur | Accueil, catalogue et filtres, détail d’un menu et de ses plats, avis validés, horaires, formulaire de contact, inscription, connexion, demande de réinitialisation du mot de passe |
| Client | Profil, création d’une commande, estimation des frais de livraison, récapitulatif tarifaire, suivi, modification et annulation tant que la commande est « En attente », avis après une commande « Terminée » |
| Employé | Menus et plats, association d’un thème, d’un régime et des allergènes, traitement des commandes, horaires, modération des avis |
| Administrateur | Les mêmes fonctions que l’employé, plus la création, l’activation et la désactivation des comptes employés, les statistiques et le chiffre d’affaires |

La page de commande affiche une estimation. Le serveur recalcule les montants définitifs avant l’enregistrement. Le chiffre d’affaires des statistiques reprend le prix du menu et les frais de livraison pour certains statuts de commande. Il ne correspond pas à un encaissement bancaire. Aucun paiement en ligne n’est implémenté.

L’espace employé associe les thèmes, les régimes et les allergènes déjà présents. La création de ces référentiels n’a pas d’écran dédié : elle relève de l’API.

Le détail des règles est dans les [règles métier](./docs/conception/02-regles-metiers.md). Le fonctionnement technique est dans la [documentation technique](./docs/livrables/documentation-technique.md).

## 2. Technologies

| Couche | Technologies |
|--------|----------------|
| Interface | React 19, bibliothèque d’interface. Vite 8. React Router 7. Chart.js 4 et react-chartjs-2 pour les graphiques administrateur |
| API | Node.js 24, Express 5, JWT, bcrypt, mysql2, Mongoose |
| Données métier | MariaDB 10.11 |
| Statistiques | MongoDB 7 |
| Conteneurs | Docker Compose. Construction du frontend : `node:24-bookworm`. API : `node:24-bookworm-slim`. Distribution du site : `nginx:1.27-alpine`. Bases : `mariadb:10.11` et `mongo:7` |
| Services externes | OpenRouteService pour le géocodage et la distance. Resend pour l’envoi réel des e-mails, s’il est activé |

Les numéros de React, Vite, React Router, Chart.js et Express sont les versions majeures déclarées dans `frontend/package.json` et `backend/package.json`. Les noms d’images ci-dessus sont ceux des Dockerfiles et de `docker-compose.yml`. Le frontend est construit avec `node:24-bookworm`, puis servi par `nginx:1.27-alpine`. L’API est exécutée avec `node:24-bookworm-slim`.

## 3. Architecture

Le navigateur charge le site auprès de nginx, puis appelle l’API directement. nginx ne relaie pas les requêtes vers le backend. Le navigateur n’accède ni aux bases ni aux services externes.

```mermaid
flowchart TD
    U["Navigateur de l'utilisateur"]

    subgraph Docker["Préproduction locale — Docker Compose"]
        F["Frontend React — nginx"]
        B["API REST — Node.js et Express"]
        SQL[("MariaDB")]
        NOSQL[("MongoDB")]
    end

    subgraph Services["Services externes"]
        ORS["OpenRouteService"]
        MAIL["Resend"]
    end

    U -->|"Chargement du site · port 5173"| F
    U -->|"Requêtes HTTP · port 3000"| B
    B -->|"Données métier"| SQL
    B -->|"Statistiques"| NOSQL
    B -->|"Géocodage et itinéraires"| ORS
    B -.->|"E-mails · si activé"| MAIL
```

| Service Compose | Rôle | Accès depuis la machine hôte |
|-----------------|------|------------------------------|
| `frontend` | Pages React construites, servies par nginx | **5173** vers le port 80 du conteneur |
| `backend` | API REST | **3000** |
| `mysql` | MariaDB, données métier | Non publié. Accès par `docker compose exec mysql …` |
| `mongo` | MongoDB, statistiques | Non publié. Accès par `docker compose exec mongo …` |

Les conteneurs du site et de l’API ne montent pas le code source. Une modification du code demande une reconstruction de l’image. Le réseau Docker se nomme `vite-gourmand`.

Ce schéma décrit la préproduction locale. En production, Caddy est installé sur l’hôte. Le navigateur n’ouvre pas les ports 5173 et 3000 : il passe par `https://viteetgourmand.ooguy.com`, et les appels d’API utilisent le préfixe `/api`. Le détail est dans le [déploiement](./docs/livrables/deploiement-production.md).

## 4. Installation avec Docker

Ce parcours suffit pour découvrir l’application. Le développement fichier par fichier est décrit à la section 5.

### 4.1 Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/), ou Docker Engine avec Compose v2
- Git

Node.js n’est pas nécessaire pour ce parcours. Il sert au développement hors Docker, section 5.

### 4.2 Récupération du projet

```bash
git clone https://github.com/Meldince6790/vite-et-gourmand.git
cd vite-et-gourmand
git checkout main
```

`main` est la branche stable. Le clone récupère d’abord cette branche. C’est elle qui porte la version publique du 14 décembre 2026, au commit `04ddbae`. `developpement` reste la branche d’intégration : on ne la récupère que pour poursuivre un travail qui n’est pas encore dans `main`.

### 4.3 Configuration initiale

Le fichier `.env` n’est pas versionné. On le crée à partir du modèle.

Git Bash, Linux ou macOS :

```bash
cp .env.example .env
```

Windows PowerShell :

```powershell
Copy-Item .env.example .env
```

Avant le premier lancement, remplacez dans `.env` les mots de passe des bases et `JWT_SECRET`. Les textes `replace-with-strong-…` du modèle ne sont pas des secrets exploitables : ce sont des emplacements à remplir pour la machine locale. Ne commitez pas le `.env`.

MongoDB distingue deux comptes. `MONGO_ROOT_USERNAME` et `MONGO_ROOT_PASSWORD` correspondent au compte d’administration MongoDB. Ils interviennent lors de l’initialisation du volume et dans la sonde de santé du service. `MONGO_APP_USERNAME`, `MONGO_APP_PASSWORD` et `MONGO_DB_NAME` décrivent le compte utilisé par l’API. Le modèle place ces trois informations directement dans `MONGO_URI` : utilisateur, mot de passe, nom de la base et `authSource`. Ce dernier doit être le même nom de base que celui du chemin de l’URI, parce que le compte applicatif est créé dans cette base. Si vous changez l’un de ces identifiants, reportez la même valeur dans `MONGO_URI`. Un caractère réservé dans l’utilisateur ou le mot de passe, par exemple `@`, `:`, `/` ou `#`, doit y être encodé pour une URL.

`ORS_API_KEY` peut rester vide pour ouvrir le site. Elle est indispensable pour estimer une livraison et enregistrer une commande. `RESEND_API_KEY` peut rester vide tant que `EMAIL_PROVIDER` vaut `log`.

Le détail des variables est à la section 6.

### 4.4 Construction et démarrage

À la racine du dépôt :

```bash
docker compose up --build
```

Pour laisser les services en arrière-plan :

```bash
docker compose up --build -d
```

Compose construit les images du site et de l’API, puis démarre quatre services : `frontend`, `backend`, `mysql` et `mongo`.

Sur un volume vide, MariaDB pose d’abord un marqueur d’initialisation, importe le schéma et le catalogue définitif, puis contrôle le schéma et le catalogue. Le détail est à la section 7.1. MongoDB crée l’utilisateur applicatif. Ces scripts ne sont pas rejoués au redémarrage.

Le backend attend que MariaDB et MongoDB répondent à leur sonde de santé. Le frontend attend que le conteneur du backend ait démarré. Il n’attend pas la sonde du backend. Le premier démarrage peut prendre une minute, le temps d’initialiser les bases.

### 4.5 Vérification du fonctionnement

```bash
docker compose ps
```

Les quatre services doivent être en cours d’exécution. `mysql`, `mongo` et `backend` doivent apparaître sains une fois les sondes passées.

| Adresse | Résultat attendu |
|---------|------------------|
| http://localhost:5173 | Page d’accueil |
| http://localhost:3000/health | `{"status":"ok"}` |

`/health` indique que le processus de l’API répond. Cette réponse ne prouve pas qu’une commande peut être créée.

### 4.6 Arrêt, redémarrage et reconstruction

Arrêt temporaire, les conteneurs restent en place :

```bash
docker compose stop
```

Redémarrage de ces conteneurs arrêtés :

```bash
docker compose start
```

Arrêt et suppression des conteneurs. Les volumes nommés sont conservés :

```bash
docker compose down
```

Recréation et démarrage, sans reconstruire les images :

```bash
docker compose up -d
```

Reconstruction après une modification du code :

```bash
docker compose up -d --build
```

`VITE_API_URL` est inscrite dans les fichiers du site au moment de la construction de l’image. Un changement de cette variable demande la même reconstruction. Ces commandes ne suppriment pas les données.

Sur un volume déjà créé, les scripts d’initialisation ne s’exécutent plus. L’évolution du schéma d’une base existante est décrite à la section 7. Les opérations de maintenance plus détaillées sont dans la [documentation de préproduction](./docs/livrables/preproduction.md).

### 4.7 Réinitialisation complète des données

Cette opération efface définitivement le contenu de MariaDB et de MongoDB. Elle ne sert ni à mettre à jour le code, ni à faire évoluer le schéma, ni à changer des identifiants.

```bash
docker compose down -v
```

Un `docker compose up --build` suivant recrée des volumes vides et rejoue l’initialisation.

## 5. Développement local hors Docker

Ce parcours sert à modifier le frontend ou le backend sur la machine. Les dépendances s’installent dans `backend/` et dans `frontend/`, pas à la racine du dépôt.

Il faut Node.js 24, la même branche majeure que les images Docker, ainsi que des bases MariaDB et MongoDB joignables depuis la machine. La configuration Compose du dépôt ne publie pas leurs ports. Le processus Node lancé sur l’hôte ne peut donc pas utiliser les bases des conteneurs, sauf configuration locale distincte.

Pour travailler sur les deux en même temps, ouvrez deux terminaux à la racine du dépôt.

### Backend

Depuis la racine, préparez `backend/.env` avant `npm start`. Le processus lit le fichier `.env` de son répertoire de lancement, donc `backend/.env`, et non le `.env` de la racine utilisé par Docker Compose.

Copiez le modèle, puis adaptez-le à des bases joignables depuis la machine. `DB_HOST` doit désigner cette MariaDB, par exemple `localhost`, et non l’hôte Docker `mysql`. Dans `MONGO_URI`, remplacez l’hôte `mongo` par l’adresse de la MongoDB joignable. Conservez le même utilisateur applicatif, le même mot de passe, le même nom de base et le même `authSource`. Les ports sont ceux de ces installations locales. Le Compose du dépôt ne les publie pas.

```bash
cp .env.example backend/.env
```

Sous PowerShell : `Copy-Item .env.example backend/.env`.

Ensuite, toujours depuis la racine :

```bash
cd backend
npm ci
npm start
```

`npm ci` réinstalle exactement les versions de `backend/package-lock.json`.

### Frontend

Depuis la racine du dépôt :

```bash
cd frontend
npm ci
npm run dev
```

`vite.config.js` fixe le serveur de développement sur le port 5173. Sans variable, l’interface appelle `http://localhost:3000`. Pour une autre adresse d’API, placez `VITE_API_URL` dans `frontend/.env`.

`CORS_ORIGIN`, lu par le backend, doit être l’origine ouverte dans le navigateur. Avec `npm run dev`, c’est `http://localhost:5173`, comme dans le modèle. `FRONTEND_URL` doit suivre la même origine lorsque des liens d’e-mail sont essayés.

Construction puis prévisualisation :

```bash
npm run build
npm run preview
```

`npm run preview` n’utilise pas le port 5173. Le fichier de configuration ne définit pas `preview.port`. Vite prend alors son port de prévisualisation par défaut, 4173. Pour cette origine, `CORS_ORIGIN` devient `http://localhost:4173`, et `FRONTEND_URL` aussi si les liens sont testés. Redémarrez le backend après ce changement. Si Vite affiche un autre port, utilisez celui-là.

## 6. Configuration et services externes

Le modèle versionné est [`.env.example`](.env.example). Docker Compose lit le `.env` de la racine et refuse de démarrer si une variable obligatoire est absente.

| Variable | Fonction | Présence |
|----------|----------|----------|
| `JWT_SECRET`, `JWT_EXPIRES` | Signature et durée des jetons de connexion | Obligatoires au démarrage |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `MYSQL_ROOT_PASSWORD` | Compte applicatif MariaDB, base et mot de passe root | Obligatoires au démarrage |
| `DB_HOST`, `DB_PORT` | MariaDB vue par un Node lancé hors Docker. Compose force l’hôte `mysql` | Utiles hors Docker |
| `MONGO_ROOT_USERNAME`, `MONGO_ROOT_PASSWORD` | Compte d’administration MongoDB | Obligatoires au démarrage |
| `MONGO_APP_USERNAME`, `MONGO_APP_PASSWORD`, `MONGO_DB_NAME` | Compte applicatif et base MongoDB. Distincts du compte d’administration | Obligatoires pour créer le compte. `MONGO_DB_NAME` a la valeur par défaut `vite_gourmand` |
| `MONGO_URI` | Adresse lue par l’API. Elle répète l’utilisateur applicatif, son mot de passe, le nom de la base et `authSource`. Sous Compose, l’hôte est `mongo` | Obligatoire au démarrage |
| `CORS_ORIGIN` | Origine du site autorisée à appeler l’API | Obligatoire au démarrage |
| `FRONTEND_URL` | Adresse du site, utilisée notamment pour les liens des e-mails | Obligatoire au démarrage |
| `VITE_API_URL` | Adresse de l’API vue par le navigateur, figée à la construction du frontend | Obligatoire au démarrage |
| `PORT` | Port d’écoute du processus de l’API. Valeur par défaut 3000 | Facultatif. Dans la configuration actuelle, le port publié et la sonde de santé restent fixés sur 3000 |
| `TRUST_PROXY` | Confiance accordée à un reverse proxy. Valeur par défaut 0, API atteinte directement | Facultatif |
| `EMAIL_PROVIDER` | `log` ou `resend` | Obligatoire au démarrage |
| `EMAIL_FROM`, `CONTACT_TO` | Expéditeur et destinataire du formulaire de contact | Obligatoires au démarrage |
| `RESEND_API_KEY` | Clé d’envoi réel | Nécessaire seulement si `EMAIL_PROVIDER` vaut `resend` |
| `ORS_API_KEY` | Clé OpenRouteService | Facultative pour démarrer, nécessaire pour commander |
| `ORS_BASE_URL`, `ORS_TIMEOUT_MS` | Service de géocodage et délai | Paramètres facultatifs disposant de valeurs par défaut dans le modèle |
| `CATERER_ADDRESS`, `CATERER_LATITUDE`, `CATERER_LONGITUDE` | Point de départ du calcul de distance | Paramètres facultatifs disposant de valeurs par défaut dans le modèle |

Les mots de passe MariaDB et MongoDB sont pris en compte à la création d’un volume vide. Les modifier ensuite relève de la maintenance, documentée dans la [préproduction](./docs/livrables/preproduction.md). Ce n’est pas une étape du premier démarrage.

Dans le fichier Compose actuel, le conteneur de l’API publie le port hôte 3000 vers le port 3000 du conteneur, et la sonde de santé interroge `http://127.0.0.1:3000/health`. Changer seulement `PORT` ne modifie ni cette publication ni cette sonde. L’API écouterait alors un autre port que celui attendu par Docker.

### OpenRouteService

`ORS_API_KEY` est nécessaire pour estimer les frais de livraison et pour enregistrer une commande. Le serveur géocode d’abord l’adresse, puis seulement ensuite reconnaît une livraison gratuite à Bordeaux. Sans clé, le site démarre, mais le parcours de commande répond que le calcul est indisponible.

### Resend

`EMAIL_PROVIDER=log` écrit les e-mails dans le journal, sans envoi réseau. `EMAIL_PROVIDER=resend` envoie réellement les messages. Il faut alors `RESEND_API_KEY` et `EMAIL_FROM`.

Le lien de réinitialisation du mot de passe est un contenu sensible. En mode `log`, le journal indique que le contenu est masqué. Ce mode ne permet pas de lire le lien ni de terminer la réinitialisation. L’envoi réel est nécessaire pour ce parcours.

### Sans clé externe

| Parcours | Sans clé OpenRouteService ni Resend |
|----------|--------------------------------------|
| Catalogue, inscription, connexion | Disponibles |
| Estimation des frais et création d’une commande | Indisponibles |
| E-mails réels | Non envoyés. Le mode `log` les journalise, hors lien de réinitialisation |
| Réinitialisation complète du mot de passe | La demande peut être enregistrée. Le lien n’est pas récupérable dans les journaux |

## 7. Bases de données

MariaDB conserve les données métier : comptes, catalogue, commandes, avis, horaires, jetons de réinitialisation. MongoDB conserve des statistiques agrégées par menu, calculées à partir des commandes. Les deux bases n’ont pas de clé étrangère entre elles.

### 7.1 Première installation

Sur un volume MariaDB vide, Docker Compose enchaîne quatre étapes.

| Étape | Rôle | Fichier |
|-------|------|---------|
| Marqueur | Signal qu’une initialisation est en cours | `database/00-mark-init-incomplete.sh` |
| Schéma et données définitives | Tables, comptes, 8 menus, 19 plats, 26 associations | `database/vite_gourmand.sql` |
| Contrôle du schéma | Neuf tables critiques et la colonne `version_session` | `database/02-validate-schema.sh` |
| Contrôle du catalogue | 8 menus, 19 plats, 26 associations, aucun plat orphelin, puis retrait du marqueur | `database/04-validate-catalogue.sh` |

Ces contrôles ne portent que sur le premier démarrage. La sonde de santé ne fige pas ensuite les effectifs du catalogue : il peut évoluer. Elle vérifie que MariaDB répond et qu’un premier démarrage interrompu n’a pas laissé le fichier `/var/lib/mysql/.vg-init-incomplete`. Un redémarrage ne rejoue pas l’initialisation.

Le jeu initial contient aussi trois commandes de démonstration, `CMD-2026-001` à `CMD-2026-003`. MongoDB reçoit son utilisateur applicatif par `database/mongo-init-app-user.sh`.

### 7.2 Installation déjà créée

Une base créée avant la réinitialisation du mot de passe n’a ni la table `jeton_reinitialisation`, ni la colonne `version_session`. Le script [`migration_reinitialisation_mot_de_passe.sql`](./database/migration_reinitialisation_mot_de_passe.sql) les ajoute, avec la clé primaire, l’unicité de l’empreinte du jeton, l’index du compte et la clé étrangère vers l’utilisateur. Il peut être rejoué. Il n’efface pas les comptes et ne change pas les mots de passe. Les nouvelles installations n’en ont pas besoin : le schéma initial contient déjà ces éléments.

Avant toute intervention sur une base existante, sauvegardez-la et vérifiez que cette sauvegarde est utilisable. Cette opération ne demande pas de supprimer les volumes Docker.

La distinction entre une base neuve et une base antérieure est aussi présentée dans la [documentation technique, section 9.1](./docs/livrables/documentation-technique.md#91-mariadb--données-métier).

Une base déjà au catalogue définitif ne doit pas être réinitialisée : les scripts du premier démarrage ne sont pas rejoués, et les données restent en place.

Un volume resté au catalogue initial de 3 menus peut recevoir l’enrichissement avec `database/apply-enrich-catalogue.sh`, sans supprimer les volumes. Les scripts `preview_catalogue_*.sql` et `migrate_catalogue_*.sql` concernent d’anciens états intermédiaires du catalogue, par exemple 8 menus et 24 plats. Ils ne font pas partie de l’installation neuve et ne doivent pas être rejoués systématiquement.

Si le premier démarrage s’interrompt, le volume existe déjà et Docker ne rejoue pas les scripts. Le marqueur reste en place : la sonde échoue, même lorsque MariaDB accepte de nouveau les connexions. On commence par les journaux du conteneur, puis par une sauvegarde de ce qui a déjà été écrit. La reprise se fait sans effacer le volume : selon l’état constaté, terminer le schéma ou appliquer l’enrichissement d’une base encore à 3 menus. Supprimer le volume MariaDB est réservé à un environnement jetable, et seulement après avoir confirmé qu’aucune donnée n’est à conserver. `docker compose down -v` efface aussi les autres volumes du projet : ce n’est pas cette reprise.

### 7.3 Statistiques MongoDB

Lorsque les totaux MongoDB doivent être reconstruits à partir de MariaDB, par exemple après une modification directe des commandes :

```bash
docker compose exec backend npm run stats:resync
```

La pile Docker doit être démarrée. La commande lit les commandes non annulées dans MariaDB. Elle peut créer un document statistique, le mettre à jour, ou remettre à zéro un document qui ne correspond plus à aucune de ces commandes. Elle ne les supprime pas. L’initialisation MongoDB ne la lance pas : après une installation neuve, on l’exécute une fois les commandes MariaDB vérifiées. On ne la relance pas à chaque redémarrage. Sur la production du 14 décembre 2026, ce premier passage a produit des totaux de démonstration, détaillés dans le [déploiement](./docs/livrables/deploiement-production.md).

Hors Docker, la même commande npm se lance dans `backend/`. Le script lit alors `backend/.env`. Les deux bases doivent être joignables depuis ce processus.

## 8. Comptes de démonstration

Ces comptes sont ceux du jeu SQL. `database/vite_gourmand.sql` les crée lors du premier démarrage d’un volume MariaDB vide. Les mots de passe ne figurent dans le dépôt que sous forme d’empreinte bcrypt. Ils ne sont pas publiés ici.

Les comptes réellement utilisés pour la démonstration publique sont configurés sur le serveur. Leurs adresses et leurs mots de passe restent dans un document privé, hors du dépôt. Le tableau suivant ne les remplace pas.

| Profil | Adresse | Ce que le compte permet |
|--------|---------|-------------------------|
| Administrateur | `admin@vite-gourmand.fr` | Comptes employés, statistiques, chiffre d’affaires, et les fonctions de l’employé |
| Employé | `employe@vite-gourmand.fr` | Menus, plats, commandes, horaires, avis |
| Client | `client@vite-gourmand.fr` | Profil, commandes, avis |

Un visiteur peut créer son propre compte client depuis le formulaire d’inscription. L’accès aux espaces employé et administrateur nécessite les identifiants des comptes correspondants.

## 9. Sécurité

Les contrôles du navigateur améliorent la navigation. La décision est reprise par le serveur : rôle, compte actif, données reçues et montants.

- Jeton de connexion signé (JWT), durée lue dans `JWT_EXPIRES`
- Rôle vérifié avant chaque action réservée. Un administrateur ne peut pas être créé par l’application, et le rôle d’un compte existant ne se change pas
- Compte inactif refusé, y compris à la connexion
- Mots de passe conservés avec bcrypt. À la création et au remplacement : au moins 12 caractères, une majuscule, une minuscule, un chiffre et un autre caractère. Un mot de passe déjà enregistré peut encore servir à la connexion
- Réinitialisation par un lien à usage unique, valable 30 minutes. Une nouvelle demande retire les liens précédents. Le changement de mot de passe invalide les sessions déjà ouvertes de ce compte
- Montants de commande recalculés par le serveur
- Requêtes SQL paramétrées
- Nombre de tentatives limité sur la connexion, l’inscription, le contact, les commandes, l’estimation de livraison et la réinitialisation
- Messages d’erreur généraux à la place des détails SQL
- Secrets lus depuis l’environnement, absents du dépôt
- Bases authentifiées et non publiées sur la machine hôte. Processus de l’API exécuté sans être root

Ces mesures réduisent des risques précis. Elles ne constituent pas une protection absolue. Le détail est dans la [documentation technique](./docs/livrables/documentation-technique.md).

## 10. Tests et validation

Les résultats ci-dessous proviennent des campagnes déjà établies.

> [!WARNING]
> Les tests d’intégration utilisent une base MariaDB dédiée et jetable. Son nom, fourni par `TEST_DB_NAME`, doit se terminer par `_test`. La suite supprime puis reconstruit cette base. Ne l’orientez jamais vers la base de l’application. Sans `TEST_DB_NAME`, ces tests sont ignorés.

| Type | Répertoire | Commande | Périmètre | Dernier résultat établi |
|------|------------|----------|-----------|-------------------------|
| Unitaire backend | `backend/` | `npm test` | Règles isolées, avec des remplaçants à la place des bases et des services externes | 462 réussites, 0 échec, le 14 décembre 2026. Le 13 décembre 2026 : 431 réussites |
| Frontend | `frontend/` | `npm test` | Règles isolées du frontend, dont les images du catalogue et les filtres du chiffre d’affaires. Ces tests ne couvrent pas les composants dans un navigateur | 26 réussites, 0 échec, le 14 décembre 2026. Le 13 décembre 2026 : 9 réussites |
| Intégration MariaDB | `backend/` | `npm run test:integration` | Réinitialisation du mot de passe sur une base dédiée | 21 réussites, lors d’une campagne antérieure. Non relancés le 14 décembre 2026 |

Le même jour, la construction du frontend a réussi, ainsi qu’ESLint sur les fichiers frontend concernés par la dernière correction. Ces campagnes automatisées ont été exécutées sur le poste de développement. Les 21 tests d’intégration ne s’additionnent pas aux 488 tests unitaires : ils viennent d’une autre campagne. Les validations fonctionnelles faites ensuite sur le site public sont distinctes. Elles sont dans le [déploiement](./docs/livrables/deploiement-production.md). Le détail technique est dans la [documentation technique](./docs/livrables/documentation-technique.md).

## 11. Structure du projet

```text
vite-et-gourmand/
├── backend/                 API Express
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   ├── scripts/             resynchronisation des statistiques
│   └── src/
├── frontend/                Interface React
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── package-lock.json
│   ├── public/images/       photographies du catalogue
│   └── src/
├── database/
│   ├── vite_gourmand.sql
│   ├── enrich_catalogue_menus.sql
│   ├── 00-mark-init-incomplete.sh
│   ├── 02-validate-schema.sh
│   ├── 04-validate-catalogue.sh
│   ├── mongo-init-app-user.sh
│   └── migration_reinitialisation_mot_de_passe.sql
├── docs/                    conception, diagrammes et livrables
├── docker-compose.yml
├── .env.example
└── README.md
```

## 12. Documentation

| Document | Lien |
|----------|------|
| Analyse fonctionnelle | [01-analyse-fonctionnelle.md](./docs/conception/01-analyse-fonctionnelle.md) |
| Règles métier | [02-regles-metiers.md](./docs/conception/02-regles-metiers.md) |
| Cas d’utilisation | [03-cas-utilisation.md](./docs/conception/03-cas-utilisation.md) |
| Diagramme de classes | [04-diagramme-classe.md](./docs/conception/04-diagramme-classe.md) |
| Diagrammes de séquence | [05-diagrammes-sequence.md](./docs/conception/05-diagrammes-sequence.md) |
| Maquettes et wireframes | [06-maquettes-et-wireframes.md](./docs/conception/06-maquettes-et-wireframes.md) |
| Charte graphique | [charte-graphique.md](./docs/livrables/charte-graphique.md) |
| Documentation technique | [documentation-technique.md](./docs/livrables/documentation-technique.md) |
| Manuel utilisateur | [manuel-utilisateur.md](./docs/livrables/manuel-utilisateur.md) |
| Préproduction | [preproduction.md](./docs/livrables/preproduction.md) |
| Déploiement en production | [deploiement-production.md](./docs/livrables/deploiement-production.md) |
| Gestion de projet | [gestion-projet.md](./docs/gestion-projet/gestion-projet.md) |

Diagrammes exportés :

- [Cas d’utilisation](./docs/diagrammes/cas-utilisation.svg)
- [Classes](./docs/diagrammes/diagramme-classes.svg)
- [Connexion](./docs/diagrammes/sequence-login.svg)
- [Création d’une commande](./docs/diagrammes/sequence-creation-commande.svg)
- [Mise à jour du statut d’une commande](./docs/diagrammes/sequence-maj-statut-commande.svg)

## 13. Organisation Git

| Branche | Rôle |
|---------|------|
| `main` | Version stable, déployée en production. Branche par défaut du dépôt |
| `developpement` | Intégration des évolutions, avant fusion dans `main` |
| `feature/*` | Évolution isolée, lorsque ce découpage est utilisé |

Le déroulement du projet est décrit dans la [gestion de projet](./docs/gestion-projet/gestion-projet.md).

## Auteur

Kevin Ulrich

Projet Vite & Gourmand, réalisé dans le cadre de l’évaluation en cours de formation du titre professionnel Développeur Web et Web Mobile.
