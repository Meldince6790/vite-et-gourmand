# Diagrammes de séquence

## Objectif

Les diagrammes de séquence décrivent les interactions temporelles entre les acteurs, l'interface React, l'API Express, les services externes et les bases de données pour les principaux parcours métier de **Vite & Gourmand**.

Ils s'appuient sur l'implémentation actuelle du dépôt (pages, services frontend, routes, middlewares, contrôleurs, services et modèles) et non sur une cible idéalisée.

Certaines interactions techniques sont regroupées afin de privilégier la lisibilité des diagrammes sans modifier la chronologie ni les comportements métier représentés.

Les sources PlantUML sont accompagnées de leurs rendus SVG pour intégration dans les livrables.

## Comment lire ces dessins

Le temps se lit de haut en bas. Ce qui est dessiné plus bas arrive après.

- Un **participant** est une boîte en haut du dessin : une personne, une page, le serveur, ou une base de données. Sur la connexion, on voit par exemple la page de connexion, le serveur et la base des comptes.
- La **ligne de vie** est le trait vertical sous chaque boîte. Elle représente ce participant pendant le déroulement.
- Une **flèche** est un message. La flèche pleine porte une demande, par exemple « Soumet le formulaire ». La flèche en pointillés porte la réponse, par exemple « Identifiants incorrects » ou « commande créée ».
- Un bloc **alt** présente des chemins exclusifs : un seul se produit. À la connexion, le compte est soit inconnu, soit inactif, soit accepté.
- Un bloc **opt** présente une étape qui n'a lieu que si la condition est vraie. L'e-mail de confirmation part seulement si le client a une adresse e-mail. L'enregistrement définitif de la commande (`COMMIT`) n'a lieu que si les écritures ont réussi.
- Un bloc **break** arrête le parcours. Si la personne n'a pas le droit de commander, le dessin s'arrête sur le message d'erreur.
- Un bloc **group** rassemble des étapes liées. La création de la commande et la baisse du stock sont ainsi regroupées dans une même transaction : elles sont conservées ensemble, ou pas du tout.

---

## 1. Connexion utilisateur

### En clair

La personne indique son adresse e-mail et son mot de passe.

L'application cherche le compte qui correspond à cette adresse. Elle compare le mot de passe saisi à la version protégée conservée pour ce compte. Le mot de passe n'est pas conservé en clair : seule cette version protégée est enregistrée. Le procédé de protection est décrit dans la documentation technique.

Le compte doit être actif. Un compte désactivé ne doit pas pouvoir entrer dans l'application. Dans ce cas, comme lorsque l'adresse ou le mot de passe ne correspond pas, le message affiché est « Identifiants incorrects ».

Si le mot de passe correspond et que le compte est actif, l'application remet un jeton de connexion. Ce jeton permet ensuite de reconnaître la personne sans redemander le mot de passe à chaque action. Le navigateur le conserve, puis ouvre la page qui correspond au rôle : accueil pour un client, espace employé, ou espace administrateur.

Ce jeton emporte aussi le numéro de version de session du compte, `version_session`. Ce numéro permet, plus tard, de reconnaître une connexion établie avant un changement de mot de passe.

### Ce que le dessin ne montre pas

Le refus des anciennes connexions n'a pas lieu pendant cette connexion. Il a lieu lors des requêtes suivantes, lorsque la personne accède à une fonctionnalité protégée. L'application compare alors le numéro emporté par le jeton avec le numéro actuel du compte. Après une réinitialisation du mot de passe, le numéro du compte a augmenté. L'ancien jeton ne correspond plus, et l'accès est refusé. Il faut se reconnecter.

Le même contrôle ultérieur vérifie aussi que le compte est toujours actif.

### Repères techniques du dessin

- Formulaire envoyé à `POST /auth/login`. Cette route limite aussi le nombre de tentatives. Cette limite n'est pas dessinée.
- Recherche du compte dans MariaDB à partir de l'adresse e-mail.
- Comparaison du mot de passe avec la version protégée, par bcrypt.
- Si le mot de passe est bon et le compte actif : création d'un jeton JWT contenant `utilisateur_id`, `role_id`, `email` et `version_session`.
- Conservation du jeton dans le navigateur, puis redirection selon le rôle.
- Erreur d'identifiants, ou erreur technique interne, si la connexion n'aboutit pas.

- Source PlantUML : [sequence-login.puml](../diagrammes/sequence-login.puml)
- Rendu SVG : [sequence-login.svg](../diagrammes/sequence-login.svg)

---

## 2. Création d'une commande

### En clair

Le client valide le formulaire. L'application vérifie d'abord qu'il est bien connecté, que son compte est actif et qu'il s'agit d'un client.

Elle contrôle ensuite les informations de la commande et le menu choisi. Elle calcule les frais de livraison à partir de l'adresse : gratuité à Bordeaux, et 5 € plus 0,59 € par kilomètre de route ailleurs. Si l'adresse est introuvable ou si le calcul est impossible, la commande n'est pas créée.

Elle vérifie qu'il reste assez de prestations disponibles, puis enregistre la commande et diminue cette quantité ensemble. Si l'une des deux écritures échoue, aucune des deux n'est conservée. C'est le rôle de la transaction.

Une fois l'enregistrement réussi, le nombre de commandes des statistiques augmente. Le chiffre d'affaires n'est pas encore compté. Un e-mail de confirmation est envoyé au client. Si les statistiques ou l'e-mail échouent, la commande déjà enregistrée n'est pas annulée.

### Repères techniques du dessin

Ce diagramme décrit la création d'une commande par un client connecté :

- Appel de l'endpoint `POST /commandes` (rate-limité).
- Vérification du JWT, du compte actif et du rôle client.
- Recherche du menu et validation des données métier.
- Géocodage de l'adresse et calcul des frais de livraison via RoutingService et OpenRouteService (HeiGIT).
- Vérification du stock disponible.
- Initialisation de la commande et calcul des prix.
- Enregistrement de la commande et diminution du stock au sein d'une même transaction MariaDB.
- Mise à jour des statistiques MongoDB après validation de la transaction.
- Récupération des coordonnées du client et envoi du mail de confirmation via EmailService.
- Retour de la confirmation de création au client.

En cas d'erreur transactionnelle, un rollback est tenté afin de préserver la cohérence des données MariaDB.

Les erreurs liées aux statistiques MongoDB ou à l'envoi du mail sont journalisées sans annuler la commande déjà enregistrée.

- Source PlantUML : [sequence-creation-commande.puml](../diagrammes/sequence-creation-commande.puml)
- Rendu SVG : [sequence-creation-commande.svg](../diagrammes/sequence-creation-commande.svg)

---

## 3. Mise à jour du statut d'une commande

### En clair

Un employé ou un administrateur choisit un nouveau statut. L'application vérifie qu'il est connecté, que son compte est actif et qu'il a le droit de traiter les commandes.

Elle retrouve la commande et contrôle que le statut demandé est autorisé. Une commande déjà annulée ne peut pas être annulée une seconde fois.

Pour un statut autre que « Annulée », le statut est mis à jour. Les statistiques de chiffre d'affaires sont ajustées seulement lorsque la commande entre ou sort des statuts Livrée, En attente du retour de matériel et Terminée.

Pour une annulation, le statut passe à « Annulée » et les quantités disponibles du menu sont rendues, ensemble. Si cette double écriture échoue, rien n'est conservé. Si elle réussit, les statistiques retirent la commande et, si besoin, le chiffre d'affaires déjà compté. Un e-mail d'annulation est envoyé au client. Un échec des statistiques ou de l'e-mail ne défait pas l'annulation déjà enregistrée.

La liste des commandes est ensuite rafraîchie.

### Repères techniques du dessin

Ce diagramme illustre la mise à jour du statut d'une commande par un employé ou un administrateur :

- Sélection d'un nouveau statut.
- Appel de l'endpoint `PATCH /commandes/{id}/statut`.
- Vérification du JWT, du compte actif et du rôle autorisé.
- Recherche de la commande et validation du statut demandé.
- Mise à jour du statut dans MariaDB.
- Synchronisation des statistiques MongoDB selon la transition effectuée.
- Confirmation de la mise à jour et rafraîchissement de la liste des commandes.

Dans le cas particulier d'une annulation :

- Vérification que la commande n'est pas déjà annulée.
- Mise à jour du statut et restitution du stock au sein d'une même transaction MariaDB.
- Tentative de rollback en cas d'erreur transactionnelle.
- Ajustement des statistiques MongoDB après validation de la transaction.
- Récupération des coordonnées du client et envoi du mail d'annulation.

Les erreurs liées aux statistiques MongoDB ou à l'envoi du mail sont journalisées sans annuler les modifications validées dans MariaDB.

Ce diagramme représente la méthode `updateStatut()`. Les parcours spécifiques d'annulation par un client ou d'annulation avec renseignement du motif et du mode de contact ne sont pas détaillés.

- Source PlantUML : [sequence-maj-statut-commande.puml](../diagrammes/sequence-maj-statut-commande.puml)
- Rendu SVG : [sequence-maj-statut-commande.svg](../diagrammes/sequence-maj-statut-commande.svg)

---

## Points d'attention relevés lors de l'analyse

Les points suivants précisent les comportements du code utiles à la lecture des diagrammes.

### Sécurité

- Les requêtes authentifiées vérifient le JWT, le statut actif du compte et le numéro `version_session`. Cette comparaison avec le compte n'est pas dessinée dans la séquence de connexion : elle a lieu aux accès suivants.
- Les accès aux fonctionnalités sont contrôlés selon le rôle de l'utilisateur.
- L'`utilisateur_id` éventuellement fourni par le frontend est remplacé côté serveur par `req.user.utilisateur_id`, issu du JWT.

### Calcul des frais de livraison

- La page `Commander.jsx` estime les frais via `POST /livraison/estimation`.
- Le backend recalcule définitivement la distance et le tarif lors de la création de la commande.
- Les valeurs `distance_km` et `prix_livraison` transmises par le client sont ignorées.
- La livraison est gratuite dans Bordeaux.
- Hors Bordeaux, les frais sont calculés selon la distance routière : 5 € + 0,59 €/km.
- Le géocodage et le calcul des distances reposent sur les API HeiGIT / OpenRouteService.

### Intégrité des données

- La création d'une commande et la diminution du stock sont réalisées au sein d'une même transaction MariaDB.
- L'annulation d'une commande et la restitution du stock sont également transactionnelles.
- En cas d'échec transactionnel, un rollback est tenté et l'erreur est propagée.

### Statistiques MongoDB

Les statistiques sont synchronisées en best-effort avec le cycle de vie des commandes :

- Création : augmentation du nombre de commandes, sans comptabilisation du chiffre d'affaires.
- Changement de statut : ajustement du chiffre d'affaires à l'entrée ou à la sortie des statuts Livrée, En attente du retour de matériel et Terminée.
- Modification : ajustement du chiffre d'affaires si la commande contribue déjà à celui-ci et que son montant évolue.
- Annulation : diminution du nombre de commandes et retrait du chiffre d'affaires précédemment comptabilisé, le cas échéant.

La commande `stats:resync` permet de reconstruire les agrégats.

### Notifications par e-mail

Le service EmailService dispose de deux modes de fonctionnement :

- `log` : simulation de l'envoi par journalisation.
- `resend` : envoi réel des messages via l'API Resend.

Les notifications de confirmation et d'annulation sont traitées après validation de la transaction MariaDB.

Une erreur d'envoi est journalisée sans remettre en cause l'enregistrement de la commande ou son annulation.

### Gestion des statuts

Il n'existe pas de workflow strict imposant un enchaînement entre les différents statuts autorisés. Une annulation répétée est toutefois refusée.

---

Les sources PlantUML (`.puml`) constituent les sources éditables des diagrammes. Les rendus `.svg` associés doivent être régénérés après chaque modification de ces sources.

Le code de l'application reste la référence pour le comportement effectivement implémenté.
