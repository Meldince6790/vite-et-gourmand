# 03 - Cas d’utilisation

## 1. 🎯 Objectif du système

Le site Vite & Gourmand est une application web destinée à la gestion de prestations culinaires.

Il permet :
- la consultation d’un catalogue de menus et plats
- la passation de commandes en ligne (utilisateurs authentifiés uniquement)
- la prise de contact via un formulaire structuré
- la gestion interne des commandes et du catalogue par le personnel

Le système distingue clairement les utilisateurs publics et les utilisateurs internes.

---

## 2. 👥 Acteurs du système

### 🧑 Visiteur
Personne qui consulte le site sans être connectée. Elle peut parcourir le catalogue et utiliser le formulaire de contact.

### 👤 Client
Personne connectée avec un compte client. Elle peut gérer son profil, passer commande, suivre ses commandes, déposer un avis et retrouver son mot de passe.

### 🧑‍💼 Employé
Personne du personnel chargée du traitement des commandes, du catalogue et de la modération des avis. Elle peut se connecter et réinitialiser son mot de passe.

### 🧑‍🍳 Administrateur
Personne qui peut faire ce que l’employé peut faire, et qui gère en plus les comptes employés ainsi que les statistiques.

---

## 3. 🧑 Visiteur

### 📌 Accès au site
Le visiteur peut accéder aux pages suivantes :
- Accueil  
- Menus  
- Contact  
- Connexion / Inscription  
- Mentions légales  
- CGV  

Il peut également consulter les horaires d’ouverture affichés dans le pied de page, ainsi que les avis déjà acceptés par l’entreprise.

---

### 🍽️ Consultation du catalogue

Le visiteur peut consulter l’ensemble des menus disponibles.

#### Fonctionnalités :
- affichage des menus
- filtrage côté interface selon :
  - le thème ;
  - le régime alimentaire ;
  - le prix maximum ;
  - le nombre de personnes
- combinaison de plusieurs critères (logique ET)
- action « Appliquer » pour lancer le filtrage
- action « Réinitialiser » pour restaurer l’ensemble du catalogue
- affichage d’un message si aucun menu ne correspond
- consultation du détail d’un menu :
  - thème, régime, prix par personne, nombre minimum de personnes ;
  - quantité restante ;
  - conditions ;
  - composition du menu (plats) ;
  - allergènes associés à chaque plat ;
  - information sur la remise de 10 % applicable uniquement lorsque le nombre de personnes atteint le seuil prévu

---

### 📞 Formulaire de contact

Le visiteur peut envoyer un message au prestataire via un formulaire de contact.

#### Fonctionnalités :
- nom
- e-mail
- message
- envoi du formulaire

---

### 👤 Création de compte

Le visiteur peut créer un compte client via la page de connexion.

Informations nécessaires :
- nom ;
- prénom ;
- email ;
- mot de passe ;
- coordonnées de contact.

---

## 4. 👤 Client

### 🍽️ Accès au site
Le client dispose des mêmes accès que le visiteur.

---

### 🛒 Commandes

Le client peut passer commande.

#### Fonctionnalités :
- accès à la page de commande (authentification obligatoire)
- sélection du menu
- définition du nombre de personnes
- contrôle de la disponibilité du menu
- mise à jour du stock lors de la création, de la modification ou de l’annulation
- estimation des frais de livraison avant la validation
- validation de commande
- envoi d’un e-mail de confirmation ou d’annulation selon l’action réalisée
- modification d’une commande uniquement lorsqu’elle est au statut « En attente »
- annulation d’une commande uniquement lorsqu’elle est au statut « En attente »

---

### 👤 Espace utilisateur

#### Fonctionnalités :
- consultation et modification du profil
- consultation de l’historique des commandes
- suivi des statuts de commande
- dépôt d’un avis après une commande au statut « Terminée »
- avis soumis au statut « En attente » avant modération

---

### 🔑 Mot de passe oublié

Le client peut retrouver l’accès à son compte s’il a oublié son mot de passe.

Sur le diagramme, ce cas s’appelle « Réinitialiser son mot de passe ». Il est relié au client et à l’employé. L’administrateur y accède aussi, parce qu’il reprend les possibilités de l’employé. Le parcours est décrit ci-dessous. Il est le même pour ces trois profils.

Le visiteur peut ouvrir la page, comme il peut ouvrir la page de connexion. Cette page est publique. Le visiteur n’a toutefois pas encore de compte : son action propre est « Créer un compte ». Le lien de nouveau mot de passe n’est envoyé que si un compte existe déjà et n’est pas désactivé. Le diagramme ne trace donc pas de lien entre le visiteur et ce cas.

#### Parcours

- Depuis la page de connexion, la personne indique l’adresse e-mail du compte.
- Si le compte existe et n’est pas désactivé, un e-mail apporte un lien pour choisir un nouveau mot de passe. Le message affiché à l’écran est le même dans tous les cas.
- Le lien reste valable 30 minutes et ne sert qu’une fois. Une nouvelle demande rend les liens précédents inutilisables.
- Le nouveau mot de passe doit respecter les règles indiquées à l’écran.
- La personne se reconnecte ensuite. Les connexions déjà ouvertes ne fonctionnent plus.

---

## 5. 🧑‍💼 Employé

### 🧑‍💻 Espace employé
Accès après connexion.

L’employé peut se connecter et réinitialiser son mot de passe. Le parcours est celui décrit pour le client.

---

### 🍽️ Gestion du catalogue
- ajout de menus / plats
- modification
- suppression
- gestion des horaires

---

### 📦 Gestion des commandes
- consultation des commandes
- filtrage par statut et client
- mise à jour des statuts :
  - en attente
  - acceptée
  - en préparation
  - en cours de livraison
  - livrée
  - en attente de retour de matériel
  - terminée
  - annulée

---

### ⚠️ Annulation de commande
- contact obligatoire avec le client (appel ou email)
- saisie du motif
- indication du mode de contact

---

### 📦 Gestion du matériel prêté
- suivi du prêt de matériel
- suivi de la restitution du matériel

---

### ⭐ Modération des avis
- validation des avis
- refus des avis
- publication des avis validés

---

## 6. 🧑‍🍳 Administrateur

### 👨‍💼 Gestion des employés
- création directe de comptes employés par l’administrateur (adresse e-mail et mot de passe)
- activation ou désactivation d’un compte employé
- impossibilité de créer un autre administrateur
- impossibilité de changer le rôle d’un compte existant

---

### 🧑‍💼 Supervision employé
L’administrateur dispose des mêmes possibilités qu’un employé.

Sur le diagramme, une flèche relie l’administrateur à l’employé. Elle signifie que l’administrateur peut faire ce que l’employé peut faire. La connexion et la réinitialisation du mot de passe en font partie. Le dessin ne répète donc pas un second trait entre l’administrateur et ces deux cas.

---

### 📊 Analyse des ventes
- nombre de commandes par menu
- comparaison via graphiques

---

### 💰 Chiffre d’affaires
- calcul du CA par menu
- filtrage par menu et période

---

## 7. 🧩 Synthèse fonctionnelle

- Visiteur : catalogue filtrable, détail des menus, avis publiés, horaires, pages légales, formulaire de contact et création de compte
- Client : connexion, réinitialisation du mot de passe, profil, commandes (création avec estimation des frais, suivi, modification et annulation), dépôt d’avis
- Employé : connexion, réinitialisation du mot de passe, gestion du catalogue, des horaires, des commandes, du matériel et modération des avis
- Administrateur : mêmes possibilités que l’employé, plus la gestion des comptes employés, les statistiques et le chiffre d’affaires

---

## 8. Diagramme UML

### Note de lecture

Le diagramme résume qui peut faire quoi. Il ne décrit pas le fonctionnement interne de l’application.

Quelques repères suffisent pour le lire :

- Un **acteur** est un rôle de personne. Ici : visiteur, client, employé, administrateur. Ce sont les bonshommes à l’extérieur du rectangle.
- Un **cas d’utilisation** est une action possible, dessinée dans un ovale. Exemple : « Consulter menus », « Passer commande », « Réinitialiser son mot de passe ».
- Un **trait simple** relie un acteur aux actions qu’il peut lancer. Le visiteur est ainsi relié à la consultation des menus et à la création de compte.
- Une **flèche de généralisation**, de l’acteur spécialisé vers l’acteur plus général, signifie « peut aussi faire ce que l’autre peut faire ». Le client peut consulter le site comme le visiteur. L’administrateur peut gérer les commandes, se connecter et réinitialiser son mot de passe comme l’employé. Ces actions ne sont pas redessinées une seconde fois.
- Une relation **include** signifie qu’une action en contient toujours une autre. « Passer commande » inclut « Estimer frais de livraison » : le client obtient une estimation avant de valider.
- Une relation **extend** signifie qu’une action peut s’ajouter à une autre, sans être obligatoire. « Filtrer menus » et « Voir détail menu » prolongent « Consulter menus ». On peut consulter le catalogue sans filtrer, puis choisir d’affiner ou d’ouvrir un menu.

Le dessin actuel est le fichier [cas-utilisation.svg](../diagrammes/cas-utilisation.svg).

![Diagramme de cas d'utilisation - Vite & Gourmand](../diagrammes/cas-utilisation.svg)
