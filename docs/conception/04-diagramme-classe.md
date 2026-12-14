# Diagramme de classes

## Objectif

Le diagramme de classes présente les principales entités métier de l'application **Vite & Gourmand**, leurs attributs ainsi que les relations qui les unissent.

Il montre surtout la structure des données et les liens entre elles. Il ne décrit pas l'ensemble des traitements réalisés par l'application. Ces traitements sont présentés dans les règles métier et dans la documentation technique.

## Choix de modélisation

Le diagramme de classes a été élaboré à partir des besoins fonctionnels décrits dans le sujet de l'ECF et de son annexe.

Les classes retenues correspondent aux principales entités manipulées par l'application : les utilisateurs, les demandes de nouveau mot de passe, les menus, les plats, les commandes et les avis.

Le **Visiteur** n'est pas représenté dans le diagramme de classes, car il s'agit d'une personne sans compte : aucune information la concernant n'est enregistrée. Il apparaît seulement dans le diagramme de cas d'utilisation, pour les actions possibles sans connexion.

La gestion des comptes repose sur une classe générale **Utilisateur**, représentant les personnes disposant d'un compte dans l'application.

Les différents types d'utilisateurs sont définis par l'intermédiaire d'un **Role** associé au compte utilisateur :

- Le rôle **Client** permet à un utilisateur authentifié de consulter le catalogue, passer des commandes, suivre leur évolution et déposer un avis après une prestation.
- Le rôle **Employé** permet à un utilisateur interne de gérer le catalogue, traiter les commandes et modérer les avis.
- Le rôle **Administrateur** correspond à un utilisateur disposant de droits supplémentaires, notamment la gestion des comptes employés et la consultation des statistiques.

Cette modélisation permet de centraliser les informations communes liées aux comptes utilisateurs tout en différenciant les droits et responsabilités associés à chaque rôle.

Les relations entre les différentes classes ont été établies à partir des règles métier décrites dans le sujet ainsi que des éléments présents dans le modèle de données fourni en annexe. Lorsque certaines informations n'étaient pas explicitement précisées, les choix de modélisation ont privilégié une représentation simple, cohérente et facilement justifiable, tout en respectant les besoins fonctionnels de l'application.

## Principales classes métier

Les principales classes identifiées sont les suivantes :

- **Utilisateur**
- **Role**
- **JetonReinitialisation**
- **Menu**
- **Theme**
- **Regime**
- **Plat**
- **Commande**
- **Avis**
- **Allergene**
- **Horaire**
- **Statistique** (MongoDB)

La classe **Horaire** est conservée conformément au modèle de données fourni en annexe. Elle représente les plages horaires de l'entreprise et n'est pas associée directement aux autres entités métier dans ce modèle.

Le diagramme présente les attributs métier essentiels, dont `Utilisateur.actif`, `Utilisateur.version_session`, la classe **JetonReinitialisation**, les champs d'annulation de **Commande** et la collection MongoDB **Statistique**.

## Comptes et réinitialisation du mot de passe

### Attribut `version_session`

`version_session` est un numéro porté par le compte. Il vaut 0 tant que le mot de passe n'a pas été réinitialisé.

Lorsque la personne choisit un nouveau mot de passe, ce numéro augmente. Chaque connexion déjà ouverte a été établie avec l'ancien numéro. Si les deux numéros ne correspondent plus, cette connexion ne permet plus d'accéder aux fonctionnalités protégées. Il faut se reconnecter.

L'attribut `password` visible dans la classe **Utilisateur** est la version protégée du mot de passe. Le procédé de protection est décrit dans la documentation technique.

### Classe JetonReinitialisation

Cette classe enregistre les demandes de nouveau mot de passe. Elle ne contient pas le lien envoyé par e-mail.

| Attribut | Rôle |
| --- | --- |
| `jeton_reinitialisation_id` | Numéro de la demande |
| `empreinte_jeton` | Trace du lien, qui permet de le reconnaître sans le conserver |
| `date_creation` | Date et heure de la demande |
| `date_expiration` | Date et heure à partir desquelles le lien n'est plus acceptable |
| `date_invalidation` | Date et heure à partir desquelles le lien a été utilisé ou remplacé. Cette date peut être vide |

**Empreinte.** Le lien secret part seulement dans l'e-mail. La base conserve une empreinte : une trace calculée à partir de ce lien. L'application peut vérifier qu'il s'agit du bon lien, mais l'empreinte ne permet pas de reconstruire le lien. Si la base était lue, les liens encore valables ne s'y trouveraient pas. Le calcul de l'empreinte est décrit dans la documentation technique.

**Durée de 30 minutes.** Le lien cesse d'être acceptable 30 minutes après la demande. Une personne qui découvrirait l'e-mail plus tard ne pourrait plus s'en servir.

**Date d'invalidation vide.** Tant que le lien n'a été ni utilisé ni remplacé par une nouvelle demande, `date_invalidation` reste vide. Un jeton expiré peut conserver cette date vide : la date d'expiration suffit alors à le rendre inutilisable.

**Anciens jetons conservés.** Une nouvelle demande, ou une utilisation réussie, remplit `date_invalidation`. Le seul dépassement de la date d'expiration ne la remplit pas forcément. Les anciennes lignes ne sont pas effacées. Elles restent une trace des demandes passées. Elles ne peuvent plus servir lorsqu'elles sont invalidées ou lorsque leur date d'expiration est dépassée.

### Association avec Utilisateur

Le trait « demande » relie **Utilisateur** et **JetonReinitialisation**.

Les nombres aux extrémités se lisent ainsi :

- le `1` du côté de l'utilisateur : chaque jeton appartient à un seul compte ;
- le `0..*` du côté du jeton : un compte peut n'avoir aucune demande, ou en avoir plusieurs au fil du temps.

Un seul jeton peut être valide à un instant donné. Un jeton expiré reste inutilisable même si sa date d'invalidation est encore vide. La multiplicité `0..*` conserve l'historique des demandes. Elle ne signifie pas que plusieurs liens sont utilisables en même temps.

Le trait « demande » est une association simple, comme les autres liens de ce diagramme : un trait, un verbe et des multiplicités. Ce choix reste au niveau de la structure des données. Il ne détaille pas le cycle de vie technique des jetons, qui relève de la documentation technique.

## Principales relations identifiées

Les relations métier suivantes sont établies :

- Un **Utilisateur** possède exactement un **Role**. Un rôle peut être associé à plusieurs utilisateurs.
- Un **Utilisateur** peut demander zéro, un ou plusieurs **JetonReinitialisation**. Chaque jeton appartient à un seul utilisateur. Un seul de ces jetons peut être valide à la fois.
- Un **Utilisateur** disposant du rôle **Client** peut effectuer zéro à plusieurs **Commandes**.
- Une **Commande** est associée à un unique **Menu**.
- Un **Menu** appartient à un unique **Theme**.
- Un **Menu** est adapté à un unique **Regime**.
- Un **Menu** peut être associé à zéro, un ou plusieurs **Plat**.
- Un **Plat** peut appartenir à zéro, un ou plusieurs **Menu**.
- Un **Plat** peut être associé à zéro, un ou plusieurs **Allergene**. Un allergène peut être associé à plusieurs plats.
- Un **Utilisateur** disposant du rôle **Client** peut déposer un **Avis** uniquement après une commande terminée.
- Un **Employé** peut gérer les menus, les plats, les horaires, les commandes et modérer les avis.
- Un **Administrateur** dispose des responsabilités d'un **Employé** ainsi que de droits supplémentaires.
- Une **Commande** précise le nombre de personnes prévues pour la prestation, en fonction du **Menu** choisi.
- La classe **Statistique**, représentant les données stockées dans MongoDB, possède une dépendance logique envers la classe **Menu**, sans contrainte de clé étrangère entre les deux bases de données.

Le diagramme UML présente les attributs, les relations ainsi que les cardinalités entre les différentes classes.

## Diagramme UML

### Comment lire ce dessin

Chaque rectangle est une **classe** : une famille d'informations de même nature. Le rectangle **Menu** regroupe ainsi ce qui décrit un menu.

Un **attribut** est une information inscrite dans le rectangle. `quantite_restante`, dans **Menu**, est le nombre de prestations encore disponibles.

Une **association** est un trait entre deux rectangles. Le trait « concerne », entre **Commande** et **Menu**, indique qu'une commande porte sur un menu.

Les nombres aux bouts du trait sont les **multiplicités**. Sur ce diagramme, on lit surtout :

- `1` : exactement un. Chaque commande concerne un seul menu.
- `0..*` : zéro, un ou plusieurs. Un menu peut n'avoir encore aucune commande, ou en avoir plusieurs.

Deux autres écritures ne figurent pas sur ce dessin. Elles se lisent ainsi si on les rencontre ailleurs :

- `0..1` : zéro ou un, donc au plus un ;
- `1..*` : au moins un, sans limite supérieure. Ici, un menu peut ne proposer aucun plat, d'où `0..*` et non `1..*`.

Le trait en pointillés entre **Statistique** et **Menu** n'est pas un lien enregistré dans la même base. C'est un rappel : les statistiques concernent un menu, sans que les deux bases se contraignent l'une l'autre.

Le dessin actuel est le fichier [diagramme-classes.svg](../diagrammes/diagramme-classes.svg).

![Diagramme de classes - Vite & Gourmand](../diagrammes/diagramme-classes.svg)
