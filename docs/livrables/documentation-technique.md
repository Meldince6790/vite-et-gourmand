# Documentation technique — Vite & Gourmand

Document destiné au dossier projet (titre professionnel Développeur Web et Web Mobile).

Il décrit l’architecture et les réalisations présentes dans le dépôt. Les règles métier correspondantes sont dans [le document des règles métier](../conception/02-regles-metiers.md). Les dessins d’ensemble sont dans `docs/diagrammes/`.

## Comment lire ce document

Chaque sujet commence par une explication en langage courant, puis donne les précisions utiles à un développeur.

Ce document décrit le fonctionnement implémenté. Il ne présente pas ces choix comme une sécurité absolue, ni comme une conformité réglementaire complète.

---

## 1. Présentation

**En clair.** Vite & Gourmand est le site d’un traiteur. Un visiteur consulte les menus et les avis déjà acceptés. Un client crée un compte, commande et suit sa commande. Un employé prépare les commandes, met à jour le catalogue et modère les avis. Un administrateur gère les comptes employés et consulte les statistiques.

**Côté technique.** Deux parties se complètent. Le frontend est ce que la personne voit dans le navigateur. Le backend est le programme qui, sur le serveur, vérifie les demandes et consulte les bases de données. Ils s’appuient sur les technologies suivantes.

| Technologie | Rôle en langage courant | Précision |
|-------------|-------------------------|-----------|
| **React** | Construit les pages affichées dans le navigateur. | Bibliothèque d’interface. La navigation entre les pages utilise React Router. |
| **Vite** | Prépare les fichiers du site pour qu’ils soient rapides à charger. | Cette préparation s’appelle le build. En préproduction, son résultat est le dossier `dist/`. |
| **Node.js** | Fait tourner le programme du serveur. | Environnement d’exécution JavaScript. En préproduction, il est livré dans une image Docker : un paquet figé du programme, prêt à être démarré. |
| **Express** | Reçoit les demandes du navigateur et renvoie les réponses. | Framework du serveur : un cadre prêt à l’emploi sur lequel les adresses de Vite & Gourmand sont construites. |
| **MariaDB** | Conserve les informations liées entre elles : comptes, menus, commandes, avis. | Base relationnelle, version 10.11 dans Docker Compose. |
| **MongoDB** | Conserve les totaux utilisés pour les graphiques. | Base orientée documents, version 7. Elle ne remplace pas MariaDB. |
| **Docker Compose** | Démarre ensemble le site, le serveur et les deux bases, avec la même recette sur une autre machine. | Quatre services : `frontend`, `backend`, `mysql`, `mongo`. |
| **nginx** | Distribue les pages déjà construites. | Utilisé dans l’image frontend de préproduction, pas pendant le développement avec le serveur Vite. |
| **OpenRouteService** | Transforme une adresse en position, puis estime la distance routière. | Service externe. La clé reste sur le serveur. |
| **Resend** | Envoie les e-mails lorsqu’il est configuré. | Service externe. En local, l’envoi est le plus souvent simulé. |

Le navigateur ne parle jamais directement à MariaDB, à MongoDB, à OpenRouteService ni à Resend.

La préproduction est l’environnement Docker qui fait tourner le site dans des conditions proches d’une mise en ligne, tout en restant sur la machine locale. Depuis le 14 décembre 2026, le site public est [https://viteetgourmand.ooguy.com](https://viteetgourmand.ooguy.com), au commit `04ddbae` de `main`. Son installation est décrite dans le [déploiement en production](./deploiement-production.md). Les adresses locales de ce document restent celles du développement et de la préproduction.

---

## 2. Architecture générale

**En clair.** La page demande une information au serveur. Le serveur interroge la base concernée, ou un service extérieur, puis répond.

Deux choses différentes ne doivent pas être confondues. Le mot de passe choisi par une personne n’est pas rangé dans la configuration : seule sa forme hachée est conservée dans MariaDB. Les secrets techniques, eux, viennent des variables d’environnement. Ce sont par exemple la clé qui signe les connexions, les clés des services externes et les identifiants qui permettent au serveur d’ouvrir les bases de données.

Le navigateur et le serveur échangent en HTTP, le protocole habituel du web. Les informations voyagent en JSON, un texte structuré, par exemple le titre d’un menu et son prix. L’ensemble des demandes prévues forme l’API. Elle est dite REST : chaque action a une adresse, comme la création d’une commande.

```text
Navigateur
    │
    │  demande les pages, les images et les fichiers JavaScript
    ▼
Distribution des fichiers
    développement : serveur Vite
    préproduction : nginx
    │
    ▼
Le navigateur exécute l'application React
    │
    │  appels directs HTTP / JSON
    │  vers l'adresse VITE_API_URL
    │  (ces appels ne passent pas par nginx)
    ▼
Backend (Express)
    │
    ├─► MariaDB          comptes, catalogue, commandes, avis, jetons
    ├─► MongoDB          totaux statistiques
    ├─► OpenRouteService géocodage et distance routière
    └─► Resend           e-mails, seulement si EMAIL_PROVIDER=resend
```

nginx distribue les fichiers du site. Le fichier `frontend/nginx.conf` ne contient pas de transmission vers Express. Le serveur de développement Vite n’en contient pas non plus. Après le chargement des pages, le navigateur appelle l’API à l’adresse `VITE_API_URL`. En local, c’est le port 3000, et les pages sont servies à part.

En production, Caddy est installé sur l’hôte Ubuntu, devant les conteneurs. Il termine le HTTPS et transmet le site à nginx sur `127.0.0.1:5173`. Les requêtes dont l’adresse commence par `/api` sont transmises à Express sur `127.0.0.1:3000`, après retrait de ce préfixe. `VITE_API_URL` vaut alors `https://viteetgourmand.ooguy.com/api`. `TRUST_PROXY=1` indique à Express qu’un seul reverse proxy se trouve devant lui. Le fichier de surcharge des ports n’est pas versionné. Le Caddyfile et les commandes sont dans le [déploiement en production](./deploiement-production.md).

En mode `log`, aucun e-mail ne quitte le serveur : le contenu autorisé est seulement écrit dans le journal.

Les adresses et les secrets techniques viennent des variables d’environnement. Le modèle sans valeur réelle est `.env.example`. Docker Compose lit le fichier `.env` à la racine. Aucune clé n’est écrite dans ce document.

Le schéma ci-dessus est un résumé textuel. Aucun dessin supplémentaire n’est joint à cette version du document.

### Rôle de chaque couche

| Couche | Rôle |
|--------|------|
| **Frontend** | Pages, navigation, appels à l’API, contrôle d’affichage selon le rôle (`ProtectedRoute`), graphiques (Chart.js). |
| **Backend** | Règles métier, authentification, autorisation, montants définitifs, livraison, e-mails, statistiques. |
| **MariaDB** | Données métier et liens imposés entre elles. Une transaction y groupe des écritures : elles sont toutes conservées, ou toutes annulées. |
| **MongoDB** | Agrégats de commandes et de chiffre d’affaires, par menu et par mois. |
| **Services externes** | Distance routière et, selon la configuration, envoi d’e-mails. |

La page de commande affiche une estimation. Les montants enregistrés sont ceux que le backend recalcule.

---

## 3. Architecture backend

**En clair.** Cette partie décrit le programme qui répond aux demandes, pas les pages visibles. Une route, ou endpoint, est l’adresse d’une action : `POST /auth/login` sert à se connecter, `GET /menus` sert à lire le catalogue.

Un middleware est un contrôle placé devant cette adresse. Avant la création d’un employé, l’un vérifie la connexion et un autre vérifie que la personne est administrateur. La demande n’atteint la suite que si ces contrôles passent.

Le pool de connexions est un petit ensemble de liaisons déjà ouvertes vers MariaDB. Le serveur en reprend une pour chaque demande, au lieu d’en créer une nouvelle à chaque fois.

Point d’entrée : `backend/src/app.js` (`npm start` → `node src/app.js`).

| Dossier | Responsabilité |
|---------|----------------|
| **routes** | Adresses HTTP et enchaînement des contrôles (connexion, rôle, limite de débit). |
| **controllers** | Lecture de la demande, appel du service, réponse HTTP. |
| **services** | Règles métier : commandes, comptes, réinitialisation, e-mails, itinéraire, statistiques. |
| **repositories** | Requêtes SQL des commandes (`CommandeRepository`). |
| **models** | Accès MariaDB et modèle MongoDB `Statistique`. |
| **domain** | Objet `Commande` : prix, droits du client, statuts. |
| **middlewares** | JWT (`auth`), connexion facultative (`optionalAuth`), compte actif et version de session (`activeUser`), rôles (`role`), limites de débit. |
| **config** | Pool MariaDB (`mysql2`) et connexion MongoDB (`mongoose`). |
| **utils** | Politique de mot de passe, transaction MariaDB, messages d’erreur sûrs. |

Un JWT (JSON Web Token) est un jeton signé. Après la connexion, le navigateur le renvoie pour prouver qui demande la page. Le serveur le vérifie au lieu de redemander le mot de passe à chaque clic.

### Principales familles de routes

Montées depuis `backend/src/routes/index.js` :

| Préfixe | Domaine |
|---------|---------|
| `GET /` | Message de disponibilité de l’API |
| `GET /health` | Sonde de santé : le serveur répond-il ? Aucune commande n’est lue. |
| `/auth` | Connexion, demande de réinitialisation, choix du nouveau mot de passe |
| `/utilisateurs` | Profil, inscription, comptes employés |
| `/menus`, `/plats`, `/allergenes`, `/themes`, `/regimes` | Catalogue |
| `/commandes` | Cycle de vie des commandes |
| `/livraison` | Estimation des frais |
| `/avis` | Consultation, dépôt, modération |
| `/horaires` | Horaires d’ouverture |
| `/statistiques` | Indicateurs réservés à l’administrateur |
| `/contact` | Formulaire de contact |

Cette séparation permet de tester une règle métier sans passer par HTTP.

---

## 4. Architecture frontend

**En clair.** Les pages affichent les informations et envoient les formulaires. La page de commande calcule et affiche une estimation du montant. Le backend recalcule les montants définitifs et vérifie les droits de l’utilisateur avant l’enregistrement. Le contrôle d’affichage selon le rôle ne décide pas, à lui seul, si une personne a le droit d’agir.

Stack : React, Vite, React Router, Chart.js / react-chartjs-2.

| Élément | Rôle |
|---------|------|
| **pages/** | Écrans : accueil, menus, commande, espaces client, employé et administrateur, connexion, mot de passe oublié, nouveau mot de passe, contact, mentions, CGV. |
| **components/** | Éléments réutilisables : navigation, carte de menu, route protégée, règles de mot de passe, graphiques. |
| **layouts/** | `MainLayout` : titre, navigation, pied de page. |
| **context/** et **hooks/** | Session en mémoire de la page et jeton conservé dans `localStorage`. |
| **services/** | Appels HTTP vers l’API. |
| **utils/password.js** | Même contrôle de mot de passe que le serveur, avant l’envoi du formulaire. |
| **styles/** | Feuilles de styles. |
| **data/** | Correspondance entre un menu ou un plat et son image dans `public/images/`. |

Les routes sensibles sont entourées par `ProtectedRoute`, qui regarde le rôle déjà connu du navigateur. Ce contrôle améliore la navigation. La décision réelle est reprise par l’API.

Sur la page de commande, l’estimation reprend le prix brut, la remise de 10 % lorsque le nombre de personnes atteint le minimum du menu plus 5, puis le prix du menu après remise. Le total estimé ajoute les frais renvoyés par l’API. Le récapitulatif indique que le montant définitif est recalculé par le serveur. À l’envoi, la distance et les frais de livraison ne sont pas transmis comme montants à enregistrer.

En préproduction, le build a déjà produit les fichiers du dossier `dist/`. nginx les sert et renvoie `index.html` pour les adresses du site (`try_files`). Les fichiers sous `/assets/` peuvent rester en cache. `index.html` ne reçoit pas un cache long, afin qu’une ancienne page ne pointe pas vers un paquet périmé. Les appels à l’API partent ensuite du navigateur vers le backend, sans être relayés par nginx.

---

## 5. Authentification et autorisation

**En clair.** L’authentification répond à la question : « qui est cette personne ? ». L’autorisation répond à une autre question : « cette personne a-t-elle le droit de faire cette action ? ».

Un visiteur peut ouvrir le catalogue sans compte. Pour commander, il s’inscrit ou se connecte. Le serveur reconnaît ensuite le compte grâce au jeton, puis vérifie le rôle avant une action réservée.

### 5.1 Inscription

L’inscription publique est `POST /utilisateurs`. Le rôle éventuellement envoyé dans le formulaire est ignoré : le compte créé est toujours un client (`role_id` 1). Le mot de passe est contrôlé, puis conservé sous une forme protégée. Un e-mail de bienvenue est tenté ensuite. S’il échoue, le compte reste créé.

La création est limitée à 10 demandes par heure et par adresse IP.

### 5.2 Connexion

`POST /auth/login` cherche le compte par son e-mail, compare le mot de passe avec la forme protégée, puis refuse un compte désactivé. Le message reste « Identifiants incorrects. » dans ces trois cas.

Si la connexion réussit, le serveur signe un JWT avec le secret `JWT_SECRET`. La durée de vie vient de `JWT_EXPIRES`. La vérification n’accepte que l’algorithme HS256.

Le contenu signé comprend l’identifiant du compte, son rôle, son e-mail et le numéro `version_session` :

```javascript
const token = jwt.sign(
  {
    utilisateur_id: utilisateur.utilisateur_id,
    role_id: utilisateur.role_id,
    email: utilisateur.email,
    version_session: utilisateur.version_session ?? 0,
  },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES },
);
```

Le navigateur renvoie ce jeton dans l’en-tête `Authorization: Bearer …`. Le mot de passe n’est pas renvoyé dans la réponse.

La connexion est limitée à 5 tentatives en 15 minutes par adresse IP.

Le dessin de cet échange est [le diagramme de séquence de connexion](../diagrammes/sequence-login.svg). Le contrôle du numéro de version a lieu lors d’une demande ultérieure, pas dans le dessin de la connexion elle-même. Il est détaillé à la section 8.

### 5.3 Rôles et contrôles

| Rôle | `role_id` | Actions autorisées par l’API |
|------|-----------|------------------------------|
| Client | 1 | Ses commandes, l’estimation de livraison, le dépôt d’un avis, son profil |
| Employé | 2 | Catalogue, traitement des commandes, horaires, modération des avis |
| Administrateur | 3 | Les mêmes actions métier que l’employé, plus les comptes employés et les statistiques |

L’administrateur peut :

- lister les comptes (`GET /utilisateurs`) ;
- créer un employé (`POST /utilisateurs/employe`), toujours avec le rôle 2 ;
- activer ou désactiver un compte seulement s’il s’agit déjà d’un employé (`PATCH /utilisateurs/:id/actif`).

Il ne peut pas créer un autre administrateur. Aucune route ne change le rôle d’un compte existant. La modification du profil ne porte que sur le nom, le prénom, le téléphone, la ville, le pays et l’adresse. Ces limites correspondent à la règle RM-072.

| Middleware | Rôle |
|------------|------|
| `auth.middleware.js` | Exige un JWT Bearer HS256, recharge le compte, refuse un compte inactif ou un mauvais numéro de session. |
| `optionalAuth.middleware.js` | Reconnaît un visiteur connecté actif, sinon traite la demande comme anonyme. |
| `activeUser.js` | Relit `actif` et `version_session`. |
| `role.middleware.js` | N’accepte que les rôles indiqués sur la route. |
| `rateLimit.middleware.js` | Limite la connexion, le contact, l’inscription, la création de commande et la réinitialisation. |

Sans jeton d’employé ou d’administrateur, les avis publics sont seulement ceux au statut **Validé**.

---

## 6. Politique des mots de passe

**En clair.** Quand une personne choisit un nouveau mot de passe, le site lui demande une phrase difficile à deviner. Cette règle s’applique à l’inscription d’un client, à la création d’un employé et au remplacement du mot de passe. Elle ne s’applique pas à la connexion : un mot de passe déjà accepté autrefois reste utilisable, même s’il serait refusé aujourd’hui pour un nouveau choix (RM-004 et RM-064).

Le serveur est la référence. Le navigateur refait le même contrôle sur l’inscription et sur la page de nouveau mot de passe, afin d’afficher l’erreur sans attendre. Le formulaire de création d’employé contrôle au moins la longueur en octets ; le serveur recontrôle toujours l’ensemble des règles. Un contournement du navigateur ne suffit donc pas.

### Règles appliquées à un nouveau mot de passe

La fonction commune est `validatePassword`, dans `backend/src/utils/passwordPolicy.js`. Le frontend reprend les mêmes conditions dans `frontend/src/utils/password.js`.

| Règle | Valeur dans le code |
|-------|---------------------|
| Longueur minimale | 12 caractères |
| Longueur maximale | 255 caractères |
| Taille maximale | 72 octets UTF-8 |
| Majuscule | au moins un caractère de A à Z |
| Minuscule | au moins un caractère de a à z |
| Chiffre | au moins un chiffre |
| Autre caractère | au moins un caractère qui n’est ni une lettre A–Z / a–z, ni un chiffre |

UTF-8 est la façon dont les lettres, accents et symboles sont comptés en octets. Un caractère accentué ou un emoji peut occuper plusieurs octets : un mot de passe peut donc avoir moins de 73 caractères et dépasser quand même 72 octets. Il est alors refusé avec un message qui demande de le raccourcir. Les autres refus indiquent que les règles de sécurité ne sont pas respectées.

Les lettres accentuées ne comptent pas comme les majuscules ou minuscules A–Z. Un espace ou un symbole peut compter comme l’autre caractère demandé.

### Hachage et chiffrement

Le chiffrement peut être inversé avec une clé : on retrouve le texte d’origine. Le hachage ne le permet pas. À partir du résultat conservé, on ne recalcule pas directement le mot de passe choisi par la personne. Vite & Gourmand hache les mots de passe. Il ne les chiffre pas, et il ne les conserve pas en clair.

Cette protection n’empêche pas une personne malveillante d’essayer des valeurs, de les hacher et de comparer le résultat à celui qui est enregistré. bcrypt sert à rendre ces essais plus difficiles.

**bcrypt** ajoute un sel : une valeur aléatoire, différente pour chaque mot de passe, et inscrite dans le résultat. Deux comptes qui choisiraient le même mot de passe n’auraient donc pas la même forme enregistrée. Une liste de résultats préparée d’avance pour des mots courants devient beaucoup moins utile. Le facteur de coût est 10 (`BCRYPT_COST`). Il répète le calcul afin que chaque essai prenne du temps. Ce coût est inscrit dans le résultat : à la connexion, `bcrypt.compare` l’utilise pour vérifier la saisie. Ralentir les essais réduit le risque. Cela ne le supprime pas, surtout si le mot de passe choisi est facile à deviner.

bcrypt ne prend en compte que les 72 premiers octets. Sans limite, deux mots de passe différents au-delà de cette taille pourraient être considérés comme identiques, sans que la personne en soit avertie. L’application refuse donc un mot de passe qui dépasse 72 octets avant de le hacher.

À l’inscription, à la création d’un employé et à la réinitialisation, le serveur appelle `bcrypt.hash` avec le coût 10. La connexion ne relit pas les règles de complexité : elle compare seulement la saisie avec la forme déjà protégée.

Cette politique est celle du projet. Elle n’est pas présentée ici comme une certification ou une conformité réglementaire complète.

---

## 7. Réinitialisation du mot de passe

Règles métier : RM-065 à RM-071.

### 7.1 Parcours de la personne

1. Depuis la connexion, elle ouvre « Mot de passe oublié ? » et indique son e-mail.
2. Si l’adresse a la forme d’un e-mail, et si les limiteurs n’ont pas bloqué la demande, le site affiche toujours le même message : si un compte correspond, un e-mail va arriver. Une adresse mal formée reçoit une erreur distincte.
3. Lorsque le compte existe et qu’il est actif, l’e-mail contient un lien temporaire.
4. La page de nouveau mot de passe demande le mot de passe et sa confirmation. La confirmation est vérifiée dans le navigateur.
5. Si le lien est encore valable et que le mot de passe respecte les règles, il est enregistré. L’ancien mot de passe ne fonctionne plus.
6. Un second e-mail confirme le changement. S’il n’arrive pas, le nouveau mot de passe reste quand même enregistré.
7. La personne se reconnecte. Une session ouverte avant le changement n’est plus acceptée.

Le lien a la forme `/reinitialiser-mot-de-passe#token=…`. Ces deux pages ne font pas partie des six maquettes initiales ; elles sont décrites comme une évolution dans le document des maquettes.

### 7.2 Deux adresses de l’API

| | Demande de lien | Choix du nouveau mot de passe |
|--|-----------------|--------------------------------|
| **Adresse** | `POST /auth/mot-de-passe-oublie` | `POST /auth/reinitialisation-mot-de-passe` |
| **Données envoyées** | `email` | `token`, `password` |
| **Succès** | 200, message générique | 200 : le mot de passe a été modifié, la personne peut se connecter |
| **Erreur de saisie** | 400 si l’e-mail est vide, trop long (plus de 254 caractères) ou mal formé | 400 si le lien est inutilisable, si le mot de passe est absent, trop long ou non conforme |
| **Trop de tentatives** | 429 | 429 |
| **Erreur interne** | La réponse générique est déjà partie ; le message d’erreur est journalisé | 500, message générique, sans détail SQL |

Le message générique de la demande est : « Si un compte correspond à cette adresse, vous allez recevoir un e-mail contenant un lien pour choisir un nouveau mot de passe. Pensez à vérifier vos courriers indésirables. »

Pour une demande correctement écrite, et qui n’a pas été bloquée par les limiteurs, la réponse générique part tout de suite. Le contrôle du compte, l’enregistrement du jeton et l’e-mail continuent ensuite. Envoyer la réponse avant cette recherche réduit le risque de distinguer un compte existant, inconnu ou désactivé d’après le temps d’attente. Ce n’est pas une garantie absolue contre l’énumération des comptes. Une adresse mal formée, ou une demande refusée par un limiteur, ne reçoit pas ce message.

### 7.3 Mécanismes implémentés

**Jeton.** Le serveur tire 32 octets aléatoires avec `crypto.randomBytes(32)`, puis les écrit en 64 caractères hexadécimaux. Ce texte est le secret envoyé à la personne. MariaDB ne reçoit que son empreinte SHA-256, une valeur de 64 caractères calculée de façon à ne pas retrouver le jeton d’origine. L’empreinte est unique.

**Durée et usage.** L’expiration est calculée par MariaDB : 30 minutes après `NOW()`. Un lien expiré est refusé. Le simple passage des 30 minutes ne remplit pas forcément la date d’invalidation : l’expiration suffit. Le jeton devient aussi inutilisable lorsqu’il a servi, ou lorsqu’une nouvelle demande a été enregistrée pour le même compte. Les anciennes lignes ne sont pas effacées automatiquement.

**Compte actif.** Aucun jeton n’est créé pour une adresse inconnue ou un compte désactivé. Le statut est revérifié au moment d’enregistrer le jeton, puis au moment de changer le mot de passe. Le message HTTP de la demande reste le même.

**Lien.** L’adresse est construite uniquement à partir de `FRONTEND_URL`, jamais à partir de l’adresse annoncée par le navigateur. Hors de l’environnement local, elle doit commencer par `https://`. Les exceptions locales sont `localhost`, `127.0.0.1` et `[::1]` en `http`. Le jeton est placé après `#`. Cette partie, appelée fragment, n’est pas envoyée au serveur dans la requête ni dans l’en-tête `Referer`. La page le lit une fois, le garde en mémoire, puis le retire de la barre d’adresse et de l’historique avec un remplacement de navigation.

**Journaux.** L’e-mail de réinitialisation est marqué sensible. En mode `log`, l’aperçu est remplacé par `[contenu masqué]`. En cas d’échec, seul le message d’erreur est journalisé, pas le lien ni le jeton. L’adresse du destinataire figure encore dans le journal du mode `log`.

**Limites.**

| Action | Limite | Clé |
|--------|--------|-----|
| Demande de lien | 5 en 15 minutes | adresse IP |
| Demande de lien | 3 par heure | adresse e-mail, y compris inconnue |
| Essai du nouveau mot de passe | 10 en 15 minutes | adresse IP |

Ces compteurs sont conservés dans la mémoire du processus. Un redémarrage les remet à zéro. Plusieurs serveurs ne les partageraient pas.

### 7.4 Demandes simultanées

**En clair.** Deux demandes très rapprochées pour le même compte ne doivent pas laisser deux liens valables, ni appliquer deux mots de passe en même temps. Le serveur traite ces opérations l’une après l’autre.

**Côté technique.** Une transaction groupe des écritures : soit elles sont toutes conservées (`COMMIT`), soit elles sont toutes annulées (`ROLLBACK`). `withTransaction` ouvre cette transaction, appelle le travail, puis valide ou annule.

Le hachage bcrypt est fait avant la transaction de changement de mot de passe. Le calcul est lent à cause du coût 10 ; le garder dehors évite de bloquer la ligne du compte pendant ce calcul. Si la transaction échoue ensuite, le résultat du hachage n’est pas enregistré.

Dans la transaction, l’ordre est toujours le même :

1. verrouiller la ligne du compte avec `SELECT … FOR UPDATE` ;
2. verrouiller ensuite le ou les jetons concernés.

`FOR UPDATE` indique à MariaDB que cette ligne est réservée jusqu’à la fin de la transaction. Une autre demande pour le même compte attend. Pendant le changement de mot de passe, la même transaction enregistre la nouvelle forme protégée, augmente `version_session` de 1, puis invalide les jetons encore ouverts. Ces écritures sont validées ensemble.

Un interblocage SQL se produit lorsque deux opérations s’attendent mutuellement : chacune détient un verrou dont l’autre a besoin, et aucune ne peut avancer. Prendre d’abord le compte, puis les jetons, réduit ce risque entre une nouvelle demande et l’utilisation d’un lien. Cela ne garantit pas l’absence d’interblocage dans toutes les autres opérations de la base.

---

## 8. Révocation des sessions

**En clair.** Se déconnecter sur un navigateur retire le jeton de cet ordinateur. Changer le mot de passe fait plus : les sessions déjà ouvertes avec ce compte, y compris sur un autre appareil, ne sont plus acceptées. Les autres comptes ne changent pas.

**Exemple.** Le compte de Claire a le numéro de version 0. À la connexion, son JWT contient `version_session: 0`. Elle réinitialise son mot de passe : MariaDB passe ce numéro à 1, seulement pour son compte. Son ancien JWT contient encore 0. À la prochaine demande protégée, le serveur compare les deux numéros et refuse l’accès. Elle se connecte avec le nouveau mot de passe et reçoit un JWT qui contient 1.

Le contrôle est dans `loadActiveUserFromToken` :

```javascript
const versionJeton = Number(decoded.version_session ?? 0);
const versionCompte = Number(utilisateur.version_session ?? 0);

if (versionJeton !== versionCompte) {
  return null;
}
```

Un jeton émis avant l’ajout de ce champ ne contient pas `version_session`. Le serveur le lit alors comme 0. Il peut rester accepté lorsque la version du compte est encore 0, à condition que les autres contrôles réussissent : signature valide, durée non dépassée, algorithme HS256, présentation Bearer, compte existant et actif, identifiant de compte exploitable. Dès qu’une réinitialisation fait passer la version de ce compte au-dessus de 0, ce jeton est refusé.

La déconnexion locale, dans `AuthContext`, supprime `token` et `utilisateur` du `localStorage`. Elle n’augmente pas `version_session`. La désactivation d’un employé passe par la colonne `actif`, relue à chaque demande. L’incrément du numéro a lieu dans `updatePassword`, au moment où le mot de passe est remplacé.

La structure du compte et du jeton est aussi visible sur [le diagramme de classes](../diagrammes/diagramme-classes.svg).

---

## 9. Bases de données

**En clair.** Une base de données conserve les informations lorsque la page est fermée. MariaDB range celles qui se relient entre elles, comme un client et ses commandes. MongoDB range les totaux affichés dans les graphiques de l’administrateur.

### 9.1 MariaDB — données métier

MariaDB conserve les informations qui doivent rester cohérentes entre elles : un compte a un rôle, une commande relie un client et un menu, un menu regroupe des plats.

| Table | Contenu |
|-------|---------|
| `role` | Client, Employé, Administrateur |
| `utilisateur` | Compte, e-mail unique, mot de passe protégé, profil, `actif`, `version_session` |
| `jeton_reinitialisation` | Empreintes des liens de réinitialisation |
| `menu` / `plat` / `menu_plat` | Catalogue et associations |
| `theme` / `regime` | Critères de filtrage |
| `allergene` / `plat_allergene` | Allergènes des plats |
| `commande` | Montants, adresse, distance, statut, annulation |
| `avis` | Avis et modération |
| `horaire` | Jours et plages d’ouverture |

`utilisateur.version_session` est un entier, obligatoire, égal à 0 à la création du compte. Il augmente de 1 à chaque remplacement du mot de passe.

Table `jeton_reinitialisation` :

| Colonne | Rôle |
|---------|------|
| `jeton_reinitialisation_id` | Identifiant interne |
| `utilisateur_id` | Compte concerné |
| `empreinte_jeton` | Empreinte SHA-256, 64 caractères, unique |
| `date_creation` | Date d’enregistrement, par défaut l’horloge de MariaDB |
| `date_expiration` | Fin de validité, 30 minutes après la création |
| `date_invalidation` | Renseignée quand le jeton est utilisé ou remplacé ; vide tant qu’il n’a pas été invalidé |

La clé étrangère `fk_jeton_reinitialisation_utilisateur` relie le jeton au compte. Une clé étrangère est un lien imposé par la base : le jeton ne peut pas être enregistré pour un compte absent. `ON DELETE CASCADE` supprime les jetons de ce compte si le compte lui-même est supprimé. Un index sur `utilisateur_id` sert de table des matières pour retrouver plus vite les jetons d’un compte. Il ne décide pas, à lui seul, si une empreinte est unique : cette règle est portée par la contrainte d’unicité.

Un jeton est utilisable seulement si son empreinte correspond, si `date_invalidation` est vide et si `date_expiration` est encore dans le futur. Il n’existe pas, dans le code actuel, de tâche qui efface les anciennes lignes.

**Nouvelle base et base déjà utilisée.** Ce n’est pas la même opération.

- Une nouvelle base vide, au premier démarrage du volume Docker, exécute `database/vite_gourmand.sql`. Un volume est l’espace durable des données. Le conteneur est le programme de la base pendant qu’il tourne : à son arrêt, le volume conserve les comptes. Ce script contient déjà `version_session` et `jeton_reinitialisation`.
- Une base créée avant cet ajout ne rejoue pas ce script. On lui applique [`database/migration_reinitialisation_mot_de_passe.sql`](../../database/migration_reinitialisation_mot_de_passe.sql). Le script est rejouable (`IF NOT EXISTS`), n’efface pas les comptes et ne modifie pas les mots de passe. Les comptes existants reçoivent la version 0, ce qui laisse valides les sessions déjà ouvertes.

Le premier démarrage d’un volume vierge enchaîne quatre opérations :

1. `00-mark-init-incomplete.sh` — pose `/var/lib/mysql/.vg-init-incomplete` avant tout SQL ;
2. `01-vite_gourmand.sql` — schéma et catalogue définitif : **8 menus, 19 plats, 26** liens `menu_plat` ;
3. `02-validate-schema.sh` — neuf tables critiques et la colonne `version_session` ;
4. `04-validate-catalogue.sh` — ces effectifs, l’absence de plat orphelin, puis le retrait du marqueur.

`enrich_catalogue_menus.sql` n’est plus monté. Il reste le moyen d’amener une base ancienne, encore à 3 menus, vers ce catalogue, sans recréer le volume. Il est idempotent.

Sur une installation neuve, les identifiants suivent l’ordre d’insertion : menus 1 à 8, plats 1 à 19, allergènes 1 à 6. Les trois premiers menus et les neuf premiers plats sont ceux du jeu d’origine. Cocktail Dinatoire et Brunch Festif ont quatre plats ; les six autres en ont trois. Des recettes sont partagées par `menu_plat`. Les photographies du catalogue public sont choisies dans le navigateur, par `menuImages.js` et `platImages.js`. Le détail est plus bas. Une base plus ancienne, réduite ensuite par les scripts manuels, peut encore porter les identifiants 1 à 6, 8 et 15 : ce ne sont pas ceux d’une installation neuve.

Les scripts Shell de cette séquence peuvent être exécutés ou chargés par sourcing. Leur corps est un sous-shell : `set -euo pipefail` ne modifie pas l’entrypoint MariaDB. Le marqueur est posé avant l’import. Il n’est retiré que si le contrôle du catalogue réussit. La sonde de santé échoue tant qu’il est présent, y compris si MariaDB accepte de nouveau les connexions. Elle ne vérifie pas en permanence le nombre de menus. Un redémarrage après un échec ne rejoue pas l’initialisation, parce que le répertoire de données existe déjà.

Sur un volume déjà existant, ces scripts ne sont pas rejoués. Une base déjà à jour se conserve telle quelle. Pour un catalogue resté à 3 menus : `database/apply-enrich-catalogue.sh`. Pour un état intermédiaire : `preview_catalogue_*.sql` puis `migrate_catalogue_*.sql`, qui ne doivent pas être montés dans `docker-entrypoint-initdb.d`. Une initialisation interrompue se diagnostique dans les journaux, puis se reprend après sauvegarde, sans effacer le volume. Supprimer ce volume n’est envisagé que dans un environnement jetable, une fois confirmé qu’aucune donnée n’est à conserver. `docker compose down -v` supprime aussi les autres volumes : ce n’est pas une mise à jour ordinaire.

Le jeu initial contient trois commandes historiques (`CMD-2026-001` Terminée, `CMD-2026-002` En préparation, `CMD-2026-003` Annulée). `database/preview_commandes_demo.sql` et `database/insert_commandes_demo.sql` sont facultatifs. Sur un catalogue neuf, ils concernent le Cocktail Dinatoire (menu 4), l’Estival Méditerranéen (menu 7) et le Brunch Festif (menu 8). Ils ne font pas partie de l’initialisation Docker et ne doivent pas être lancés automatiquement en production. La prévisualisation est en lecture seule et précède l’insertion. Une sauvegarde est recommandée avant d’écrire dans une base qui contient des données à conserver. `stats:resync` reste une opération séparée, seulement si les statistiques doivent être reconstruites. Ces trois commandes ne sont pas les données constatées sur AWS le 14 décembre 2026. Après insertion sur un jeu neuf, un recalcul local compterait 5 commandes non annulées, 787 € en juillet 2026 et 697,50 € en septembre 2026. Ce ne sont pas des chiffres d’une activité commerciale.

Les images du catalogue sont 8 WebP de menus, 19 WebP de plats et 1 placeholder SVG, sous `frontend/public/images/`. Le choix est fait dans le navigateur.

Pour un menu, `getMenuImageSrc` ne lit pas l’identifiant, le thème ni le régime. Le titre est normalisé : `œ` devient `oe`, les accents sont retirés, puis le texte est mis en minuscules. S’il figure dans `MENU_IMAGES_BY_TITLE`, le WebP correspondant est utilisé. Sinon, le secours est `/images/plats/plat-placeholder.svg`. Les noms `menu-08-estival-mediterraneen.webp` et `menu-15-brunch-festif.webp` conservent d’anciens numéros de fichier. Sur une installation neuve, ces menus ont les identifiants SQL 7 et 8.

Pour un plat, `getPlatImageSrc` consulte d’abord `plat.photo`, et seulement si cette valeur est une chaîne. Après retrait des espaces, une chaîne vide est ignorée. Une adresse `http://` ou `https://`, un chemin qui commence par `/`, ou une image `data:` est utilisée telle quelle. Une autre chaîne non vide est lue comme un JPEG en base64. Une valeur absente, ou qui n’est pas du texte, est ignorée. Le jeu initial laisse cette colonne vide, et l’interface employé ne la remplit pas. Le catalogue passe alors au titre normalisé, dans `PLAT_IMAGES_BY_TITLE`, parmi les 19 plats. Si le titre ne correspond pas, les identifiants 1 à 9 retrouvent encore les neuf photographies d’origine, par `PLAT_IMAGES_BY_ID`. Tout le reste reçoit le même placeholder. Une photographie d’un autre plat n’est pas réutilisée à sa place.

Les scripts `alter_commande_*.sql` et `update_plats_menu_vegan.sql` sont historiques : leur résultat est déjà dans le schéma actuel.

### 9.2 MongoDB — statistiques

MongoDB conserve des totaux déjà calculés, afin que les graphiques n’aient pas à reparcourir toutes les commandes.

Collection `statistiques`, modèle Mongoose `Statistique` :

| Champ | Description |
|-------|-------------|
| `menu_id` | Identifiant du menu dans MariaDB |
| `nom_menu` | Libellé |
| `nombre_commandes` | Volume de la période, hors statut **Annulée** |
| `chiffre_affaires` | Somme du prix du menu et de la livraison pour les commandes comptées comme réglées |
| `periode` | Mois, sous la forme `YYYY-MM` |

Le chiffre d’affaires n’est compté que pour les statuts **Livrée**, **En attente du retour de matériel** et **Terminée** (`Commande.STATUTS_CHIFFRE_AFFAIRES`). Il n’existe pas de paiement bancaire : ces montants ne prouvent pas un encaissement.

| Événement | Effet |
|-----------|--------|
| Création | +1 commande, chiffre d’affaires inchangé |
| Changement de statut | Ajustement à l’entrée ou à la sortie d’un statut compté |
| Modification du montant | Ajustement seulement si la commande est déjà comptée |
| Annulation | −1 commande, et retrait du montant seulement s’il avait été compté |

La mise à jour a lieu après la validation MariaDB. Si MongoDB échoue, la commande n’est pas annulée : l’erreur est journalisée. `npm run stats:resync` dans `backend/` reconstruit les totaux depuis MariaDB.

`GET /statistiques/chiffre-affaires/filtre` est réservé à l’administrateur. Sans paramètre, il regroupe tout le chiffre d’affaires par menu. Les seuls noms acceptés sont `menu_id`, `periode_debut` et `periode_fin`. Le parseur de requêtes reste celui d’Express, `simple` : une clé qui contient des crochets est un nom littéral, et un paramètre répété devient un tableau. Ces deux formes, comme un nom inattendu, un tableau ou un objet, répondent HTTP 400. Aucune agrégation n’est lancée. `menu_id`, lorsqu’il est présent, doit être un entier strictement positif, sans perte de précision, compris entre 1 et 2147483647, borne du INT signé de MariaDB. La conversion n’est faite qu’après ce contrôle. Une période porte sur `periode`, donc sur le mois de `date_commande`, au format strict `AAAA-MM`, sans espace avant ou après. Les deux bornes sont obligatoires ensemble et inclusives. Un mois égal à l’autre est accepté. Un format incorrect, un mois hors de 01 à 12, une seule borne ou un début postérieur à la fin répondent aussi HTTP 400, avec un message en français. Une recherche valide sans document répond HTTP 200 et `[]`. Un total à 0 € est renvoyé tel quel. Le total annuel et les séries des graphiques ne passent pas par ce filtre.

La connexion utilise `MONGO_URI`, avec un utilisateur applicatif.

---

## 10. Gestion des commandes

**En clair.** Le client choisit un menu, une date et une adresse. Le serveur calcule le prix et les frais. Le client ne peut pas imposer ces montants. Tant que la commande est « En attente », il peut la modifier ou l’annuler. Ensuite, l’équipe du traiteur fait avancer le statut.

### Création

1. Client authentifié (`role_id` 1).
2. Contrôle du menu, des dates, de l’adresse, de l’effectif et du stock.
3. Recalcul des montants sur le serveur. La page n’a affiché qu’une estimation.
4. Transaction MariaDB : insertion de la commande et mise à jour du stock.
5. Après validation de la transaction : mise à jour des statistiques MongoDB, puis e-mail de confirmation. Les deux sont tentés sans annuler la commande s’ils échouent.

La page de commande applique la même remise pour l’affichage. Le domaine `Commande` refait le calcul au moment de l’enregistrement :

- le prix du menu, avec une remise de 10 % si le nombre de personnes atteint le minimum du menu plus 5 ;
- le total : prix du menu plus livraison ;
- le droit de modification ou d’annulation par le client, seulement au statut « En attente ».

### Statuts

En attente, Acceptée, En préparation, En cours de livraison, Livrée, En attente du retour de matériel, Terminée, Annulée.

L’employé et l’administrateur changent le statut. Une annulation indique un motif et un mode de contact. Elle restaure le stock dans une transaction, ajuste MongoDB et déclenche l’e-mail d’annulation.

`DELETE /commandes/:id`, réservé à l’employé et à l’administrateur, n’est possible que si la commande est déjà **Annulée**. L’annulation a déjà traité le stock et les statistiques. Supprimer une commande encore active renvoie une erreur métier.

La création de commande est limitée à 30 demandes en 15 minutes.

---

## 11. Livraison et OpenRouteService

**En clair.** Le géocodage transforme une adresse écrite, par exemple une rue et une ville, en coordonnées géographiques. Le serveur demande ensuite la distance par la route entre le traiteur et cette adresse, puis calcule les frais. Si le service externe ne répond pas correctement, la livraison n’est pas proposée à 0 € par défaut.

`routing.service.js` obtient la distance routière. L’objet métier `Commande`, dans `backend/src/domain/Commande.js`, applique le barème par `calculerPrixLivraison`. Le service l’appelle après avoir mesuré la distance. L’estimation accessible au client connecté est `POST /livraison/estimation`. La page de commande affiche ce résultat et l’ajoute à son estimation du prix du menu. Elle n’applique pas elle-même le barème `5 + 0,59 × distance`.

| Réglage | Valeur lue dans le code et dans `.env.example` |
|---------|-------------------------------------------------|
| Adresse de base | `ORS_BASE_URL`, par défaut `https://api.heigit.org` |
| Géocodage | `GET /pelias/v1/search` |
| Itinéraire | `POST /openrouteservice/v2/directions/driving-car/json` |
| Clé | `ORS_API_KEY`, envoyée dans l’en-tête `Authorization`, jamais au navigateur |
| Délai maximal | `ORS_TIMEOUT_MS`, 8 000 millisecondes dans l’exemple |
| Point de départ hors Bordeaux | Coordonnées `CATERER_LATITUDE` et `CATERER_LONGITUDE`. `CATERER_ADDRESS` est une étiquette, elle n’est pas géocodée |

Le géocodage cherche en France et ne garde qu’un résultat. Il exige une précision de type adresse, rue, lieu ou numéro. Une adresse vide, introuvable ou trop vague produit une erreur 400. Une clé absente, des coordonnées du siège inutilisables, un refus du service, une panne ou un dépassement du délai produisent une erreur 503, avec un message qui invite à réessayer.

| Situation | Tarif |
|-----------|--------|
| Lieu reconnu à Bordeaux | Après normalisation, la localité, la municipalité ou le comté vaut « bordeaux », et le pays est la France ou le code pays est vide. Distance et prix à 0, sans appel d’itinéraire |
| Hors de ce cas | Itinéraire depuis les coordonnées du siège, puis `5 + 0,59 × distance_km`. Distance routière arrondie au centième de kilomètre, prix arrondi au centime |

À la création ou à la modification d’une commande, un changement d’adresse fait recalculer la distance et les frais. Les montants envoyés par le navigateur sont ignorés.

L’estimation est aussi limitée dans la mémoire du serveur : 10 demandes par minute pour un même compte connecté. Ce compteur n’est pas partagé entre plusieurs processus et disparaît au redémarrage.

---

## 12. Messagerie

**En clair.** Le site prépare plusieurs e-mails automatiques. En développement, ils sont le plus souvent écrits dans le journal, afin de travailler sans envoyer de vrai message. L’envoi réel passe par Resend lorsque cette configuration est choisie.

Le service est `email.service.js`. Les textes sont préparés dans `email.templates.js`.

| `EMAIL_PROVIDER` | Comportement |
|------------------|--------------|
| `log`, valeur par défaut | Aucun appel réseau. L’aperçu est journalisé, sauf pour l’e-mail de réinitialisation, dont l’aperçu est masqué. |
| `resend` | Envoi par l’API Resend. `RESEND_API_KEY` et `EMAIL_FROM` sont alors obligatoires. |

| E-mail implémenté | Déclencheur |
|-------------------|-------------|
| Notification de contact | Formulaire `/contact`, vers `CONTACT_TO` |
| Accusé de réception | Même formulaire, vers la personne, en second envoi |
| Bienvenue | Après la création d’un compte client |
| Confirmation de commande | Après la validation de la création |
| Annulation de commande | Après une annulation |
| Lien de réinitialisation | Après une demande acceptée pour un compte actif |
| Confirmation de changement de mot de passe | Après l’enregistrement du nouveau mot de passe |

L’accusé de réception, la bienvenue, les e-mails de commande et les deux e-mails de mot de passe n’annulent pas l’action déjà enregistrée s’ils échouent. Aucun e-mail n’est envoyé pour les autres changements de statut, ni à la création d’un compte employé.

### Ce qui reste une configuration externe

Le code sait appeler Resend. Il ne configure pas le service à la place de l’exploitant.

- L’exemple de `.env.example` utilise l’adresse de test `onboarding@resend.dev`. Resend limite cette adresse : elle ne peut envoyer un message qu’à l’adresse du compte Resend qui possède la clé. Elle ne suffit pas pour écrire aux clients.
- Un envoi de production demande un domaine d’expédition configuré chez Resend, une clé qui n’est pas déposée dans le dépôt, et un `EMAIL_FROM` de ce domaine.
- Le suivi des clics doit être désactivé pour les liens de réinitialisation. Resend peut remplacer un lien par une adresse intermédiaire afin de compter les clics. Cette adresse peut perdre la partie située après `#`, donc le jeton. L’appel actuel envoie l’expéditeur, le destinataire, le sujet et le contenu. Il ne désactive pas lui-même ce suivi : c’est un réglage du compte Resend, encore à faire avant un usage public.
- `CONTACT_TO` doit désigner la boîte réellement lue par le traiteur.

Ces réglages ne sont pas revendiqués comme déjà validés sur un domaine public.

---

## 13. Sécurité

**En clair.** Plusieurs contrôles se complètent : reconnaître la personne, vérifier son droit, refuser les saisies impossibles, ralentir les répétitions et ne pas exposer les secrets. Aucun de ces contrôles, isolé ou réuni, ne constitue une sécurité absolue.

| Mesure | Mise en œuvre |
|--------|----------------|
| **Requêtes paramétrées** | Les valeurs saisies sont passées à part de la phrase SQL (`mysql2`), et non collées dedans. |
| **Validation** | Mots de passe, e-mail de réinitialisation, adresses de livraison, règles de commande. Les montants enregistrés sont recalculés par le serveur. |
| **Authentification** | JWT HS256, secret serveur, durée configurée. |
| **Autorisation** | Rôle relu en base, puis `roleMiddleware` sur l’action. |
| **Mots de passe** | bcrypt, coût 10, empreinte SHA-256 pour les jetons de réinitialisation. Le jeton lui-même n’est pas stocké. |
| **Sessions** | `version_session` après un changement de mot de passe ; `actif` relu à chaque demande. |
| **Limites de débit** | Connexion 5 / 15 min ; contact 10 / h ; inscription 10 / h ; création de commande 30 / 15 min ; réinitialisation selon la section 7 ; estimation 10 / min et par compte. |
| **Secrets** | Variables d’environnement. Compose échoue si une variable obligatoire manque. Pas de secret de production dans le dépôt. |
| **Erreurs** | `safeErrorMessage` remplace un message SQL ou technique par un message général. Les journaux de réinitialisation ne reçoivent pas le jeton. |
| **CORS** | Une origine autorisée, `CORS_ORIGIN`. Elle est obligatoire lorsque `NODE_ENV` vaut `production`. |
| **Proxy** | `TRUST_PROXY` est désactivé par défaut. La valeur `1` convient à un seul reverse proxy. |
| **Transactions** | Stock et commande ensemble ; mot de passe et invalidation des jetons ensemble. |
| **Données** | Contraintes MariaDB, empreinte de jeton unique, suppression des jetons si le compte est supprimé. |
| **Conteneurs** | Processus backend non root ; MariaDB et MongoDB authentifiés et non publiés sur l’hôte. |

CORS (Cross-Origin Resource Sharing) est la règle qui autorise le navigateur du site à appeler l’API lorsque les deux n’ont pas exactement la même adresse.

Un reverse proxy est un intermédiaire placé devant une application : il reçoit les visites, puis les lui transmet. Dans les conteneurs, nginx n’a pas ce rôle : il distribue les fichiers du site. En local, le navigateur appelle l’API directement, et `TRUST_PROXY` reste à `0`. En production, Caddy tient ce rôle. `TRUST_PROXY=1` convient à ce seul intermédiaire. Express peut alors lire l’adresse annoncée par Caddy, notamment pour les limites de débit.

Le JWT est conservé dans `localStorage`. C’est un fonctionnement courant pour ce type de site. Un script malveillant exécuté dans la page pourrait le lire : la protection repose aussi sur l’absence de faille de ce type.

### Notes des avis sur l’accueil

Dans `frontend/src/pages/Home.jsx`, la note d’un avis est affichée par des étoiles dans un paragraphe. Ce paragraphe porte un attribut `aria-label`, de la forme « Note : 4 sur 5 ». L’intention est de transmettre la note en toutes lettres aux outils d’assistance, au-delà des caractères d’étoiles.

La recommandation [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) interdit ce nommage pour le rôle `paragraph` : les auteurs ne doivent pas utiliser `aria-label` ni `aria-labelledby` sur ce rôle. En HTML, l’élément `p` possède ce rôle implicite. [ARIA in HTML](https://www.w3.org/TR/html-aria/) classe ce cas comme un nommage interdit et donne l’exemple `<p aria-label="...">` à ne pas suivre.

La spécification interdit ce nommage. Elle ne garantit donc pas la restitution de « Note : N sur 5 ». Cette restitution n’a pas été vérifiée avec un lecteur d’écran. Une amélioration consisterait à placer la note sur un élément dont le rôle autorise un nom accessible, ou à écrire cette note dans le contenu. Cette correction n’est pas en place.

Autres limites connues :

- les limiteurs de `express-rate-limit` et le compteur d’estimations sont en mémoire ;
- les jetons expirés ou déjà utilisés ne sont pas purgés automatiquement ;
- l’ordre des verrous réduit le risque d’interblocage pour la réinitialisation, sans le rendre impossible dans tous les cas ;
- la déconnexion d’un seul navigateur ne révoque pas les autres sessions ;
- le site public du 14 décembre 2026 est servi en HTTPS par Caddy, sur `https://viteetgourmand.ooguy.com` ;
- les sauvegardes automatiques, la supervision et un pipeline de déploiement ne sont pas en place. La sauvegarde MariaDB réalisée avant la migration du catalogue n’a pas été restaurée pour essai. Le détail est dans le [déploiement en production](./deploiement-production.md).

---

## 14. Conteneurisation Docker

**En clair.** Docker permet de démarrer le site, l’API et les deux bases avec la même organisation sur une autre machine. L’image est le paquet figé, par exemple les fichiers du site accompagnés de nginx. Le conteneur est ce paquet pendant qu’il tourne. Le volume est l’espace qui conserve les données des bases après l’arrêt. Le build du frontend prépare les fichiers du site avant de les placer dans son image.

| Image | Principe |
|-------|----------|
| `frontend/Dockerfile` | Construction (`npm ci`, `npm run build` avec `VITE_API_URL`), puis nginx qui sert `dist/`. |
| `backend/Dockerfile` | `node:24-bookworm-slim`, dépendances de production, utilisateur `node`, commande `node src/app.js`. |

Quatre services : `frontend`, `backend`, `mysql` (`mariadb:10.11`), `mongo` (`mongo:7`). Le code n’est pas monté dans les conteneurs du site et de l’API : une modification demande de reconstruire l’image concernée.

| Élément | Détail |
|---------|--------|
| **Réseau** | Bridge `vite-gourmand` |
| **Volumes** | `mysql_data`, `mongo_data` |
| **Init MariaDB** | Marqueur, schéma et catalogue définitif, contrôle du schéma, contrôle du catalogue, sur un volume vierge. L’enrichissement n’est plus monté |
| **Init MongoDB** | Utilisateur applicatif autorisé à lire et écrire |
| **Ports hôte** | Frontend **5173**, backend **3000**. Les bases ne sont pas publiées. |
| **Dépendances** | Le backend attend des bases saines. Le frontend attend que le conteneur du backend ait démarré, sans attendre sa sonde de santé. |
| **Redémarrage** | `unless-stopped` |

Un fichier Compose local qui publierait les ports des bases pour un outil de bureau est ignoré par Git. Il ne fait pas partie de l’installation du dépôt.

`VITE_API_URL` est fixé au moment de la construction du frontend : le changer demande une nouvelle image. `FRONTEND_URL` sert aux liens des e-mails et doit désigner l’adresse réellement ouverte par les personnes. En production, un fichier `docker-compose.override.yml` non versionné limite l’écoute de 5173 et de 3000 à `127.0.0.1`. Les bases restent non publiées.

---

## 15. Préproduction

**En clair.** La préproduction sert à vérifier Vite & Gourmand dans des conditions proches d’une mise en ligne, avant de l’ouvrir au public. Ici, elle reste locale. Une sonde de santé interroge régulièrement un service pour savoir s’il répond. Pour le backend, `/health` indique que le processus est vivant. Elle ne vérifie pas qu’une commande peut être créée.

L’environnement Docker actuel construit les images comme pour une mise en service locale : pas de montage du code source, pas du serveur de développement Vite dans l’image du site.

| Aspect | Réalisation |
|--------|-------------|
| Frontend | Build de production et nginx |
| Backend | `NODE_ENV=production`, dépendances de production |
| Utilisateur | Processus `node`, et non root |
| Santé | MariaDB, MongoDB authentifié, backend sur `/health` |
| `/health` | `{"status":"ok"}`, sans lecture métier |
| Arrêt | SIGTERM et SIGINT ferment HTTP, le pool MariaDB, puis MongoDB |
| Secrets | Variables critiques obligatoires, renseignées dans le fichier `.env` à la racine du projet pour la configuration locale prévue |
| Réseau | Services isolés sur `vite-gourmand` |

Cette section décrit la préproduction locale. Le site public du 14 décembre 2026 est une autre installation : HTTPS, nom de domaine et envoi Resend y sont en service. Il reste, y compris en production, une chaîne de déploiement, des sauvegardes automatiques et une supervision. Les adresses `localhost` restent celles de l’environnement local. Hors de cet environnement, la construction d’un lien de réinitialisation exige déjà `https` dans `FRONTEND_URL`. La procédure publique est dans le [déploiement en production](./deploiement-production.md).

---

## 16. Tests et validation de l’application

**En clair.** Un test automatique rejoue un comportement précis et signale s’il a changé. Un essai manuel consiste à utiliser le site comme le ferait une personne.

| Type | Ce qu’il vérifie | Résultat |
|------|------------------|----------|
| **Test unitaire** | Une règle isolée, avec des remplaçants à la place de la base ou des services externes. Commande : `npm test` dans `backend/`. | **462** réussis, **0** échec, le 14 décembre 2026. Le 13 décembre 2026 : **431** réussis. |
| **Test frontend** | Règles isolées du frontend, dont les images du catalogue et les filtres du chiffre d’affaires. Commande : `npm test` dans `frontend/`. | **26** réussis, **0** échec, le 14 décembre 2026. Le 13 décembre 2026 : **9** réussis, limités alors aux images. |
| **Test d’intégration** | La réinitialisation sur une MariaDB 10.11 dédiée, séparée de la base de l’application. Commande : `npm run test:integration`. | **21** réussis lors d’une campagne antérieure. Non relancés le 14 décembre 2026 : ils suppriment et reconstruisent une base dédiée. |
| **Test de concurrence** | Plusieurs demandes en même temps pour le même compte. Ces scénarios font partie des 21 tests d’intégration. | Inclus dans les 21 de la campagne antérieure, pas dans les 488 tests unitaires du 14 décembre. |
| **Construction et ESLint** | `npm run build` dans `frontend/`, puis ESLint sur les fichiers frontend concernés par la dernière correction. | Réussis le 14 décembre 2026. |
| **Essai manuel local** | Parcours réalisé dans le navigateur, sur localhost, par le développeur. | Parcours de réinitialisation listés ci-dessous. Non rejoués le 13 décembre 2026. |
| **Essai manuel public** | Parcours réalisé le 14 décembre 2026 sur le site HTTPS. | Liste dans le [déploiement en production](./deploiement-production.md). La création complète d’une nouvelle commande n’y est pas revendiquée. |

Les tests d’intégration ne doivent pas être lancés contre la base qui contient les données de l’application.

Les fichiers unitaires couvrent notamment les prix et les statuts, les commandes, l’itinéraire, les statistiques, la validation des filtres de chiffre d’affaires, les avis, la connexion, les e-mails, les menus, les comptes, le compte actif, les messages d’erreur, les injections SQL, la réinitialisation et les limites de débit. Ces campagnes automatisées ont été exécutées sur le poste de développement. Elles ne sont pas les validations fonctionnelles faites ensuite dans le navigateur sur le site public.

### Essais manuels déjà réalisés sur localhost

Le développeur a validé :

- la connexion avant et après la migration ;
- une demande avec une adresse inconnue, sans e-mail envoyé et sans jeton enregistré ;
- la réception du lien par Resend ;
- la durée de validité constatée dans MariaDB ;
- le changement du mot de passe et la réception de l’e-mail de confirmation ;
- le refus de l’ancien mot de passe et la connexion avec le nouveau ;
- le refus de l’ancienne session ;
- l’augmentation de `version_session` pour le seul compte concerné ;
- l’invalidation du jeton utilisé et le refus de le réutiliser.

La sauvegarde MariaDB et l’application de la migration ont également réussi.

D’autres contrôles restent utiles selon le besoin : catalogue, commande, estimation, espaces employé et administrateur, `GET /health`, effectifs du catalogue et `stats:resync` après une modification SQL directe. Ils ne font pas partie des totaux du tableau.

---

## Glossaire

Référence rapide. Les notions indispensables sont expliquées lors de leur première utilisation dans les sections précédentes.

| Terme | En langage courant | Dans Vite & Gourmand |
|-------|--------------------|----------------------|
| Frontend | Partie visible dans le navigateur. | Pages des menus, formulaire de commande, espaces client, employé et administrateur. |
| Backend | Programme qui répond sur le serveur. | L’API Express qui calcule les prix définitifs et vérifie les droits. |
| API | Ensemble des demandes prévues entre deux programmes. | Le navigateur demande le catalogue, une connexion ou une commande. |
| API REST | API organisée autour de ressources, chacune ayant une adresse, et d’actions HTTP. | `GET /menus` lit le catalogue. `POST /auth/login` connecte. |
| HTTP | Protocole qui transporte une demande et sa réponse sur le web. | Le navigateur appelle l’API à l’adresse `VITE_API_URL`. |
| JSON | Texte structuré pour échanger des informations. | Un menu avec son titre et son prix. |
| Route, ou endpoint | Adresse d’une action de l’API. | `POST /auth/mot-de-passe-oublie`. |
| Middleware | Contrôle exécuté avant l’action demandée. | Vérifier le jeton, puis le rôle, avant de créer un employé. |
| Framework | Cadre qui fournit une structure à l’application. | Express structure le serveur. React, utilisé pour les pages, est une bibliothèque : il construit l’interface sans imposer à lui seul l’organisation du projet. |
| Pool de connexions | Liaisons déjà ouvertes et réutilisées. | Le backend reprend une liaison MariaDB au lieu d’en ouvrir une à chaque clic. |
| Transaction | Groupe d’écritures conservées ensemble, ou annulées ensemble. | Créer la commande et diminuer le stock. |
| Clé étrangère | Lien imposé entre deux tables. | Un jeton de réinitialisation doit appartenir à un compte existant. |
| Index | Repère qui accélère une recherche. | Retrouver les jetons d’un compte. |
| Build | Préparation des fichiers prêts à être distribués. | Vite produit le dossier `dist/`. |
| Image Docker | Paquet figé d’un programme et de ce qui lui est nécessaire. | L’image du site contient les fichiers construits et nginx. |
| Conteneur | Image en cours d’exécution. | Le conteneur `backend` fait tourner l’API. |
| Volume Docker | Espace durable, conservé après l’arrêt du conteneur. | `mysql_data` conserve les comptes et les commandes. |
| Opération idempotente | Opération que l’on peut relancer sans dupliquer le résultat. | L’enrichissement du catalogue ne recrée pas les menus déjà présents. |
| Reverse proxy | Intermédiaire qui reçoit les visites et les transmet à l’application. | En local, nginx sert seulement les fichiers du site. En production, Caddy reçoit le HTTPS et transmet le site à nginx et `/api` à Express. |
| Sonde de santé | Question simple pour savoir si un service répond. | `GET /health` répond que le backend est vivant. |
| Préproduction | Environnement proche d’une mise en ligne, sur la machine locale. | Docker Compose. Distinct du site public `https://viteetgourmand.ooguy.com`. |
| JWT | Jeton signé qui évite de renvoyer le mot de passe à chaque demande. | Il contient le compte, le rôle et `version_session`. |
| Hachage | Calcul qui ne permet pas de retrouver directement le texte d’origine. | Le mot de passe est conservé avec bcrypt, pas en clair. |
| CORS | Autorisation donnée au navigateur d’appeler une adresse différente de celle de la page. | Le site servi par nginx peut appeler l’API sur son port. |

---

## Conclusion

Vite & Gourmand sépare les pages, l’API et les données. MariaDB porte les informations métier, y compris les comptes, leur numéro de session et les empreintes de réinitialisation. MongoDB porte les totaux. La page de commande affiche une estimation. Les prix enregistrés, la livraison, le stock, les avis et les rôles sont décidés par le serveur.

La réinitialisation ajoute un lien temporaire, à usage unique, et retire les sessions déjà ouvertes du compte concerné. Les protections décrites réduisent des risques précis. Le site public du 14 décembre 2026 utilise HTTPS et un domaine d’envoi vérifié. Les sauvegardes automatiques et la supervision ne sont pas celles d’un service exploité en continu. Le détail est dans le [déploiement en production](./deploiement-production.md).
