# Analyse fonctionnelle

## Objectif

Ce document présente l'analyse fonctionnelle de l'application **Vite & Gourmand**.

Son objectif est de définir les besoins fonctionnels du projet en identifiant les différents acteurs, leurs responsabilités ainsi que les principales fonctionnalités attendues.

Elle décrit ce que l'application permet de faire. Les mécanismes techniques sont présentés dans la documentation technique.

---

# 1. Présentation du projet

Vite & Gourmand est une application web permettant la gestion de prestations culinaires, de menus et de commandes.

Elle permet aux clients de découvrir les prestations proposées, de consulter les menus disponibles, de passer des commandes en ligne et d'en assurer le suivi.

L'application met également à disposition un espace réservé au personnel de l'entreprise afin de gérer les menus, les commandes, les avis clients ainsi que les différents comptes du personnel.

---

# 2. Objectifs de l'application

L'application a pour objectif de :

- présenter les prestations du traiteur ;
- permettre la consultation des menus disponibles ;
- faciliter la prise de commande en ligne ;
- assurer le suivi des commandes ;
- permettre aux clients de déposer un avis après une prestation ;
- permettre à une personne qui possède déjà un compte de se connecter, et de choisir un nouveau mot de passe si elle l'a oublié ;
- fournir au personnel les outils nécessaires à la gestion quotidienne de l'activité.

---

# 3. Identification des acteurs

L'application distingue trois catégories d'acteurs.

## 3.1 Visiteur

Le visiteur consulte le site sans se connecter. Se connecter signifie indiquer l'adresse e-mail et le mot de passe d'un compte déjà créé.

Il peut notamment :

- consulter les menus ;
- filtrer les menus selon le thème, le régime alimentaire, le prix et le nombre de personnes ;
- consulter le détail complet d'un menu (composition, allergènes, conditions, quantité restante et information tarifaire) ;
- consulter les avis publiés ;
- consulter les horaires d'ouverture dans le pied de page ;
- consulter les mentions légales ;
- consulter les conditions générales de vente ;
- utiliser le formulaire de contact ;
- créer un compte client.

---

## 3.2 Client

Le client dispose d'un compte et s'est connecté.

Il peut :

- gérer son profil ;
- consulter les menus ;
- passer une commande ;
- suivre ses commandes ;
- modifier une commande uniquement lorsqu'elle est au statut « En attente » ;
- annuler une commande uniquement lorsqu'elle est au statut « En attente » ;
- déposer un avis après une commande au statut « Terminée ».

---

## 3.3 Entreprise

Le personnel de l'entreprise dispose d'un espace d'administration.

Il se compose de deux profils.

### Employé

L'employé participe à la gestion quotidienne de l'activité.

Il peut :

- gérer les menus ;
- gérer les plats ;
- gérer les horaires ;
- gérer les commandes ;
- modérer les avis clients.

### Administrateur

L'administrateur possède l'ensemble des droits de l'employé.

Il peut également :

- créer un compte employé ;
- activer ou désactiver un compte employé ;
- consulter les statistiques d'activité, c'est-à-dire le nombre de commandes et le chiffre d'affaires.

L'application ne permet pas de créer un autre administrateur, ni de changer le rôle d'un compte existant. Le rôle est le type de compte : client, employé ou administrateur.

---

## 3.4 Accès au compte

Cette possibilité concerne toute personne qui possède déjà un compte : client, employé ou administrateur.

La connexion se fait avec l'adresse e-mail et le mot de passe.

Si la personne a oublié son mot de passe, elle peut, depuis la page de connexion, demander un lien envoyé par e-mail. Ce lien sert à choisir un nouveau mot de passe. Il reste valable 30 minutes et ne peut être utilisé qu'une seule fois. Ensuite, il faut faire une nouvelle demande.

Après cette demande, le message affiché est le même dans tous les cas : adresse inconnue, compte désactivé ou compte utilisable. Le site ne révèle donc pas si un compte existe.

À la création d'un compte comme au choix d'un nouveau mot de passe, le mot de passe doit contenir au moins 12 caractères, dont une majuscule, une minuscule, un chiffre et un caractère spécial, par exemple un signe de ponctuation. Un mot de passe trop long est refusé.

Lorsque le mot de passe a été changé, la personne se reconnecte. Les connexions déjà ouvertes avec l'ancien mot de passe ne fonctionnent plus.

---

# 4. Décisions de conception

Les décisions suivantes ont été retenues :

- Les acteurs sont répartis en trois catégories : Visiteur, Client et Entreprise.
- Le personnel de l'entreprise est composé de deux profils : Employé et Administrateur.
- L'administrateur dispose des mêmes possibilités que l'employé, ainsi que de la gestion des comptes employés et des statistiques.
- Toute personne disposant d'un compte peut demander un nouveau mot de passe depuis la page de connexion.
- Le détail technique est décrit dans les documents techniques du projet.

---