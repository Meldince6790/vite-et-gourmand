# Maquettes et wireframes

## 1. Introduction

Ces documents ont été dessinés avant et pendant la conception, pour décider de l'organisation des écrans avant de les programmer. Ils sont conservés comme témoignage de cette phase. L'application réellement utilisable peut ensuite s'en écarter : ce sont des évolutions du projet, pas des erreurs de dessin.

Un **wireframe**, ou maquette filaire, montre seulement la structure. Pour l'accueil de Vite & Gourmand, il place le titre, le bouton « Découvrir nos menus », les avis et le pied de page, en gris, sans photo réelle ni couleur de la marque.

Une **maquette graphique** reprend la même organisation et y ajoute l'apparence prévue : couleurs, photos des prestations, boutons. La maquette de l'accueil ressemble déjà à une page, mais elle ne permet pas de cliquer pour commander.

La différence tient donc au degré de fini. Le wireframe sert à se mettre d'accord sur les zones et les actions. La maquette sert à se mettre d'accord sur l'aspect. Aucune des deux n'enregistre une commande, n'envoie d'e-mail ni ne calcule des frais : cela relève de l'application actuelle.

Avant le développement, ces dessins ont servi à choisir six écrans, à prévoir une version pour grand écran et une version pour téléphone, et à vérifier que les parcours principaux étaient compréhensibles.

Le sujet ECF demande des wireframes et des maquettes pour **3 écrans d'ordinateur** et **3 écrans de téléphone**. Les six wireframes et les six maquettes correspondantes constituent ce livrable. Les fichiers d'origine n'ont pas été redessinés.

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

Les six wireframes et leurs maquettes sont réalisés. Chaque écran est détaillé plus bas, avec son dessin filaire puis sa maquette.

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

### Illustrations

Wireframe : structure de l'accueil sur ordinateur, sans couleurs.

![Wireframe de l'accueil sur ordinateur](../wireframes/wireframe-desktop-accueil.svg)

Maquette : même accueil, avec l'apparence prévue à la conception.

![Maquette de l'accueil sur ordinateur](../maquettes/desktop/Accueil%20-%20Desktop.png)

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
- Boutons « Réinitialiser » et « Appliquer ». Le filtre de prix est libellé « Fourchette de prix » sur ce dessin de conception. L'application actuelle demande un prix maximum.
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

### Illustrations

Wireframe : catalogue sur ordinateur, avec les filtres et une grille de cartes.

![Wireframe du catalogue sur ordinateur](../wireframes/wireframe-desktop-menus.svg)

Maquette : même catalogue, avec photos et couleurs de conception.

![Maquette du catalogue sur ordinateur](../maquettes/desktop/Menus%20-%20Desktop.png)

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

### Illustrations

Wireframe : formulaire de commande sur ordinateur, avec le récapitulatif à côté.

![Wireframe de la commande sur ordinateur](../wireframes/wireframe-desktop-commande.svg)

Maquette : même formulaire, habillé comme prévu à la conception. Ce dessin ne calcule pas les frais : l'application le fait.

![Maquette de la commande sur ordinateur](../maquettes/desktop/Commande%20-%20Desktop.png)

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

### Illustrations

Wireframe : accueil sur téléphone, contenu empilé et menu compact.

![Wireframe de l'accueil sur téléphone](../wireframes/wireframe-mobile-accueil.svg)

Maquette : même accueil mobile, avec l'apparence de conception.

![Maquette de l'accueil sur téléphone](../maquettes/mobile/Mobile%20-%20Accueil.png)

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
- Boutons « Réinitialiser » et « Appliquer ». Comme sur ordinateur, le dessin parle d'une fourchette de prix. L'application actuelle demande un prix maximum.
- Liste verticale des menus.
- Cartes présentant :
  - emplacement de l'image ;
  - titre du menu ;
  - nombre minimum de personnes ;
  - prix par personne ;
  - bouton « Voir le détail ».
- Footer adapté aux écrans mobiles.

La disposition verticale facilite la consultation du catalogue et limite les déplacements horizontaux.

### Illustrations

Wireframe : catalogue sur téléphone, filtres puis cartes les unes sous les autres.

![Wireframe du catalogue sur téléphone](../wireframes/wireframe-mobile-menus.svg)

Maquette : même catalogue mobile, avec l'apparence de conception.

![Maquette du catalogue sur téléphone](../maquettes/mobile/Mobile%20-%20Menus.png)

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

Les règles dessinées ici sont celles de la conception initiale : 10 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial. Ce n'est pas une erreur de maquette. L'application actuelle demande 12 caractères minimum pour un nouveau mot de passe, avec les mêmes quatre types de caractères.

Le lien « Mot de passe oublié ? » était déjà prévu. Les écrans dédiés à cette demande n'ont pas été ajoutés à ces six maquettes. Dans l'application, ce lien ouvre un parcours réel : un e-mail apporte un lien temporaire, puis un second e-mail confirme le changement de mot de passe.

### Illustrations

Wireframe : connexion et inscription sur téléphone, côte à côte, avec la règle initiale de 10 caractères.

![Wireframe de l'authentification sur téléphone](../wireframes/wireframe-mobile-authentification.svg)

Maquette : mêmes écrans, avec l'apparence de conception.

![Maquette de l'authentification sur téléphone](../maquettes/mobile/Mobile%20-%20Authentification.png)

---

## 10. Adaptation aux tailles d'écran

Une interface adaptée change de disposition selon la largeur de l'écran, sans changer le rôle de la page. Sur l'accueil, la conception prévoit deux colonnes et trois avis sur ordinateur, puis une colonne, une image en pleine largeur et un seul avis sur téléphone. Le menu du haut devient un menu compact, souvent appelé menu hamburger.

Les trois wireframes et les trois maquettes d'ordinateur, puis les trois de téléphone, montrent cette intention. Ils ne prouvent pas à eux seuls que chaque téléphone du marché affiche l'application correctement.

L'application actuelle reprend ces intentions : le menu se replie sur un écran étroit, et plusieurs blocs se placent les uns sous les autres. Ce document ne valide pas le rendu sur tous les appareils. Un contrôle visuel reste à faire dans un navigateur, sur un grand écran et sur un écran de téléphone.

---

## 11. État des fonctionnalités

Les wireframes et les maquettes représentent les interfaces et les parcours retenus lors de la conception.

L'application a ensuite été réalisée. Certaines différences sont des évolutions.

### Déjà réalisé, y compris au-delà des six dessins

- Navigation principale.
- Consultation et filtrage du catalogue des menus.
- Consultation du détail d'un menu.
- Inscription et connexion.
- Réinitialisation du mot de passe : le lien « Mot de passe oublié ? » ouvre une demande, un e-mail envoie un lien temporaire, puis un e-mail confirme le changement.
- Nouveau mot de passe d'au moins 12 caractères, au lieu des 10 caractères dessinés à la conception.
- Création d'une commande.
- Calcul des frais de livraison.
- E-mails réalisés :
  - message du formulaire de contact ;
  - accusé de réception au visiteur ;
  - bienvenue après inscription ;
  - confirmation de commande ;
  - confirmation d'annulation de commande ;
  - lien pour choisir un nouveau mot de passe ;
  - confirmation du changement de mot de passe.

Le service de messagerie a deux modes. Le mode journal (`log`) inscrit l'e-mail dans les traces du serveur, sans l'envoyer. Le mode Resend l'envoie réellement lorsque la clé du service est configurée.

Les e-mails de contact, de bienvenue, de confirmation et d'annulation de commande ont été testés en local avec Resend. Ce document n'ajoute pas un nouveau résultat de test pour les e-mails de mot de passe : leur envoi est implémenté, dans les mêmes deux modes.

### Encore non réalisé

- E-mail lors des autres changements de statut d'une commande.
- E-mail lors de la création d'un compte employé.

---

## 12. Maquettes haute fidélité

Les six maquettes sont les fichiers PNG du dossier `docs/maquettes/`. Elles montrent l'apparence envisagée à la conception. Le détail des couleurs, des polices et des composants sera repris dans la charte graphique, dans un travail séparé.

Les wireframes décrivent la structure. Les maquettes illustrent l'aspect prévu. L'application actuelle est la version utilisable.

---

## 13. Évolution et maintenance

Les documents de conception constituent une référence pour comprendre les choix fonctionnels, ergonomiques et graphiques du projet.

Les wireframes ont fait l'objet d'une reprise documentaire afin d'améliorer leur lisibilité, leurs proportions et leur cohérence avec les maquettes haute fidélité.

Cette reprise a également permis de remplacer les anciennes représentations PlantUML Salt par des fichiers SVG vectoriels natifs.

Les maquettes initiales sont conservées afin de documenter les choix de conception et de permettre l'identification des évolutions ultérieures de l'application.

Le code source de l'application reste la référence pour les fonctionnalités effectivement implémentées.
