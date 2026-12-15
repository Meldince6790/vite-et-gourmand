# Déploiement en production — Vite & Gourmand

Ce document décrit le déploiement public réalisé le 14 décembre 2026. Il sert à le comprendre, à le reproduire et à conserver la trace des difficultés rencontrées.

Le site est accessible à l’adresse [https://viteetgourmand.ooguy.com](https://viteetgourmand.ooguy.com).

La version déployée est le commit `04ddbae` de la branche `main`, issu de la fusion de la Pull Request #27.

Ce n’est pas le guide de la machine de développement ni celui de la préproduction locale. Ces deux environnements restent décrits dans le [README](../../README.md) et dans la [préproduction](./preproduction.md). Les adresses `localhost` y restent valables. Le fonctionnement de l’application est dans la [documentation technique](./documentation-technique.md). Le parcours des utilisateurs est dans le [manuel](./manuel-utilisateur.md). Le déroulé du projet est dans la [gestion de projet](../gestion-projet/gestion-projet.md).

Les secrets, les adresses des comptes de démonstration configurés sur le serveur, les identifiants AWS et l’adresse IP du serveur ne figurent pas ici. Les exemples utilisent des valeurs fictives. Le modèle public des variables est [`.env.example`](../../.env.example).

## Sommaire

1. [Objectifs et périmètre](#objectifs)
2. [Architecture de production](#architecture)
3. [Prérequis techniques](#prerequis)
4. [Préparation de l’instance](#instance)
5. [Réseau et sécurité](#reseau)
6. [Docker et Docker Compose](#docker)
7. [Récupération du dépôt](#depot)
8. [Variables d’environnement](#variables)
9. [Docker Compose en production](#compose-production)
10. [Bases de données](#bases)
11. [Services externes](#services-externes)
12. [Construction et démarrage](#demarrage)
13. [Domaine et HTTPS](#https)
14. [Vérifications techniques](#verifications)
15. [Tests en production](#tests)
16. [Mise à jour](#mise-a-jour)
17. [Sauvegarde et retour arrière](#sauvegardes)
18. [Incidents et résolutions](#incidents)
19. [Limites et perspectives](#limites)

---

<a id="objectifs"></a>

## 1. Objectifs et périmètre

Le déploiement rend l’application consultable en HTTPS, avec le catalogue, les comptes de démonstration, les e-mails transactionnels et les statistiques administrateur.

Il repose sur une seule instance EC2. Il n’y a pas de cluster, pas de répartiteur de charge et pas de haute disponibilité. Un arrêt de l’instance interrompt le site.

Le périmètre couvre :

- l’hôte Ubuntu, Docker Compose et Caddy ;
- les quatre services déjà décrits par [`docker-compose.yml`](../../docker-compose.yml) ;
- la première initialisation des bases, puis les mises à jour applicatives ;
- les vérifications faites le 14 décembre 2026.

Il ne couvre pas un pipeline d’intégration continue, des sauvegardes automatiques, ni un test de charge. Ces points sont des limites, pas des fonctions déjà en place.

---

<a id="architecture"></a>

## 2. Architecture de production

Quatre conteneurs tournent sur l’instance :

| Service | Rôle | Écoute |
|---------|------|--------|
| `frontend` | Pages React construites par Vite, servies par nginx | `127.0.0.1:5173` vers le port 80 du conteneur |
| `backend` | API Node.js et Express | `127.0.0.1:3000` |
| `mysql` | MariaDB 10.11, données métier | Réseau Docker uniquement |
| `mongo` | MongoDB 7, statistiques agrégées | Réseau Docker uniquement |

Caddy est installé sur Ubuntu, pas dans Compose. Il reçoit le trafic public et le transmet aux ports locaux. Le navigateur ne joint ni MariaDB, ni MongoDB, ni les services externes. MariaDB et MongoDB ne se parlent pas : le backend lit les commandes dans MariaDB et écrit les totaux dans MongoDB.

En production, le navigateur charge le site et appelle l’API sur le même nom, sous le préfixe `/api`. Caddy retire ce préfixe avant de transmettre la requête à Express. Les routes du backend restent donc `/health`, `/menus`, `/avis`, comme en local. `VITE_API_URL` vaut `https://viteetgourmand.ooguy.com/api` : cette adresse est inscrite dans l’image du frontend au moment de sa construction.

```mermaid
flowchart TD
    visiteur["Navigateur du visiteur"]
    domaine["viteetgourmand.ooguy.com"]
    caddy["Caddy sur l'hôte Ubuntu"]
    frontend["frontend — nginx"]
    backend["backend — Express"]
    mariadb[("MariaDB")]
    mongodb[("MongoDB")]
    volumeSql[("volume mysql_data")]
    volumeMongo[("volume mongo_data")]
    heigit["HeiGIT — OpenRouteService"]
    resend["Resend"]

    visiteur -->|"HTTPS"| domaine
    domaine -->|"HTTPS 443"| caddy
    caddy -->|"HTTP 127.0.0.1:5173"| frontend
    caddy -->|"HTTP 127.0.0.1:3000 — préfixe /api retiré"| backend
    backend -->|"réseau Docker"| mariadb
    backend -->|"réseau Docker"| mongodb
    mariadb --- volumeSql
    mongodb --- volumeMongo
    backend -->|"HTTPS"| heigit
    backend -->|"HTTPS"| resend
```

Les versions d’images applicatives sont celles du dépôt : construction du frontend avec `node:24-bookworm` puis `nginx:1.27-alpine`, API avec `node:24-bookworm-slim`. Le détail est dans la [documentation technique, section 14](./documentation-technique.md#14-conteneurisation-docker).

---

<a id="prerequis"></a>

## 3. Prérequis techniques

Sur le poste qui administre le serveur : un client SSH et une clé privée. La clé ne se copie pas dans le dépôt ni dans ce document.

Sur l’instance, au moment du déploiement : Git, Docker Engine 29.10.2, Docker Compose 5.8.1, Docker Buildx 0.39.1 et Caddy 2.11.9. Ces numéros décrivent l’environnement constaté. Ce ne sont pas des versions minimales imposées par le projet.

Le dépôt à déployer est la branche `main`. Le 14 décembre 2026, elle était au commit `04ddbae`.

---

<a id="instance"></a>

## 4. Préparation de l’instance

| Élément | Valeur constatée |
|---------|------------------|
| Fournisseur | Amazon Web Services |
| Service | Amazon EC2 |
| Région | Europe (Stockholm), `eu-north-1` |
| Type | `t3.small` |
| Architecture | `x86_64` |
| Système | Ubuntu Server 24.04 LTS |
| Processeur | 2 vCPU |
| Mémoire vive | 2 Gio |
| Échange | Fichier swap de 2 Gio, actif lors du déploiement |
| Stockage | Volume EBS `gp3` de 30 Gio, chiffrement activé |
| Administration | SSH, authentification par clé |

La persistance du fichier swap après un redémarrage n’a pas été vérifiée. Il ne faut pas la considérer comme acquise tant qu’un redémarrage ne l’a pas confirmée.

L’adresse IPv4 publique n’est pas une adresse IP élastique documentée. Un arrêt puis un redémarrage de l’instance peut la changer. L’enregistrement DNS doit alors être mis à jour, sinon le nom de domaine ne pointe plus vers le serveur.

L’instance est unique. Elle n’est pas présentée comme hautement disponible.

---

<a id="reseau"></a>

## 5. Réseau et sécurité

### Règles nécessaires

| Port | Protocole | Accès attendu |
|------|-----------|----------------|
| 22 | TCP | SSH, limité à l’adresse d’administration |
| 80 | TCP | HTTP public, utile au certificat et à la redirection |
| 443 | TCP | HTTPS public |

Les ports 3000, 5173, 3306 et 27017 ne doivent pas être ouverts vers Internet. En production, 3000 et 5173 n’écoutent que sur `127.0.0.1`. Les bases n’ont pas de port publié sur l’hôte : le [`docker-compose.yml`](../../docker-compose.yml) versionné ne les publie pas.

La restriction effective du port 22 à une adresse d’administration n’est pas confirmée dans ce document. C’est un point à vérifier sur le groupe de sécurité de l’instance.

### Mesures en place

- Connexion SSH par clé, sans déposer cette clé dans le dépôt.
- Volume EBS chiffré.
- Secrets hors du dépôt. Le fichier réel est `.env`, créé sur le serveur à partir du modèle.
- Comptes de bases distincts : un compte applicatif pour l’API, des comptes d’administration pour l’initialisation et les sondes.
- Rôles applicatifs séparés : visiteur, client, employé, administrateur. Le serveur revérifie le rôle.
- Conteneurs du site et de l’API reconstruits à partir du code versionné. Le code source n’est pas monté dans ces conteneurs.
- Identifiants des comptes de démonstration utilisés devant le jury conservés dans un document privé, distinct du dépôt public.

### Recommandations qui ne sont pas un audit

Aucun audit de sécurité complet n’a été réalisé. Les points suivants restent des précautions d’exploitation :

- revérifier plus tard les permissions du `.env` : le 14 décembre 2026, avant l’ouverture, elles étaient `600`. Cette observation ne remplace pas un contrôle ultérieur ;
- contrôle périodique que les ports 3000, 5173, 3306 et 27017 ne sont pas publiés sur l’adresse publique ;
- rotation des secrets et désactivation des comptes de démonstration lorsqu’ils ne servent plus ;
- copies de sauvegarde en dehors de l’instance.

Ces mesures réduisent des risques précis. Elles ne garantissent pas une protection absolue.

---

<a id="docker"></a>

## 6. Docker et Docker Compose

Docker Engine et le plugin Compose sont installés sur l’hôte, selon la documentation officielle pour Ubuntu : [Install Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/). Les commandes de production de ce document utilisent `sudo`, comme lors du déploiement.

Les versions constatées se vérifient avec :

```bash
sudo docker version
sudo docker compose version
sudo docker buildx version
```

Le 14 décembre 2026, ces commandes indiquaient Docker Engine 29.10.2, Docker Compose 5.8.1 et Docker Buildx 0.39.1.

---

<a id="depot"></a>

## 7. Récupération du dépôt

Sur l’instance, dans le répertoire choisi pour l’application :

```bash
git clone https://github.com/Meldince6790/vite-et-gourmand.git
cd vite-et-gourmand
git checkout main
git rev-parse --short HEAD
```

Pour la mise en ligne du 14 décembre 2026, le résultat attendu de la dernière commande était `04ddbae`. Un déploiement ultérieur part de `main`, après avoir identifié le commit réellement visé.

Le fichier `.env` n’est pas dans Git. Il se crée sur le serveur et n’est pas commité.

---

<a id="variables"></a>

## 8. Variables d’environnement

Le modèle versionné est [`.env.example`](../../.env.example). La copie ci-dessous ne concerne qu’une première installation, lorsqu’aucun `.env` n’existe encore. Une configuration de production déjà en place ne doit pas être écrasée par cette commande.

```bash
test ! -e .env && cp .env.example .env
chmod 600 .env
```

On remplace ensuite les emplacements `replace-with-strong-…` par des secrets forts, uniques et indépendants les uns des autres. Un même mot de passe ne sert pas à la fois à MariaDB, à MongoDB et au JWT.

Le 14 décembre 2026, avant la publication, les permissions du `.env` présent sur AWS ont été constatées à `600`. C’est une observation de ce jour-là. Ce n’est pas une vérification permanente : un contrôle ultérieur reste nécessaire si le fichier est recréé ou recopié.

### Valeurs publiques utilisées le 14 décembre 2026

| Variable | Valeur de production |
|----------|----------------------|
| `TRUST_PROXY` | `1` |
| `VITE_API_URL` | `https://viteetgourmand.ooguy.com/api` |
| `CORS_ORIGIN` | `https://viteetgourmand.ooguy.com` |
| `FRONTEND_URL` | `https://viteetgourmand.ooguy.com` |
| `EMAIL_PROVIDER` | `resend` |
| `ORS_BASE_URL` | `https://api.heigit.org` |

Les autres variables nécessaires existent dans le modèle. Leurs valeurs de production ne sont pas recopiées ici. Exemples fictifs, à remplacer :

```dotenv
DB_PASSWORD=replace-with-strong-mariadb-app-password
MYSQL_ROOT_PASSWORD=replace-with-strong-mariadb-root-password
MONGO_ROOT_PASSWORD=replace-with-strong-mongo-root-password
MONGO_APP_PASSWORD=replace-with-strong-mongo-app-password
MONGO_URI=mongodb://vite_mongo:replace-with-strong-mongo-app-password@mongo:27017/vite_gourmand?authSource=vite_gourmand
JWT_SECRET=replace-with-strong-jwt-secret
JWT_EXPIRES=24h
EMAIL_FROM="Vite & Gourmand <ne-pas-utiliser-cet-exemple@example.com>"
CONTACT_TO=contact@example.com
RESEND_API_KEY=replace-with-resend-api-key
ORS_API_KEY=replace-with-ors-api-key
```

`EMAIL_FROM` doit être une adresse du domaine d’envoi vérifié. L’adresse exacte choisie sur Resend n’est pas publiée dans ce document. `ORS_API_KEY` et `RESEND_API_KEY` n’ont pas de longueur imposée par le projet : la clé est celle fournie par le service, et elle ne s’affiche pas dans les contrôles.

### Construction et exécution

`VITE_API_URL` est lue pendant `docker compose build` du frontend. Elle est inscrite dans les fichiers JavaScript. La modifier demande une reconstruction de l’image `frontend`. Redémarrer seulement le conteneur ne suffit pas.

`TRUST_PROXY`, `CORS_ORIGIN`, `FRONTEND_URL` et les secrets sont lus par le backend au démarrage du conteneur. `TRUST_PROXY=1` indique à Express qu’un seul reverse proxy, ici Caddy, se trouve devant lui. Sans cette valeur, l’adresse du client vue par l’API serait celle de l’hôte local, ce qui fausse notamment les limites de débit. Le modèle laisse `0`, ce qui correspond au développement, où le navigateur appelle l’API directement.

`CORS_ORIGIN` est l’origine autorisée à appeler l’API. En production elle est identique au site, parce que les pages et `/api` partagent le même nom. La variable reste obligatoire : Compose et le backend la réclament lorsque `NODE_ENV` vaut `production`.

`FRONTEND_URL` sert à construire les liens de réinitialisation du mot de passe. Hors de localhost, elle doit commencer par `https://`. Le jeton est placé après `#` et n’est pas envoyé au serveur dans l’adresse de la requête.

Les comptes MariaDB et MongoDB sont créés à l’initialisation d’un volume vide. Changer ensuite seulement le `.env` ne change pas les mots de passe déjà enregistrés dans les volumes.

---

<a id="compose-production"></a>

## 9. Docker Compose en production

Le fichier versionné [`docker-compose.yml`](../../docker-compose.yml) publie le frontend sur `5173` et le backend sur `3000` pour la préproduction locale. Sur le serveur, un fichier `docker-compose.override.yml` existe uniquement sur place. Il n’est pas suivi par Git, et il ne doit pas être ajouté au dépôt.

Il remplace les publications de ports :

```yaml
services:
  frontend:
    ports: !override
      - "127.0.0.1:5173:80"

  backend:
    ports: !override
      - "127.0.0.1:3000:3000"
```

`!override` remplace la liste `ports` du fichier principal au lieu d’y ajouter une ligne. Sans cette balise, Compose cumulerait l’écoute locale et l’écoute sur toutes les interfaces. Avec elle, nginx et Express ne répondent plus qu’à l’hôte, sur l’interface de boucle locale. Caddy, installé sur le même système, peut les joindre. Un visiteur distant ne peut pas ouvrir ces ports directement.

Le `docker-compose.yml` versionné reste la référence des services, des images, des volumes et des sondes. La surcharge ne modifie que les ports.

Contrôle de la configuration, sans l’afficher :

```bash
sudo docker compose config --quiet
```

Cette commande échoue si le fichier est invalide ou si une variable obligatoire manque. Il ne faut pas lancer `sudo docker compose config` sans `--quiet` dans un terminal destiné à être copié ou partagé : la configuration résolue peut contenir les secrets du `.env`.

---

<a id="bases"></a>

## 10. Bases de données

### 10.1 MariaDB — installation neuve

Sur un volume vide, Docker exécute les scripts montés dans `docker-entrypoint-initdb.d`, dans l’ordre du [`docker-compose.yml`](../../docker-compose.yml) :

| Ordre | Fichier du dépôt | Rôle |
|-------|------------------|------|
| `00` | [`database/00-mark-init-incomplete.sh`](../../database/00-mark-init-incomplete.sh) | Crée le marqueur `/var/lib/mysql/.vg-init-incomplete` |
| `01` | [`database/vite_gourmand.sql`](../../database/vite_gourmand.sql) | Schéma, comptes du jeu SQL, catalogue |
| `02` | [`database/02-validate-schema.sh`](../../database/02-validate-schema.sh) | Contrôle les tables critiques et `version_session` |
| `04` | [`database/04-validate-catalogue.sh`](../../database/04-validate-catalogue.sh) | Contrôle le catalogue, puis retire le marqueur |

Le marqueur est posé avant l’import. La sonde de santé exige qu’il ait disparu, en plus de la connexion MariaDB. Si l’initialisation s’interrompt, le volume existe déjà : un redémarrage ne rejoue pas les scripts, et la sonde reste en échec tant que le fichier est présent. Le corps de chaque script Shell est un sous-shell, afin que `set -u` ne se propage pas à l’entrypoint MariaDB. Le détail de cet incident est à la [section 18](#incidents).

Une mise à jour Git ne réinitialise pas une base déjà créée.

Le contrôle du premier démarrage attend 8 menus, 19 plats, 26 associations `menu_plat` et aucun plat orphelin. Le jeu SQL contient aussi 6 allergènes. Il ne contrôle pas, dans `04-validate-catalogue.sh`, le nombre d’associations plat-allergène.

<a id="catalogue-aws"></a>

### 10.2 Catalogue constaté sur AWS

Après reprise de la base déjà présente, le catalogue vérifié le 14 décembre 2026 contenait :

| Élément | Effectif |
|---------|----------|
| Menus | 8 |
| Plats | 19 |
| Associations menu-plat | 26 |
| Allergènes | 6 |
| Associations plat-allergène | 24 |
| Plats orphelins | 0 |

Ce n’était pas une installation neuve. Le volume existant a été conservé. L’ancien catalogue, incomplet, a été enrichi manuellement après diagnostic et sauvegarde logique, avec [`database/enrich_catalogue_menus.sql`](../../database/enrich_catalogue_menus.sql). Cette commande a été un rattrapage de cette base. Ce n’est pas une étape à rejouer à chaque déploiement.

Une installation neuve reçoit le catalogue complet par `vite_gourmand.sql`. Une base ancienne encore à 3 menus peut utiliser `database/apply-enrich-catalogue.sh`, après sauvegarde. Les scripts `preview_catalogue_*.sql` et `migrate_catalogue_*.sql` concernent d’anciens états intermédiaires. Ils ne sont pas montés au démarrage.

<a id="mongodb-stats"></a>

### 10.3 MongoDB et statistiques

Le script [`database/mongo-init-app-user.sh`](../../database/mongo-init-app-user.sh) crée l’utilisateur applicatif lors du premier démarrage d’un volume MongoDB vide. Il ne reconstitue pas les statistiques.

Les totaux viennent des commandes MariaDB. Le script ne peut s’exécuter qu’une fois le backend démarré et les deux bases joignables, donc après la [construction et le démarrage](#demarrage). Il n’est lancé que si les statistiques sont absentes ou doivent être reconstruites. Il ne fait pas partie de chaque redéploiement. La commande et sa place dans le premier déploiement sont à l’[étape qui suit le démarrage](#apres-demarrage).

Le script `backend/scripts/resync-statistiques.js` lit les commandes dont le statut n’est pas « Annulée ». Il recalcule, par menu et par mois de `date_commande`, le nombre de commandes et le chiffre d’affaires. Le chiffre d’affaires ne compte que les statuts Livrée, En attente du retour de matériel et Terminée. Il additionne le prix du menu et les frais de livraison.

La commande peut créer un document, le mettre à jour, ou remettre à zéro un document qui ne correspond plus à aucune commande active. Elle ne supprime pas les documents. Un second passage sans changement de commandes ne réécrit pas les documents déjà justes. L’exécuter sans regard sur une base qui a vécu peut donc remettre des totaux à zéro.

Le 14 décembre 2026, après cette commande sur les données de démonstration déjà présentes dans MariaDB :

| Constat | Valeur |
|---------|--------|
| Commandes historiques | 3 |
| Commande terminée | 1 |
| Commande en préparation | 1 |
| Commande annulée | 1 |
| Commandes non annulées | 2 |
| Commande comptée dans le chiffre d’affaires | 1 |
| Agrégats créés dans MongoDB | 2 |
| Chiffre d’affaires de démonstration | 787 € pour juillet 2026 |

Ces chiffres sont fictifs. Ils servent à la démonstration. Ils ne décrivent pas une activité commerciale.

### 10.4 Scripts de commandes optionnels

[`database/preview_commandes_demo.sql`](../../database/preview_commandes_demo.sql) et [`database/insert_commandes_demo.sql`](../../database/insert_commandes_demo.sql) sont facultatifs. Ils ne font pas partie de l’initialisation Docker et ne doivent pas être lancés automatiquement en production. La prévisualisation est en lecture seule. Elle précède l’insertion. Une sauvegarde est recommandée avant d’écrire dans une base qui contient des données à conserver.

Sur un catalogue neuf, les trois commandes ajoutées visent le Cocktail Dinatoire (menu 4), l’Estival Méditerranéen (menu 7) et le Brunch Festif (menu 8). Le fichier image `menu-15-brunch-festif.webp` conserve un ancien numéro de fichier. La photo est choisie par le titre, pas par cet ancien numéro.

Ces commandes ne sont pas celles qui étaient présentes sur AWS le 14 décembre 2026. Le chiffre de 787 € rappelé ci-dessus vient des seules commandes historiques. `stats:resync` n’est pas déclenché par ces scripts. C’est une opération séparée, seulement si les statistiques doivent être reconstruites.

---

<a id="services-externes"></a>

## 11. Services externes

<a id="heigit"></a>

### 11.1 HeiGIT et OpenRouteService

Le backend géocode d’abord l’adresse de livraison. Si le lieu reconnu, après retrait des accents, a pour localité, municipalité ou comté exactement « bordeaux », et que le pays est la France ou que le code pays est vide, aucun itinéraire n’est demandé. La distance facturée et le prix sont alors 0. Hors de ce cas, l’itinéraire part des coordonnées `CATERER_LATITUDE` et `CATERER_LONGITUDE`. `CATERER_ADDRESS` est une étiquette. Elle n’est pas géocodée pour obtenir le départ. Le prix est 5 € plus 0,59 € par kilomètre, arrondi au centime. La distance routière est arrondie au centième de kilomètre. La clé reste dans `ORS_API_KEY`, sur le serveur.

Le service a été essayé depuis le conteneur backend sur AWS, avec les adresses de ce contrôle :

| Adresse testée | Distance retenue | Livraison |
|----------------|------------------|-----------|
| Bordeaux | 0 km facturé | 0 € |
| Mérignac | 7,67 km | 9,53 € |

Ces résultats valent pour les adresses utilisées. Ils ne décrivent pas toutes les adresses de ces communes. La clé était opérationnelle après la correction décrite à la [section 18](#incident-heigit). Sa valeur n’est pas documentée.

### 11.2 Resend

`EMAIL_PROVIDER=resend` envoie les messages au lieu de les écrire seulement dans le journal. Le domaine d’envoi `viteetgourmand.ooguy.com` a été vérifié chez Resend. Les enregistrements DNS d’authentification des courriels ont été configurés chez Dynu.

Trois moments restent distincts : l’API Resend accepte le message, le message est acheminé, le destinataire le reçoit. L’acceptation par l’API ne prouve pas la réception.

L’envoi transactionnel a fonctionné vers la boîte Proton utilisée pour la démonstration. Le parcours complet de réinitialisation du mot de passe a été réalisé depuis le site public. Les premiers essais vers Gmail ont été refusés par le serveur destinataire avec la réponse SMTP `550 5.7.1`. La cause de ce refus n’est pas établie. La délivrabilité n’est pas garantie auprès de tous les fournisseurs de messagerie.

---

<a id="demarrage"></a>

## 12. Construction et démarrage

Cette section décrit la procédure recommandée pour une nouvelle installation, une fois Docker, le dépôt, le `.env` et la surcharge de ports en place.

Contrôle silencieux :

```bash
sudo docker compose config --quiet
```

Construction séquentielle, pour limiter la mémoire utilisée en même temps sur l’instance de 2 Gio :

```bash
sudo docker compose --parallel 1 build
```

Démarrage :

```bash
sudo docker compose up -d --wait --wait-timeout 180
```

`--wait` attend les sondes de santé Docker. MariaDB, MongoDB et le backend en ont une. Le frontend n’en a pas : sa réponse HTTP se vérifie à part. Le délai de 180 secondes couvre le premier passage des sondes, pas une panne masquée.

État des services :

```bash
sudo docker compose ps
```

`mysql`, `mongo` et `backend` doivent être sains. Le frontend doit être démarré. Son absence de sonde ne le marque pas sain au sens de Docker. Sa réponse HTTP se contrôle à la [section 14](#verifications), avec un code de statut affiché.

<a id="apres-demarrage"></a>

### Après le premier démarrage, avant l’ouverture publique

Cet enchaînement est celui recommandé pour une nouvelle installation, après le premier démarrage et avant l’ouverture publique. Un redéploiement applicatif, décrit à la [section 16](#mise-a-jour), ne le rejoue pas.

`stats:resync` a besoin d’un backend déjà démarré et de bases accessibles. Avant toute future ouverture publique, les statistiques se vérifient. Si elles manquent ou doivent être reconstruites à partir des commandes MariaDB déjà vérifiées, la commande ci-dessous est exécutée. Elle ne s’ajoute pas à chaque mise à jour du site. Lors du déploiement réel du 14 décembre 2026, l’absence de statistiques MongoDB a été constatée après l’ouverture publique, comme indiqué dans la [chronologie de la section 16](#chronologie-14-decembre).

```bash
sudo docker compose exec -T backend npm run stats:resync
```

Les effets possibles sont ceux de la [section 10.3](#mongodb-stats) : création, mise à jour ou remise à zéro. Les chiffres de démonstration obtenus ce jour-là y sont indiqués.

Avant d’exposer le site, les trois comptes de démonstration issus du jeu SQL sont sécurisés. Les nouvelles adresses et les nouveaux mots de passe ne figurent pas dans le dépôt. Ils sont conservés dans le document privé destiné au jury, puis vérifiés par une connexion de chaque rôle.

- Les adresses fictives du jeu SQL sont remplacées.
- Les mots de passe initiaux sont remplacés.
- Les rôles restent ceux du client, de l’employé et de l’administrateur. On vérifie qu’ils n’ont pas changé.
- Le remplacement du mot de passe par l’application incrémente `version_session`. Les sessions déjà ouvertes, portées par d’anciens jetons JWT, ne sont plus acceptées.
- Les liens de réinitialisation encore utilisables sont invalidés : `jeton_reinitialisation.date_invalidation` est renseignée. La table ne contient que l’empreinte SHA-256 du jeton, dans `empreinte_jeton`, jamais le jeton en clair.
- Les identifiants qui en résultent restent hors du dépôt.

Caddy et les contrôles HTTPS viennent ensuite, à la [section 13](#https). Ils ne précèdent pas un backend capable de répondre.

---

<a id="https"></a>

## 13. Domaine et HTTPS

Le nom public est `viteetgourmand.ooguy.com`. Le DNS est géré chez Dynu. L’enregistrement IPv4 visait l’instance EC2 au moment de la mise en ligne. Cette adresse n’étant pas documentée comme élastique, un arrêt de l’instance peut imposer une mise à jour DNS.

Caddy est installé sur l’hôte après le démarrage des conteneurs, selon la documentation officielle pour Ubuntu : [Install — Debian, Ubuntu, Raspbian](https://caddyserver.com/docs/install#debian-ubuntu-raspbian). Il est activé au démarrage du système. Il obtient et renouvelle le certificat HTTPS. L’autorité de certification et les dates de validité ne sont pas relevées ici. Les contrôles HTTPS de la première ouverture ont été faits après cette installation, pas avant.

Configuration utilisée :

```caddyfile
viteetgourmand.ooguy.com {
    encode zstd gzip

    redir /api /api/ 308

    handle_path /api/* {
        reverse_proxy 127.0.0.1:3000
    }

    handle {
        reverse_proxy 127.0.0.1:5173
    }
}
```

`encode` compresse les réponses. La redirection `308` ajoute la barre finale à `/api`, afin que le bloc suivant s’applique. `handle_path /api/*` transmet la requête au backend et retire le préfixe `/api`. Ainsi, `https://viteetgourmand.ooguy.com/api/health` devient `GET /health` sur `127.0.0.1:3000`. Le bloc `handle` envoie le reste du site à nginx.

Avant un rechargement, la configuration se contrôle sans l’appliquer. Le chemin habituel du paquet Caddy est `/etc/caddy/Caddyfile`. Il faut confirmer que c’est bien le fichier chargé par le service si une autre installation a été choisie.

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy
```

Les adresses suivantes ont répondu en HTTPS le 14 décembre 2026 :

- [https://viteetgourmand.ooguy.com](https://viteetgourmand.ooguy.com)
- [https://viteetgourmand.ooguy.com/api/health](https://viteetgourmand.ooguy.com/api/health)
- [https://viteetgourmand.ooguy.com/api/menus](https://viteetgourmand.ooguy.com/api/menus)
- [https://viteetgourmand.ooguy.com/api/avis](https://viteetgourmand.ooguy.com/api/avis)

`GET /health` répond `{"status":"ok"}`. Cette réponse indique que le processus Express est vivant. Elle ne lit pas les commandes.

---

<a id="verifications"></a>

## 14. Vérifications techniques

Depuis l’instance, après le démarrage et, pour les adresses publiques, après Caddy. Chaque commande affiche le code HTTP du GET. La valeur attendue est `200`. `curl -I` enverrait un HEAD, dont le code peut différer. Il n’est pas utilisé ici pour constater un 200.

```bash
curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/health
curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5173/
curl -sS -o /dev/null -w "%{http_code}\n" https://viteetgourmand.ooguy.com/api/health
curl -sS -o /dev/null -w "%{http_code}\n" https://viteetgourmand.ooguy.com/
```

Le corps de la sonde, distinct du code, se lit avec :

```bash
curl -fsS http://127.0.0.1:3000/health
```

Cette commande écrit `{"status":"ok"}` si le GET est un succès, et s’arrête avec une erreur dans le cas contraire. Elle ne fait pas apparaître le nombre 200. C’est le `curl` précédent qui l’affiche.

Ces contrôles HTTPS viennent après l’installation de Caddy. Ils ne précèdent pas le premier démarrage des conteneurs. Le catalogue MariaDB se contrôle avant l’annonce du site. `stats:resync`, s’il est nécessaire, a déjà sa place à l’[étape d’après démarrage](#apres-demarrage). Les effectifs attendus sont ceux de la [section 10.2](#catalogue-aws).

---

<a id="tests"></a>

## 15. Tests en production

### Campagnes automatisées

Ces tests ont été exécutés sur le poste de développement le 14 décembre 2026. Ils ne décrivent pas, à eux seuls, le comportement observé dans le navigateur sur le site public. Les validations fonctionnelles de production sont le tableau suivant. Les chiffres ci-dessous ne proviennent pas d’une seule exécution unique mêlant tous les types de tests.

| Campagne | Date | Résultat |
|----------|------|----------|
| Tests unitaires backend, `npm test` dans `backend/` | 14 décembre 2026 | 462 réussites, 0 échec |
| Tests frontend, `npm test` dans `frontend/` | 14 décembre 2026 | 26 réussites, 0 échec |
| Total de cette campagne unitaire | 14 décembre 2026 | 488 réussites |
| Construction du frontend | 14 décembre 2026 | Réussie |
| ESLint sur les fichiers frontend concernés par la dernière correction | 14 décembre 2026 | Réussi |
| Tests d’intégration MariaDB, `npm run test:integration` | Campagne antérieure | 21 réussites |

Les 21 tests d’intégration n’ont pas été relancés le 14 décembre 2026. Ils ne s’ajoutent pas aux 488. Une campagne du 13 décembre 2026 avait relevé 431 tests backend et 9 tests frontend : ce sont des résultats historiques, dépassés par la campagne du 14.

La préproduction locale avait aussi enregistré des totaux plus anciens, conservés dans [preproduction.md](./preproduction.md). Ils décrivent cette époque, pas la campagne du 14 décembre.

### Essais manuels sur le site public

Le tableau suivant ne reprend que les contrôles confirmés. La création complète d’une nouvelle commande dans le navigateur, sur le site public, n’a pas été enregistrée comme validée. Les essais HeiGIT ont été faits depuis le conteneur backend ; ils sont séparés des essais dans le navigateur.

| Fonctionnalité | Environnement | Action | Résultat attendu | Résultat observé | Statut |
|----------------|---------------|--------|------------------|------------------|--------|
| Site public | Navigateur, HTTPS | Ouvrir la page d’accueil | Le site répond en HTTPS | Page accessible | Confirmé |
| API | HTTPS | Ouvrir `/api/health` | `{"status":"ok"}` | Réponse obtenue | Confirmé |
| Catalogue | Navigateur | Consulter les menus | Huit menus | Huit menus affichés | Confirmé |
| Photographies | Navigateur | Parcourir le catalogue et une fiche | Images de menu et de plat chargées | Photographies affichées | Confirmé |
| Connexion | Navigateur | Se connecter avec les trois profils de démonstration | Chaque rôle atteint son espace | Les trois connexions ont abouti | Confirmé |
| Mot de passe oublié | Navigateur et messagerie | Demander un lien, choisir un nouveau mot de passe, se reconnecter | Parcours complet du compte client | Parcours réalisé | Confirmé |
| Avis | Navigateur | Déposer un avis fictif, le valider avec le compte employé | L’avis accepté apparaît sur l’accueil | Affiché sur l’accueil | Confirmé |
| Graphiques | Navigateur, compte administrateur | Ouvrir les statistiques | Graphiques généraux visibles | Consultés | Confirmé |
| Chiffre d’affaires | Navigateur, après la Pull Request #27 | Filtrer, provoquer une erreur, une absence de résultat, puis réinitialiser | Messages explicites ; un montant nul resterait affiché ; le total annuel et les graphiques généraux restent en place | Comportement confirmé | Confirmé |
| Livraison Bordeaux | Conteneur backend, HeiGIT | Estimer l’adresse de test à Bordeaux | 0 km facturé, 0 € | 0 km, 0 € | Confirmé |
| Livraison Mérignac | Conteneur backend, HeiGIT | Estimer l’adresse de test à Mérignac | Distance et prix calculés | 7,67 km, 9,53 € | Confirmé |
| E-mail Proton | Resend et boîte de démonstration | Recevoir un message transactionnel | Message reçu | Reçu | Confirmé |
| E-mail Gmail | Resend vers Gmail | Recevoir le même type de message | Réception | Refus SMTP `550 5.7.1` | Non abouti |
| Nouvelle commande complète | Navigateur, site public | Créer une commande de bout en bout | Commande enregistrée | Non consigné | Non revendiqué |

Les identifiants utilisés pour ces connexions ne sont pas ceux à recopier depuis cette page. Ils restent dans le document privé destiné au jury. Les comptes créés par `database/vite_gourmand.sql` sur un volume neuf sont décrits dans le [README](../../README.md) et le [manuel](./manuel-utilisateur.md) comme jeu local. Ils ne sont pas présentés ici comme la liste des comptes du serveur.

---

<a id="mise-a-jour"></a>

## 16. Mise à jour

### Branches

| Branche | Rôle |
|---------|------|
| `main` | Version stable. C’est elle qui est déployée sur AWS |
| `developpement` | Intégration |
| Branche dédiée | Fonctionnalité ou correctif, puis Pull Request |

Le correctif des filtres du chiffre d’affaires a suivi ce cycle : branche de correctif, Pull Request #26, fusion dans `developpement`, Pull Request #27 vers `main`, puis redéploiement du commit `04ddbae`.

<a id="redeploiement"></a>

### Procédure recommandée pour une mise à jour ultérieure

Cette suite sert à une prochaine mise à jour, une fois le site déjà en service. Elle ne retrace pas l’ordre des opérations du 14 décembre 2026. Cet ordre est la [chronologie constatée](#chronologie-14-decembre).

Elle met à jour le site et l’API sans reconstruire les bases et sans les recréer. Elle convient lorsque les schémas et l’infrastructure ne changent pas. Une évolution de MariaDB ou de MongoDB demande une migration analysée à part. Le redéploiement recrée les conteneurs applicatifs : il ne s’agit pas d’une mise à jour sans interruption.

Sur le serveur, dans le dépôt :

```bash
git status
git pull --ff-only origin main
git log -3 --oneline
```

`git pull --ff-only` refuse la mise à jour si l’historique local a divergé. On s’arrête alors pour comprendre l’écart, au lieu d’écraser le dépôt du serveur.

```bash
sudo docker compose config --quiet
sudo docker compose --parallel 1 build backend frontend
```

Seuls le backend et le frontend sont reconstruits. La construction reste séquentielle à cause de la mémoire.

```bash
sudo docker compose up -d \
  --no-deps \
  --no-build \
  --pull never \
  --force-recreate \
  --wait \
  --wait-timeout 180 \
  backend frontend
```

| Option | Rôle dans cette commande |
|--------|--------------------------|
| `--no-deps` | Ne redémarre pas MariaDB ni MongoDB |
| `--no-build` | Utilise les images déjà construites par la commande précédente |
| `--pull never` | N’essaie pas de télécharger une autre image |
| `--force-recreate` | Recrée les conteneurs même si la configuration Compose semble inchangée, afin qu’ils prennent la nouvelle image |
| `--wait` | Attend la sonde du backend |
| `--wait-timeout 180` | Limite cette attente |

Puis :

```bash
sudo docker compose ps
```

### Image réellement utilisée

Après une reconstruction, un conteneur peut encore porter une image précédente si elle n’a pas été recréée. `docker compose images -q` affiche l’image déjà attachée aux conteneurs créés. La comparer à `.Image` du même conteneur ne prouve pas que cette image est la dernière construite.

Le projet Compose prend par défaut le nom du répertoire, `vite-et-gourmand`, sauf si `COMPOSE_PROJECT_NAME` en impose un autre. Les images construites pour les services s’appellent alors `vite-et-gourmand-backend:latest` et `vite-et-gourmand-frontend:latest`.

Pour chaque service, on compare `.Image` du conteneur en cours d’exécution et `.Id` de cette image `latest`. Un conteneur absent, une commande en échec ou un identifiant vide arrête le contrôle sur une erreur explicite, sans le faire passer pour une concordance.

```bash
(
  echec=0

  for service in backend frontend; do
    image_attendue="vite-et-gourmand-${service}:latest"
    conteneur="$(sudo docker compose ps -q "$service" 2>/dev/null || true)"

    if [ -z "$conteneur" ]; then
      echo "Échec : aucun conteneur en cours pour ${service}." >&2
      echec=1
      continue
    fi

    if ! image_conteneur="$(sudo docker inspect --format '{{.Image}}' "$conteneur")"; then
      echo "Échec : inspection du conteneur ${service} impossible." >&2
      echec=1
      continue
    fi

    if ! image_construite="$(sudo docker image inspect --format '{{.Id}}' "$image_attendue")"; then
      echo "Échec : image ${image_attendue} introuvable." >&2
      echec=1
      continue
    fi

    if [ -z "$image_conteneur" ] || [ -z "$image_construite" ]; then
      echo "Échec : identifiant absent pour ${service}." >&2
      echec=1
      continue
    fi

    if [ "$image_conteneur" = "$image_construite" ]; then
      echo "${service} : le conteneur utilise ${image_attendue}."
    else
      echo "Échec : ${service} n'utilise pas ${image_attendue}." >&2
      echec=1
    fi
  done

  if [ "$echec" -ne 0 ]; then
    exit 1
  fi
)
```

Les parenthèses lancent ce contrôle dans un sous-shell. Un `exit 1` quitte ce sous-shell. Il ne ferme pas la session SSH interactive de l’administrateur.

Si les identifiants diffèrent, la recréation forcée de `backend` et `frontend`, avec les options de la procédure recommandée, remet les deux conteneurs sur les images construites. Elle ne recrée pas les bases. Le 14 décembre, le premier écart ne concernait que le backend, avant Caddy : c’est l’[incident 2](#incident-image). Le redéploiement du commit `04ddbae` a, lui, reconstruit et recréé les deux services, puis la concordance des deux identifiants a été constatée.

<a id="chronologie-14-decembre"></a>

### Chronologie constatée le 14 décembre 2026

Les premiers essais HeiGIT et Resend ont précédé le démarrage complet de la pile Docker. Ils ont été faits avec des conteneurs backend temporaires.

Ensuite, l’ordre constaté est le suivant :

1. Le correctif MariaDB est intégré dans `main` au commit `579e548`.
2. Sauvegarde du catalogue existant, puis enrichissement de ce catalogue.
3. Reconstruction des images et démarrage des services.
4. Détection de l’ancienne image backend encore utilisée.
5. Recréation forcée du backend uniquement.
6. Vérification de la concordance des images et de la disponibilité locale de l’API.
7. Sécurisation des comptes de démonstration.
8. Installation et configuration de Caddy.
9. Publication HTTPS.
10. Constat de l’absence de statistiques MongoDB.
11. Reconstruction des statistiques avec `stats:resync`.
12. Identification des problèmes ergonomiques des filtres.
13. Correctif intégré dans `main` au commit `04ddbae`.
14. Reconstruction et recréation des deux services applicatifs.
15. Vérification réussie des deux identifiants d’images, des réponses locales et des réponses HTTPS.
16. Validation fonctionnelle des filtres en production.

Cette liste décrit ce qui a eu lieu. La [procédure recommandée](#redeploiement) sert à une mise à jour ultérieure. Elle ne rejoue pas chacune de ces étapes.

---

<a id="sauvegardes"></a>

## 17. Sauvegarde et retour arrière

### Opération réalisée

Avant l’enrichissement du catalogue sur AWS, une sauvegarde logique MariaDB a été faite. Le fichier a été créé hors du dépôt, avec des permissions restrictives. Sa taille non nulle et le marqueur de fin d’export ont été vérifiés. Aucune restauration complète de cette sauvegarde n’a été testée. Elle n’est ni une stratégie automatique, ni une restauration validée.

La procédure exécutée est la suivante. Elle se lance depuis le dépôt, avec le compte d’administration, sans placer `sudo` autour de tout le bloc : seul Docker est appelé avec `sudo`. Le répertoire `$HOME/vg-backups` est celui de ce compte. Il n’est pas dans le dépôt Git.

```bash
(
  set -e
  umask 077
  mkdir -p "$HOME/vg-backups"
  sauvegarde="$(mktemp "$HOME/vg-backups/mariadb.XXXXXX.sql")"
  sudo docker compose exec -T mysql bash -ec \
    'export MYSQL_PWD="$MYSQL_PASSWORD"
     exec mariadb-dump \
       --single-transaction \
       --quick \
       --comments \
       --dump-date \
       -u"$MYSQL_USER" "$MYSQL_DATABASE"' \
    > "$sauvegarde"
  test -s "$sauvegarde"
  tail -n 1 "$sauvegarde" | grep -q '^-- Dump completed'
  echo "Sauvegarde écrite : $sauvegarde"
)
```

`umask 077` s’applique avant toute création de fichier. `mktemp` donne un nom unique. Le sous-shell s’arrête à la première commande en échec. À l’intérieur du conteneur, `MYSQL_PASSWORD` est copiée dans `MYSQL_PWD`, puis `mariadb-dump` est lancé avec `-u` et le nom de base. Ces variables sont déjà présentes dans l’environnement du service `mysql`. Aucun mot de passe n’est écrit dans la commande lancée sur l’hôte, et l’argument `--password` n’est pas utilisé. `test -s` refuse un fichier vide. `tail -n 1` isole la dernière ligne. Elle doit commencer par `-- Dump completed`.

Le fichier contient des données sensibles. La colonne `utilisateur.password` conserve l’empreinte bcrypt du mot de passe, pas le mot de passe. La table `jeton_reinitialisation` conserve `empreinte_jeton`, empreinte SHA-256 de 64 caractères, et non le jeton de réinitialisation en clair. Le fichier se traite comme un secret : pas de copie dans le dépôt, pas d’envoi dans un canal public.

### Recommandations, non réalisées comme procédure éprouvée

- Copier les sauvegardes hors de l’instance. Un volume sur le même disque ne protège pas d’une perte de l’instance.
- Prévoir une sauvegarde MongoDB. Les statistiques peuvent être reconstruites depuis MariaDB avec `stats:resync`, dans les limites décrites à la [section 10.3](#mongodb-stats) : les documents orphelins sont remis à zéro, pas supprimés, et la commande ne doit pas être lancée sans savoir quelles commandes sont lues.
- Essayer une restauration dans un environnement isolé, sur un volume neuf, avant d’en avoir besoin sur l’instance publique.
- Pour un retour arrière applicatif : revenir à un commit `main` identifié, reconstruire les images de ce commit, recréer les conteneurs `backend` et `frontend`, puis comparer les identifiants d’image. Cette manœuvre ne défait pas à elle seule une migration de schéma déjà appliquée.

Aucune commande de suppression de volumes n’est donnée ici. `docker compose down -v` efface les données des bases. Ce n’est pas une procédure de retour arrière pour cette production.

---

<a id="incidents"></a>

## 18. Incidents et résolutions

L’ordre constaté est celui de la [chronologie du 14 décembre 2026](#chronologie-14-decembre). Les premiers essais HeiGIT et Resend ont précédé le démarrage complet de la pile Docker : des conteneurs backend temporaires ont servi à ce moment-là. Le correctif MariaDB de `main`, commit `579e548`, a été suivi de la sauvegarde et de l’enrichissement du catalogue existant, puis de la reconstruction et du démarrage. L’ancienne image backend a été détectée à ce moment-là, et seul ce conteneur a été recréé. Les images et l’API locale ont été vérifiées, les comptes de démonstration sécurisés, puis Caddy installé et le HTTPS publié. L’absence de statistiques MongoDB a été constatée après cette publication, et corrigée par `stats:resync`. Les filtres ont été corrigés ensuite, au commit `04ddbae`. Les deux services applicatifs ont alors été reconstruits et recréés. Les deux identifiants d’images, les réponses locales et les réponses HTTPS ont concordé, puis les filtres ont été validés sur le site.

### Incident 1 — Initialisation MariaDB interrompue sous Linux

**Symptôme.** Au premier démarrage sur AWS, le catalogue s’est arrêté à 3 menus, 9 plats et 9 associations.

**Diagnostic.** Les mêmes scripts aboutissaient sous Docker Desktop sur Windows. Sous Docker Engine sur Linux, les scripts Shell déposés sans droit d’exécution sont chargés par l’entrypoint MariaDB au lieu d’être exécutés à part.

**Cause.** Un script chargé dans ce shell activait `nounset`. L’option restait active pour la suite de l’entrypoint, qui s’interrompait ensuite. L’initialisation ne se rejoue pas quand le volume existe déjà. L’ancienne sonde pouvait alors considérer la base comme saine malgré un catalogue incomplet.

**Correction.** Les corps des scripts Shell ont été isolés dans des sous-shells. Le catalogue complet a été intégré dans `vite_gourmand.sql`. Le marqueur `/var/lib/mysql/.vg-init-incomplete` est posé avant l’import et retiré seulement si le contrôle du catalogue réussit. La sonde échoue tant que ce fichier est présent. Pull Requests #24 et #25. Le commit intégré dans `main` et présent sur le serveur pour la suite est `579e548`.

**Vérification.** Reprise sur AWS après sauvegarde logique, sans supprimer le volume. Le catalogue a ensuite été complété par l’enrichissement manuel, puis contrôlé aux effectifs de la [section 10.2](#catalogue-aws).

**Prévention.** Ne pas traiter un volume déjà créé comme une installation neuve. Lire les journaux, sauvegarder, puis reprendre. Réserver la suppression du volume à un environnement jetable dont on a confirmé qu’il ne contient rien à garder.

<a id="incident-image"></a>

### Incident 2 — Ancienne image backend encore utilisée

**Symptôme.** Après la reconstruction et le démarrage qui ont suivi le commit `579e548`, le conteneur backend utilisait encore l’image précédente. Caddy n’était pas encore installé.

**Diagnostic.** Comparaison de `.Image` du conteneur en cours et de `.Id` de `vite-et-gourmand-backend:latest`.

**Cause.** La cause interne de cet écart n’a pas été établie. Le conteneur n’avait pas pris la nouvelle image.

**Correction.** Recréation forcée du backend uniquement. Le frontend n’a pas été recréé à cette étape.

**Vérification.** Les identifiants concordaient. L’API répondait en local.

**Prévention.** Après chaque reconstruction applicative, comparer l’image du conteneur et l’image construite avant de considérer la mise à jour faite.

<a id="incident-heigit"></a>

### Incident 3 — Authentification HeiGIT

**Symptôme.** Les premiers appels de géocodage, faits depuis des conteneurs backend temporaires avant le démarrage complet de la pile Docker, répondaient HTTP 403.

**Diagnostic.** Contrôle de la configuration sans afficher la clé.

**Cause.** La clé API avait été saisie en double dans la variable.

**Correction.** La valeur a été ressaisie une seule fois.

**Vérification.** Le service a ensuite répondu. Les essais Bordeaux et Mérignac de la [section 11.1](#heigit) ont abouti.

**Prévention.** Ne pas afficher la clé pour la contrôler. Vérifier sa présence et l’absence de doublon par une comparaison de longueur ou un appel de service, pas par une copie dans un ticket ou un document.

### Incident 4 — Délivrabilité des courriels

**Symptôme.** Les premiers essais Resend, faits eux aussi depuis des conteneurs backend temporaires avant le démarrage complet de la pile, montraient une acceptation par l’API. Gmail refusait la livraison avec `550 5.7.1`.

**Diagnostic.** L’acceptation par l’API et le refus du serveur destinataire ont été distingués. La cause du refus Gmail n’est pas identifiée.

**Correction.** Aucune correction définitive côté Gmail. Les essais de démonstration ont été poursuivis vers une boîte Proton dédiée, après vérification du domaine d’envoi et des enregistrements DNS chez Dynu.

**Vérification.** Réception sur Proton, et réinitialisation du mot de passe réalisée depuis le site public.

**Prévention.** Ne pas conclure qu’un message accepté par Resend est reçu. Conserver un destinataire de contrôle dont la réception a été constatée. La limitation Gmail reste à investiguer.

### Incident 5 — Statistiques MongoDB absentes

**Symptôme.** Après la publication HTTPS, les commandes historiques étaient dans MariaDB. MongoDB répondait, sans document statistique.

**Diagnostic.** L’initialisation MongoDB crée l’utilisateur applicatif. Elle ne calcule pas les totaux.

**Cause.** `stats:resync` n’avait pas encore été exécuté sur cette base.

**Correction.** `sudo docker compose exec -T backend npm run stats:resync` après contrôle des commandes MariaDB.

**Vérification.** Deux agrégats créés, et un chiffre d’affaires de démonstration de 787 € pour juillet 2026, cohérent avec une commande terminée parmi les trois commandes historiques.

**Prévention.** Prévoir cette commande dans l’installation initiale, une fois les données MariaDB vérifiées. Ne pas la relancer à l’aveugle lors d’un simple redéploiement.

### Incident 6 — Filtres du chiffre d’affaires

**Symptôme.** Une recherche sans résultat ne montrait rien. Le format attendu, une période incomplète et une période incohérente n’étaient pas signalés clairement. D’anciennes erreurs ou d’anciens résultats pouvaient rester affichés.

**Diagnostic.** Contrôle du formulaire administrateur et de `GET /statistiques/chiffre-affaires/filtre`.

**Cause.** La validation reposait trop sur le navigateur, et l’interface ne distinguait pas l’absence de données d’un montant à zéro.

**Correction.** Validation dans la page et dans l’API, format de période strict, messages en français, état de chargement, ignorance d’une réponse périmée, bouton de réinitialisation. Le total annuel et les graphiques généraux ne passent pas par ce filtre. Pull Requests #26 et #27.

**Vérification.** Après le commit `04ddbae`, les deux services applicatifs ont été reconstruits et recréés. Les deux identifiants d’images concordaient. Les réponses locales et les réponses HTTPS étaient disponibles. Les filtres, les messages d’erreur, le message d’absence de résultat et la réinitialisation ont ensuite été confirmés sur le site. Le total annuel et les graphiques généraux restaient affichés.

**Prévention.** Conserver les tests unitaires de ces règles dans `npm test`. Une recherche valide sans donnée doit rester une réponse HTTP 200 avec une liste vide, distincte d’une erreur HTTP 400.

---

<a id="limites"></a>

## 19. Limites et perspectives

Ces points ne sont pas en place. Les noter ici ne les réalise pas.

| Limite | Conséquence |
|--------|-------------|
| Une seule instance | L’arrêt du serveur ou de la zone interrompt le site |
| 2 Gio de mémoire | Les constructions d’images se font une par une |
| Déploiement manuel | La mise à jour dépend des commandes lancées sur l’hôte |
| Pas de pipeline de déploiement documenté | Rien ne déploie `main` automatiquement |
| Pas de sauvegarde automatique vérifiée | La sauvegarde MariaDB du 14 décembre est ponctuelle |
| Restauration complète non testée | Le fichier de sauvegarde n’a pas été rejoué |
| Gmail | Le refus `550 5.7.1` n’est pas expliqué |
| Adresse IPv4 | Elle peut changer si l’instance est arrêtée, faute d’adresse élastique documentée |
| Swap | Actif pendant le déploiement ; sa présence après redémarrage n’est pas vérifiée |
| Tests de charge | Aucune campagne documentée |
| Supervision | Les sondes Docker et Caddy ne préviennent personne à l’extérieur |

Les améliorations correspondantes — copies externes, essai de restauration, surveillance, restriction SSH confirmée, adresse stable — restent à faire. Elles ne sont pas déclarées terminées.
