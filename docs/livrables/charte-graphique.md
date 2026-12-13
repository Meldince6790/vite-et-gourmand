# Charte graphique — Vite & Gourmand

Vite & Gourmand est un traiteur à Bordeaux. Le site présente les menus, permet de les comparer et donne accès à un compte pour les commander. Cette charte décrit l’apparence de l’application : couleurs, typographies, photographies, navigation, composants et adaptation aux écrans.

## 1. Identité visuelle

Le vert, le beige et le blanc organisent les pages. Le vert marque l’en-tête et les actions. Le beige sert de fond. Les photographies de buffets et de plats occupent une large place, à côté ou au-dessus des textes.

Playfair Display porte les grands titres. Poppins porte le texte courant, la navigation et certains titres plus courts. Chaque page aligne un en-tête, un contenu centré, puis un pied de page. Les cartes et les boutons ont des coins arrondis. Des marges régulières séparent les blocs.

![Page d’accueil : barre verte avec le nom du site, titre et texte de présentation à gauche, photographie de buffet à droite, puis une carte d’avis](./images/charte-graphique/accueil-ordinateur.png)

*L’accueil réunit la barre verte, le texte de présentation et la photographie de buffet.*

## 2. Palette de couleurs

La planche rassemble les teintes. Les tableaux en donnent les références et les usages.

![Planche des couleurs : pastilles d’identité, références et exemples de messages](./images/charte-graphique/palette-couleurs.png)

| Couleur | Référence | Usage |
| --- | --- | --- |
| Vert principal | `#2E7D32` | En-tête, boutons, titres mis en avant |
| Vert foncé | `#1B5E20` | Survol des boutons principaux, texte des confirmations |
| Beige | `#F5F0E6` | Fond des pages et des cartes de menu sur grand écran |
| Or | `#C9A227` | Étoiles des avis |
| Crème | `#FFF8E1` | Lien de navigation de la page en cours, et lien survolé |
| Blanc | `#FFFFFF` | Cartes, pied de page, texte posé sur le vert |
| Texte principal | `#333333` | Paragraphes, listes et libellés |
| Texte secondaire | `#666666` | Aides et messages discrets |
| Bordure douce | `#E5E0D6` | Champs du compte, trait au-dessus du pied de page |
| Bordure de champ | `#CCCCCC` | Filtres du catalogue et autres champs |
| Consignes | `#555555` | Liste affichée sous les champs d’inscription |

Sur un écran étroit, les cartes de menu passent sur fond blanc. Le beige reste le fond de la page.

| Message | Texte | Fond | Où il apparaît |
| --- | --- | --- | --- |
| Erreur de compte | `#B71C1C` | `#FFEBEE` | Bandeau sur la connexion et l’inscription |
| Erreur de commande | `#8A2B2B` | `#F8E8E8` | Bandeau de la page de commande. Sous un champ de livraison, le même texte apparaît sans ce fond. |
| Confirmation | `#1B5E20` | `#E8F5E9` | Bandeau de réussite sur les écrans de compte |
| Stock épuisé | `#AA3333` | fond de la carte | Mention « Indisponible (stock épuisé) » sur un menu |

## 3. Typographie et hiérarchie visuelle

Deux familles se complètent. Playfair Display, à empattements, habille les principaux titres. Poppins, sans empattement, accompagne les textes, la navigation et les éléments interactifs. Poppins sert aussi à certains titres : le nom du site et le titre des résultats « Menus ».

Le titre « Catalogue des menus » apparaît en Playfair Display, en gris foncé `#333333`. Le titre « Menus », en Poppins gras et en vert, introduit la liste des résultats.

![Planche typographique : quatre titres en Playfair Display et cinq échantillons en Poppins, avec leur rôle, leur taille et leur graisse](./images/charte-graphique/planche-typographique.png)

*Les neuf échantillons reprennent des textes affichés dans l’application.*

La graisse 400 est celle du texte courant, 600 celle des titres et des boutons, 700 celle des textes les plus appuyés. Si la police prévue n’est pas disponible, les titres basculent vers Georgia ou Times New Roman, et les textes vers Arial ou Helvetica.

Les tailles du tableau sont celles de la fenêtre ordinateur indiquée dans la section 9.

| Rôle | Police | Graisse | Taille |
| --- | --- | --- | --- |
| Titre de l’accueil | Playfair Display | 600 | 40,3 px |
| Titre du catalogue | Playfair Display | 600 | 41,6 px |
| Titre de la page de connexion | Playfair Display | 600 | 28 px |
| Titre de carte | Playfair Display | 600 | 19,2 px |
| Nom du site | Poppins | 700 | 21,6 px |
| Titre des résultats « Menus » | Poppins | 700 | 21,6 px |
| Paragraphe d’accueil | Poppins | 400 | 17,6 px |
| Bouton principal | Poppins | 600 | 16 px |
| Libellé de formulaire | Poppins | 600 | 15,2 px |
| Texte secondaire | Poppins | 400 | 16 px |

Les titres d’accueil et de carte sont verts. « Mon compte » est noir, sur la carte blanche.

Sur la vue smartphone de la section 9, le titre d’accueil passe à 28 px, le titre du catalogue à 29,6 px, « Mon compte » à 24,8 px, le nom du site à 18,4 px et le titre de carte à 16,8 px. Le titre « Menus » n’y est pas affiché.

## 4. Univers photographique

Les photographies présentent les prestations avant le texte.

![Planche photographique : buffet de l’accueil, Menu Entreprise Classique, filet de poulet sauce forestière et bandeau du catalogue](./images/charte-graphique/planche-photographique.png)

Les vues mêlent buffets et assiettes dressées. Les tons sont chauds. Les rouges, les verts, les dorés et les crèmes des aliments se répondent d’une image à l’autre. Les cadrages sont pris de dessus ou de trois quarts. Les photographies d’ambiance montrent un ensemble. Les photographies de plats isolent une assiette.

Dans les pages, le cadre change selon l’emplacement. À l’accueil, le buffet occupe une grande zone dont la hauteur est limitée. Dans le catalogue, la photographie forme un bandeau très horizontal. Sur une carte de menu, elle tient dans un cadre plus bas, qui ne montre qu’une partie du plat. La planche présente ces photographies sans ce recadrage.

## 5. Navigation et structure des pages

Chaque page aligne un en-tête, une zone de contenu et un pied de page. Le contenu est centré et limité à 1 200 pixels de large.

### 5.1. En-tête

L’en-tête est un bandeau vert. À gauche, le nom du site ramène à l’accueil. À droite, les liens du visiteur tiennent sur une ligne : Accueil, Menus, Contact, Connexion. Le texte est blanc, en Poppins, graisse 600. La page en cours et le survol passent au crème. L’espace entre les liens est d’environ 24 pixels.

![En-tête : nom Vite & Gourmand à gauche, liens Accueil, Menus, Contact et Connexion à droite, sur fond vert](./images/charte-graphique/en-tete-ordinateur.png)

*Visiteur non connecté.*

Au clavier, le nom du site reçoit un contour blanc. Les liens reçoivent un contour crème. Lorsqu’une personne est connectée, le lien Connexion laisse place à un bouton « Bonjour » suivi du prénom. Le menu qui s’ouvre alors n’est pas illustré ici.

### 5.2. Menu sur smartphone

Les liens horizontaux laissent place à un bouton carré, à droite du nom. Il porte trois traits blancs. Fermé, seul ce bouton est visible. Ouvert, une liste verticale s’affiche sous le bandeau, toujours sur le vert : Accueil, Menus, Contact, Connexion. Le même bouton referme la liste.

![En-tête étroit : nom du site à gauche et bouton à trois traits à droite](./images/charte-graphique/navigation-smartphone.png)

*Menu fermé.*

![Même en-tête avec Accueil, Menus, Contact et Connexion empilés sous le bandeau](./images/charte-graphique/menu-mobile-ouvert.png)

*Menu ouvert.*

### 5.3. Pied de page

Le pied de page est une surface blanche, séparée du beige par un fin trait. Trois groupes s’y répartissent : les horaires, les mentions légales et les conditions générales de vente. Le lien Contact reste dans l’en-tête.

![Pied de page : horaires à gauche, Mentions légales au centre, Conditions Générales de Vente à droite](./images/charte-graphique/pied-de-page.png)

*Sur grand écran, les trois groupes sont côte à côte.*

Le titre « Horaires » et les deux liens sont en graisse 700. Les horaires eux-mêmes sont en texte courant. Au survol ou au clavier, un lien passe au vert foncé et se souligne. Si les horaires ne sont pas disponibles, le pied de page affiche « Horaires indisponibles pour le moment. »

## 6. Boutons et éléments interactifs

Un bouton principal est vert, avec un texte blanc en Poppins, graisse 600. Les coins sont arrondis de 8 pixels. La marge intérieure est d’environ 13 pixels en hauteur et 24 pixels sur les côtés.

![Bouton vert à coins arrondis, texte blanc Découvrir nos menus](./images/charte-graphique/bouton-principal.png)

*État normal de l’action principale.*

« Découvrir nos menus », « Appliquer » et « Voir le détail » suivent cette forme. Au survol, et lorsque le bouton principal est atteint au clavier, le fond passe au vert foncé.

« Réinitialiser » est un bouton. Il a l’apparence d’un texte vert souligné, sans fond ni contour. Il est placé à gauche d’« Appliquer ». Au survol, son texte passe au vert foncé.

![Texte vert souligné Réinitialiser, à côté du bouton vert Appliquer](./images/charte-graphique/boutons-filtres.png)

*Action discrète à gauche, action principale à droite.*

D’autres actions secondaires ont un contour vert, un fond transparent et le même arrondi de 8 pixels. Au survol ou au clavier, leur fond devient beige et leur texte vert foncé.

Les boutons « Se connecter » et « Créer mon compte » reprennent l’apparence des boutons principaux. Leur comportement visuel diffère toutefois lors de la navigation au clavier et lorsqu’ils sont désactivés.

| État | Bouton principal | Bouton de validation du compte |
| --- | --- | --- |
| Normal | Fond vert, texte blanc | Fond vert, texte blanc |
| Survol | Fond vert foncé | Fond vert foncé |
| Clavier | Fond vert foncé | Fond inchangé |
| Désactivé | Pas d’atténuation | Opacité de 70 % |

Les onglets Connexion et Inscription sont des pastilles très arrondies. L’onglet actif est vert à texte blanc. L’onglet inactif est vert pâle `#E8F5E9`, avec un contour vert clair `#A5D6A7` et un texte vert foncé.

## 7. Cartes de menus

Sur un grand écran, une prestation tient dans une carte verticale. Le fond est beige. La carte est posée sur le panneau blanc de la liste. Elle n’a pas de contour. Les coins sont arrondis de 10 pixels. L’espace intérieur est d’environ 18 pixels, et les blocs sont séparés d’environ 11 pixels.

![Carte du Menu Entreprise Classique : titre, thème, régime, photographie, description, minimum de personnes, prix, stock et bouton Voir le détail](./images/charte-graphique/carte-menu.png)

*Carte verticale du Menu Entreprise Classique.*

La carte organise les informations autour de trois niveaux de lecture. Le titre, en Playfair Display et en vert, ainsi que le thème et le régime alimentaire, identifient la prestation. La photographie et la description présentent le menu. Cette photographie mesure 140 pixels de hauteur et ses coins sont arrondis de 6 pixels. Le nombre minimal de personnes, le prix et la disponibilité précèdent le bouton « Voir le détail », placé en bas de la carte, sur toute la largeur utile.

La mention « Indisponible (stock épuisé) » apparaît en rouge, en graisse 600. Si aucune photographie n’est disponible, le cadre montre « Photo non disponible », en gris, sur un fond clair. La carte étroite, plus courte, est montrée dans la section 9.

## 8. Formulaires

Les formulaires de compte tiennent dans une carte blanche, large d’au plus 420 pixels, centrée sur le beige. Le titre « Mon compte » est en Playfair Display. Deux onglets séparent la connexion de l’inscription. Un seul formulaire est visible à la fois.

Le libellé est à gauche du champ, en Poppins, graisse 600. Le champ a un fond blanc, le contour de la bordure douce et des coins arrondis de 6 pixels. Le bouton de validation est centré sous les champs.

![Formulaire de connexion : onglet Connexion actif, champs E-mail et Mot de passe, bouton Se connecter, lien Mot de passe oublié](./images/charte-graphique/connexion-ordinateur.png)

*Carte de connexion, avec le pied de page encore visible en dessous.*

L’inscription reprend la même carte et les mêmes rangées. Les champs demandent le nom, le prénom, le téléphone, l’adresse, l’e-mail, le mot de passe et sa confirmation.

![Formulaire d’inscription : onglet Inscription actif, bandeau d’erreur, champs, liste de consignes et bouton Créer mon compte](./images/charte-graphique/formulaire-inscription.png)

*Bandeau d’erreur au-dessus des champs.*

L’erreur de compte est un bandeau aux couleurs indiquées dans la section 2. La confirmation utilise le bandeau vert pâle de la même section.

Sous les champs d’inscription, un intitulé en gras introduit une liste à puces. Cette liste est plus petite que les libellés, dans la couleur des consignes. Elle précède le bouton. Après le bouton, une phrase en gras et centrée reste affichée. Ce n’est pas un bandeau de confirmation.

## 9. Adaptation aux différents écrans

Les pages sur ordinateur sont montrées dans une fenêtre de 1 440 × 900 pixels. Les pages sur smartphone sont montrées dans une fenêtre de 390 × 844 pixels. Certaines captures ne montrent que le haut d’une page, ou un élément recadré. La disposition dépend de la largeur de la fenêtre.

| Largeur de la fenêtre | Disposition |
| --- | --- |
| Au-delà de 900 px | Grille de menus sur trois colonnes |
| De 769 à 900 px compris | Grille de menus sur deux colonnes |
| 768 px ou moins | Cartes horizontales sur fond blanc, une seule colonne, navigation repliée, accueil empilé, bandeau du catalogue masqué, un seul avis, pied de page réorganisé |
| 480 px ou moins | Bouton « Découvrir nos menus » masqué |
| 430 px ou moins | Carte de compte plus compacte, espacements réduits et libellés de taille inférieure |

### 9.1. Accueil

La photographie passe au-dessus du texte et prend toute la largeur, avec une hauteur limitée. Le titre et le paragraphe restent centrés. Une seule carte d’avis est affichée. Le bouton « Découvrir nos menus » n’apparaît pas.

![Accueil étroit : photographie de buffet en haut, titre, paragraphe, trois arguments, puis une carte d’avis](./images/charte-graphique/accueil-smartphone.png)

*Photographie au-dessus du texte, sans le bouton d’accueil.*

### 9.2. Catalogue

Sur grand écran, le titre et le bandeau se partagent la largeur. Les filtres tiennent dans une carte blanche. « Réinitialiser » et « Appliquer » se font face. Le titre « Menus » introduit la grille. Les cartes verticales sont coupées par le bas de la fenêtre.

![Haut du catalogue : titre, bandeau, filtres, puis le début de trois cartes](./images/charte-graphique/menus-ordinateur.png)

*Haut de page. La liste continue sous la fenêtre.*

Sur la vue étroite, le bandeau n’est pas affiché. Les filtres restent sur deux colonnes et plusieurs libellés passent à la ligne. Les cartes deviennent horizontales : une vignette à gauche, puis le titre, le minimum, le prix et « Voir le détail ». Le thème, le régime, la description et le stock disponible ne figurent plus dans la carte. La mention de stock épuisé reste visible.

![Haut du catalogue étroit : filtres, puis deux cartes avec vignette, titre, minimum, prix et bouton](./images/charte-graphique/menus-smartphone.png)

*Cartes horizontales, sans le bandeau.*

### 9.3. Connexion

La carte reste blanche et centrée. « Mot de passe » passe sur deux lignes. « E-mail » tient sur une seule.

![Connexion étroite : menu fermé, carte Mon compte, libellé Mot de passe sur deux lignes, pied de page](./images/charte-graphique/connexion-smartphone.png)

*La carte occupe presque toute la largeur utile.*

Le pied de page se réorganise aussi. Les horaires restent à gauche. Les mentions légales et les conditions générales de vente passent à droite, l’une sous l’autre.

| Élément | Vue ordinateur | Vue smartphone |
| --- | --- | --- |
| Navigation | Quatre liens sur une ligne | Bouton à trois traits, puis liste verticale |
| Accueil | Texte à gauche, photo à droite, bouton visible | Photo au-dessus du texte, bouton masqué |
| Avis | Jusqu’à trois cartes côte à côte | Une seule carte |
| Catalogue | Bandeau, filtres, cartes verticales | Sans bandeau, cartes horizontales |
| Prix du Menu Entreprise Classique | « 35 € / personne » | « 35€/pers » |
| Minimum de personnes | « Minimum : 10 personnes » | « Min. 10 pers » |
| Connexion | Libellés sur une ligne | « Mot de passe » sur deux lignes |
| Pied de page | Trois colonnes | Horaires à gauche, liens légaux à droite |

## 10. Lisibilité et accessibilité visuelle

Les rapports ci-dessous comparent une couleur de texte, ou de dessin, à son fond. Ils concernent les couples listés. Ils ne décrivent pas une conformité générale de l’application, ni tous les fonds, toutes les tailles ou tous les états.

Les WCAG, au niveau AA, distinguent trois seuils utiles ici :

- texte courant : 4,5:1 ;
- texte de grande taille, d’environ 24 pixels, ou d’environ 19 pixels en gras : 3:1 ;
- composant ou dessin qui porte une information : 3:1.

| Association | Couleurs | Rapport |
| --- | --- | --- |
| Blanc sur vert principal | `#FFFFFF` sur `#2E7D32` | 5,13:1 |
| Crème sur vert principal | `#FFF8E1` sur `#2E7D32` | 4,83:1 |
| Texte principal sur beige | `#333333` sur `#F5F0E6` | 11,12:1 |
| Vert principal sur beige | `#2E7D32` sur `#F5F0E6` | 4,51:1 |
| Confirmation sur son fond | `#1B5E20` sur `#E8F5E9` | 7,00:1 |
| Erreur de compte sur son fond | `#B71C1C` sur `#FFEBEE` | 5,75:1 |
| Étoiles dorées sur blanc | `#C9A227` sur `#FFFFFF` | 2,42:1 |

Les associations de texte du tableau atteignent 4,5:1. Le vert sur beige, à 4,51:1, dépasse de peu le seuil du texte courant. Le titre d’accueil, plus grand, dépasse aussi le seuil du texte de grande taille. Les étoiles dorées restent à 2,42:1. Lorsqu’elles portent la note, ce rapport est inférieur au seuil de 3:1 prévu pour un dessin informatif. Leur contraste est donc insuffisant.
