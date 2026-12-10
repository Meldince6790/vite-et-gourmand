# Maquettes et wireframes

## 1. Introduction

Un **wireframe** (maquette filaire) représente la structure d'un écran : organisation des zones, hiérarchie des informations, navigation, contenus et actions principales.

Il reste volontairement dépourvu d'identité graphique afin de privilégier l'ergonomie et la compréhension des parcours utilisateur.

Une **maquette haute fidélité** (mockup) applique l'identité visuelle du projet : couleurs, typographie, icônes, photographies et mise en page responsive proche du produit final.

Les wireframes basse fidélité servent à :

- définir l'organisation des écrans ;
- hiérarchiser les informations ;
- identifier les composants et les actions principales ;
- clarifier les parcours utilisateur ;
- anticiper l'adaptation des interfaces aux différents supports.

Le sujet ECF demande la réalisation de wireframes et de mockups pour **3 écrans bureautiques** et **3 écrans mobiles**.

Les six wireframes et les six maquettes haute fidélité correspondantes constituent ce livrable.

---

## 2. Conventions graphiques et formats

Les wireframes sont réalisés au format SVG vectoriel natif.

Les maquettes haute fidélité ont été réalisées avec Figma et exportées au format PNG.

Les wireframes respectent les conventions graphiques suivantes :

- utilisation exclusive du noir, du blanc et de nuances de gris ;
- fond blanc opaque ;
- représentation du cadre et de la barre d'adresse du navigateur ;
- distinction entre les éléments du navigateur et l'interface du site ;
- représentation des images par des rectangles barrés ;
- représentation simplifiée des contenus textuels secondaires par des blocs gris ;
- conservation des libellés nécessaires à la compréhension des fonctionnalités ;
- représentation des boutons, champs de saisie et listes déroulantes ;
- typographie neutre ;
- absence d'ombres, de dégradés et d'éléments décoratifs ;
- cohérence graphique entre les différentes interfaces ;
- adaptation de la disposition des composants aux formats desktop et mobile.

Les fichiers SVG constituent directement les sources éditables des wireframes. Ils peuvent être modifiés sans perte de qualité et intégrés dans les différents livrables du projet.

---

## 3. Écrans retenus

| #   | Support | Écran                                      | Wireframe                                                  | Maquette haute fidélité                                      |
| --- | ------- | ------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------ |
| 1   | Desktop | Accueil                                    | [SVG](../wireframes/wireframe-desktop-accueil.svg)         | [PNG](../maquettes/desktop/Accueil%20-%20Desktop.png)        |
| 2   | Desktop | Catalogue des menus                        | [SVG](../wireframes/wireframe-desktop-menus.svg)           | [PNG](../maquettes/desktop/Menus%20-%20Desktop.png)          |
| 3   | Desktop | Commande d'un menu                         | [SVG](../wireframes/wireframe-desktop-commande.svg)        | [PNG](../maquettes/desktop/Commande%20-%20Desktop.png)       |
| 4   | Mobile  | Accueil                                    | [SVG](../wireframes/wireframe-mobile-accueil.svg)          | [PNG](../maquettes/mobile/Mobile%20-%20Accueil.png)          |
| 5   | Mobile  | Catalogue des menus                        | [SVG](../wireframes/wireframe-mobile-menus.svg)            | [PNG](../maquettes/mobile/Mobile%20-%20Menus.png)            |
| 6   | Mobile  | Authentification (Connexion / Inscription) | [SVG](../wireframes/wireframe-mobile-authentification.svg) | [PNG](../maquettes/mobile/Mobile%20-%20Authentification.png) |

Les six wireframes et leurs maquettes haute fidélité sont réalisés.

---

## 4. Wireframe 1 — Desktop Accueil

Page d'entrée du site présentant l'entreprise Vite & Gourmand et permettant d'accéder au catalogue des menus.

### Structure de l'écran

- Header avec nom de l'entreprise et navigation principale.
- Section de présentation organisée en deux colonnes.
- Titre principal et présentation de l'entreprise.
- Mise en avant des arguments commerciaux.
- Emplacement d'une photographie illustrant les prestations.
- Bouton « Découvrir nos menus ».
- Trois cartes d'avis clients avec notation.
- Footer comprenant les horaires, les mentions légales et les CGV.

### Livrables

- Wireframe : [wireframe-desktop-accueil.svg](../wireframes/wireframe-desktop-accueil.svg)
- Maquette : [Accueil - Desktop.png](../maquettes/desktop/Accueil%20-%20Desktop.png)

---

## 5. Wireframe 2 — Desktop Catalogue des menus

Présentation du catalogue des menus proposés par l'entreprise et des fonctionnalités de filtrage.

### Structure de l'écran

- Header et navigation principale.
- Titre du catalogue.
- Zone de filtrage comprenant :
  - thème ;
  - régime alimentaire ;
  - nombre minimum de personnes ;
  - fourchette de prix.
- Boutons « Réinitialiser » et « Appliquer ».
- Emplacement d'une bannière photographique.
- Grille de trois cartes de menus.
- Présentation des informations principales de chaque menu :
  - titre ;
  - thème ;
  - régime alimentaire ;
  - image ;
  - description ;
  - nombre minimum de personnes ;
  - prix ;
  - stock disponible.
- Footer commun aux pages desktop.

### Livrables

- Wireframe : [wireframe-desktop-menus.svg](../wireframes/wireframe-desktop-menus.svg)
- Maquette : [Menus - Desktop.png](../maquettes/desktop/Menus%20-%20Desktop.png)

---

## 6. Wireframe 3 — Desktop Commande d'un menu

Formulaire permettant au client de renseigner les informations nécessaires à la création d'une commande.

### Structure de l'écran

- Header et navigation principale.
- Titre et présentation du formulaire.
- Encadré présentant le menu sélectionné.
- Formulaire de commande comprenant :
  - date de prestation ;
  - heure de livraison ;
  - nombre de personnes ;
  - prêt de matériel ;
  - adresse de livraison ;
  - informations complémentaires.
- Récapitulatif de commande dans une colonne distincte :
  - menu sélectionné ;
  - nombre de personnes ;
  - prix du menu ;
  - frais de livraison ;
  - montant total.
- Bouton « Valider la commande ».
- Footer commun aux pages desktop.

### Livrables

- Wireframe : [wireframe-desktop-commande.svg](../wireframes/wireframe-desktop-commande.svg)
- Maquette : [Commande - Desktop.png](../maquettes/desktop/Commande%20-%20Desktop.png)

---

## 7. Wireframe 4 — Mobile Accueil

Adaptation de la page d'accueil aux écrans mobiles, avec une disposition verticale des contenus.

### Structure de l'écran

- Header compact avec nom de l'entreprise et menu hamburger.
- Emplacement de l'image principale sur toute la largeur.
- Titre principal centré.
- Présentation de l'entreprise.
- Mise en avant des arguments commerciaux.
- Une carte d'avis client.
- Footer adapté à la largeur de l'écran.

La navigation principale est accessible depuis le menu hamburger.

### Livrables

- Wireframe : [wireframe-mobile-accueil.svg](../wireframes/wireframe-mobile-accueil.svg)
- Maquette : [Mobile - Accueil.png](../maquettes/mobile/Mobile%20-%20Accueil.png)

---

## 8. Wireframe 5 — Mobile Catalogue des menus

Adaptation du catalogue des menus aux écrans mobiles.

### Structure de l'écran

- Header compact avec menu hamburger.
- Titre du catalogue.
- Panneau de filtres comprenant :
  - thème ;
  - régime alimentaire ;
  - nombre minimum de personnes ;
  - fourchette de prix.
- Boutons « Réinitialiser » et « Appliquer ».
- Liste verticale des menus.
- Cartes présentant :
  - emplacement de l'image ;
  - titre du menu ;
  - nombre minimum de personnes ;
  - prix par personne ;
  - bouton « Voir le détail ».
- Footer adapté aux écrans mobiles.

La disposition verticale facilite la consultation du catalogue et limite les déplacements horizontaux.

### Livrables

- Wireframe : [wireframe-mobile-menus.svg](../wireframes/wireframe-mobile-menus.svg)
- Maquette : [Mobile - Menus.png](../maquettes/mobile/Mobile%20-%20Menus.png)

---

## 9. Wireframe 6 — Mobile Authentification

Présentation des deux états de l'écran « Mon compte » : connexion et inscription.

Les deux interfaces sont représentées côte à côte dans un même fichier afin d'illustrer les deux parcours d'authentification.

### Connexion

- Header compact avec menu hamburger.
- Titre « Mon compte ».
- Onglets Connexion et Inscription.
- Champ e-mail.
- Champ mot de passe.
- Bouton « Se connecter ».
- Lien « Mot de passe oublié ? ».
- Footer mobile.

### Inscription

- Header compact avec menu hamburger.
- Titre « Mon compte ».
- Onglets Connexion et Inscription.
- Champs d'identité et de coordonnées.
- Champ mot de passe.
- Champ de confirmation du mot de passe.
- Présentation des règles initiales de composition du mot de passe :
  - 10 caractères minimum ;
  - une majuscule ;
  - une minuscule ;
  - un chiffre ;
  - un caractère spécial.
- Bouton « Créer mon compte ».
- Information relative à l'envoi d'un e-mail de bienvenue.
- Footer mobile.

Les règles de composition du mot de passe représentées correspondent aux exigences retenues lors de la conception initiale.

### Livrables

- Wireframe : [wireframe-mobile-authentification.svg](../wireframes/wireframe-mobile-authentification.svg)
- Maquette : [Mobile - Authentification.png](../maquettes/mobile/Mobile%20-%20Authentification.png)

---

## 10. État des fonctionnalités

Les wireframes et les maquettes représentent les interfaces et les parcours retenus lors de la conception du projet.

Certaines fonctionnalités peuvent évoluer indépendamment de ces documents de conception.

### Fonctionnalités implémentées

- Navigation principale.
- Consultation et filtrage du catalogue des menus.
- Consultation du détail d'un menu.
- Inscription et connexion des utilisateurs.
- Création d'une commande.
- Calcul des frais de livraison.
- Envoi des notifications par e-mail :
  - notification du formulaire de contact ;
  - accusé de réception du formulaire de contact ;
  - bienvenue après inscription ;
  - confirmation de commande ;
  - confirmation d'annulation de commande.

Le service de messagerie dispose de deux modes de fonctionnement :

- `log` : simulation par journalisation ;
- `resend` : envoi réel des messages via l'API Resend.

Les envois d'e-mails de contact, de bienvenue, de confirmation et d'annulation de commande ont été testés dans l'environnement Docker local avec le fournisseur Resend.

### Fonctionnalités à vérifier ou à compléter

- Réinitialisation du mot de passe.
- Notifications par e-mail lors des autres changements de statut d'une commande.
- Notification par e-mail lors de la création d'un compte employé.

---

## 11. Maquettes haute fidélité

Les six maquettes haute fidélité sont disponibles au format PNG dans le répertoire `docs/maquettes/`.

Elles appliquent les éléments de l'identité visuelle du projet :

- palette de couleurs verte et beige ;
- typographies retenues dans la charte graphique ;
- iconographie ;
- photographies illustrant les prestations ;
- composants graphiques de navigation ;
- boutons et formulaires ;
- mise en page adaptée aux supports desktop et mobile.

Les wireframes décrivent la structure fonctionnelle des interfaces, tandis que les maquettes haute fidélité illustrent leur apparence graphique.

---

## 12. Évolution et maintenance

Les documents de conception constituent une référence pour comprendre les choix fonctionnels, ergonomiques et graphiques du projet.

Les wireframes ont fait l'objet d'une reprise documentaire afin d'améliorer leur lisibilité, leurs proportions et leur cohérence avec les maquettes haute fidélité.

Cette reprise a également permis de remplacer les anciennes représentations PlantUML Salt par des fichiers SVG vectoriels natifs.

Les maquettes initiales sont conservées afin de documenter les choix de conception et de permettre l'identification des évolutions ultérieures de l'application.

Le code source de l'application reste la référence pour les fonctionnalités effectivement implémentées.
