# Diagrammes de séquence

## Objectif

Les diagrammes de séquence décrivent les interactions temporelles entre les acteurs, l'interface React, l'API Express, les services externes et les bases de données pour les principaux parcours métier de **Vite & Gourmand**.

Ils s'appuient sur l'implémentation actuelle du dépôt (pages, services frontend, routes, middlewares, contrôleurs, services et modèles) et non sur une cible idéalisée.

Certaines interactions techniques sont regroupées afin de privilégier la lisibilité des diagrammes sans modifier la chronologie ni les comportements métier représentés.

Les sources PlantUML sont accompagnées de leurs rendus SVG pour intégration dans les livrables.

---

## 1. Connexion utilisateur

Ce diagramme représente le parcours de connexion d'un utilisateur :

- Soumission du formulaire de connexion (endpoint rate-limité).
- Recherche de l'utilisateur dans MariaDB à partir de son adresse e-mail.
- Vérification du mot de passe à l'aide de bcrypt.
- Vérification du statut actif du compte.
- Génération d'un JWT en cas d'authentification réussie.
- Stockage local de la session et redirection selon le rôle.
- Gestion des erreurs d'authentification et des erreurs internes.

Les requêtes authentifiées ultérieures recontrôlent le statut actif du compte via les middlewares.

- Source PlantUML : [sequence-login.puml](../diagrammes/sequence-login.puml)
- Rendu SVG : [sequence-login.svg](../diagrammes/sequence-login.svg)

---

## 2. Création d'une commande

Ce diagramme décrit la création d'une commande par un client authentifié :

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

- Les requêtes authentifiées vérifient le JWT et le statut actif du compte.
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
