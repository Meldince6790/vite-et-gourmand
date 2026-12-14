# Règles métier

## Objectif

Ce document présente les principales règles métier de l'application **Vite & Gourmand**.

Il permet de faire le lien entre :

- les exigences du cahier des charges ;
- les choix de conception ;
- les fonctionnalités réellement développées.

Chaque règle précise son origine, son emplacement d'implémentation et son état d'avancement.

La colonne « Règle métier » dit ce que l'application autorise, interdit ou garantit. Lorsqu'une règle a besoin d'être comprise sans connaissance informatique, un encadré précise ensuite la garantie, la raison de cette règle, et le renvoi technique utile. Le fonctionnement interne (protection du mot de passe, jeton de connexion, verrous, transactions) est développé dans la documentation technique.

Dans les tableaux, **Front** désigne les pages du site, **Back** le serveur qui applique les règles, et **BDD** la base où sont enregistrées les informations de l'entreprise. **MongoDB** ne sert qu'aux statistiques. Une personne **authentifiée** est une personne connectée avec un compte.

---

# Légende

## Origine

| Valeur                | Description                                                       |
| --------------------- | ----------------------------------------------------------------- |
| 📋 Cahier des charges | Règle imposée par le sujet                                        |
| ⚙️ Conception         | Décision prise durant l'analyse du projet                         |
| 🔒 Bonne pratique     | Choix technique visant la sécurité ou la qualité du développement |

## Implémentation

| Valeur       | Description                                 |
| ------------ | ------------------------------------------- |
| Front        | Interface React                             |
| Back         | API Node.js / Express                       |
| BDD          | Base MariaDB (accès via pilote mysql2)      |
| MongoDB      | Base MongoDB utilisée pour les statistiques |
| Front + Back | Validation côté client et serveur           |

## Statut

| Valeur          | Description                          |
| --------------- | ------------------------------------ |
| ⏳ À développer | Fonctionnalité non réalisée          |
| 🧪 Testée       | Fonctionnalité développée et validée |

---

# 1. Gestion des utilisateurs

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                  |
| ------ | --------------------- | -------------- | --------- | ----------------------------------------------------------------------------- |
| RM-001 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Un visiteur peut créer un compte client.                                      |
| RM-002 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Les informations obligatoires d'inscription sont contrôlées.                  |
| RM-003 | ⚙️ Conception         | Back + BDD     | 🧪 Testée | L'adresse e-mail d'un utilisateur doit être unique.                           |
| RM-004 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | À la création d'un compte client, à la création d'un compte employé et lors du choix d'un nouveau mot de passe, le mot de passe contient au moins 12 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial. Un mot de passe trop long pour être protégé en entier est refusé. |
| RM-005 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Un utilisateur peut se connecter avec son adresse e-mail et son mot de passe. |
| RM-006 | 🔒 Bonne pratique     | Back           | 🧪 Testée | Après la connexion, l'application reconnaît la personne grâce à un jeton de session sécurisé (JWT). Le détail est dans la documentation technique. |
| RM-007 | 🔒 Bonne pratique     | Back           | 🧪 Testée | Les accès aux fonctionnalités sont contrôlés selon le rôle utilisateur.       |
| RM-064 | ⚙️ Conception         | Back           | 🧪 Testée | Une personne peut encore se connecter avec le mot de passe choisi auparavant, même s'il ne respecte pas les règles demandées pour un nouveau mot de passe. |

#### Détail de la règle RM-004

**Ce que l'application garantit.** Le mot de passe nouveau doit respecter les cinq conditions de la règle. Il est aussi refusé s'il dépasse 72 octets UTF-8. Un octet est une unité de mémoire. La plupart des lettres en occupent un. Une lettre accentuée ou certains signes peuvent en occuper plusieurs : le mot de passe peut donc être trop long avant d'atteindre un très grand nombre de caractères.

**Pourquoi.** Un mot de passe trop simple est facile à deviner. La limite de 72 octets existe parce que le procédé qui conserve le mot de passe ignore ce qui la dépasse. La fin ne serait pas vraiment protégée. L'application refuse ce cas au lieu d'enregistrer un mot de passe tronqué.

**Précision technique.** Le contrôle est fait sur les pages concernées et sur le serveur. Le procédé de conservation est décrit dans la documentation technique.

#### Détail de la règle RM-064

**Ce que l'application garantit.** La personne peut encore se connecter avec le mot de passe choisi auparavant. La connexion vérifie que le mot de passe saisi correspond à la version protégée conservée pour ce compte. Elle ne contrôle pas à nouveau la longueur ni les types de caractères.

**Pourquoi.** Le renforcement des règles ne doit pas bloquer les comptes déjà créés. Les nouvelles exigences s'appliquent quand un mot de passe est créé ou remplacé, notamment lors d'une réinitialisation (RM-004).

---

# 2. Gestion des rôles et autorisations

| ID     | Origine           | Implémentation | Statut    | Règle métier                                                                                 |
| ------ | ----------------- | -------------- | --------- | -------------------------------------------------------------------------------------------- |
| RM-008 | ⚙️ Conception     | BDD            | 🧪 Testée | Les utilisateurs possèdent un rôle : Client, Employé ou Administrateur.                      |
| RM-009 | 🔒 Bonne pratique | Back           | 🧪 Testée | Les routes protégées nécessitent une authentification valide.                                |
| RM-010 | 🔒 Bonne pratique | Back           | 🧪 Testée | Un client ne peut pas accéder aux fonctionnalités réservées aux employés ou administrateurs. |
| RM-011 | 🔒 Bonne pratique | Back           | 🧪 Testée | Un employé ne peut pas accéder aux fonctionnalités réservées aux administrateurs.            |
| RM-072 | ⚙️ Conception     | Back           | 🧪 Testée | L'administrateur peut créer un compte employé, puis activer ou désactiver un compte employé. Il ne peut pas créer un autre administrateur, ni changer le rôle d'un compte existant. |

#### Détail de la règle RM-072

**Ce que l'application garantit.** Le compte créé par l'administrateur est toujours un compte employé. Seul un compte employé peut être activé ou désactivé depuis cet écran. Le rôle d'un compte (client, employé ou administrateur) n'est pas modifiable dans l'application.

**Pourquoi.** La direction ajoute ou retire l'accès du personnel sans pouvoir multiplier les comptes de direction ni transformer un client en employé depuis l'écran.

---

# 3. Gestion des menus

## Consultation

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                                                                          |
| ------ | --------------------- | -------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| RM-012 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Les visiteurs peuvent consulter les menus disponibles.                                                                                |
| RM-013 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Le détail d'un menu affiche l'ensemble des informations nécessaires à sa consultation.                                                |
| RM-014 | ⚙️ Conception         | Back + BDD     | 🧪 Testée | Les menus sont récupérés depuis la base MariaDB.                                                                                      |
| RM-061 | ⚙️ Conception         | Front          | 🧪 Testée | Le catalogue public peut être filtré côté interface selon le thème, le régime alimentaire, le prix maximum et le nombre de personnes. |
| RM-062 | ⚙️ Conception         | Front          | 🧪 Testée | Plusieurs filtres actifs se combinent avec une logique ET.                                                                            |
| RM-063 | ⚙️ Conception         | Front          | 🧪 Testée | L'action « Réinitialiser » restaure l'ensemble du catalogue et affiche un message lorsqu'aucun résultat ne correspond aux critères.   |

#### Détail de la règle RM-013

Le détail d'un menu affiche :

- le titre ;
- la description ;
- le thème ;
- le régime alimentaire ;
- le prix par personne ;
- le nombre minimum de personnes ;
- la quantité restante ;
- les conditions du menu ;
- les plats associés ;
- les allergènes des plats ;
- l'information relative à la remise de 10 % lorsque le seuil applicable est atteint.

## Gestion

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                                |
| ------ | --------------------- | -------------- | --------- | ------------------------------------------------------------------------------------------- |
| RM-015 | 📋 Cahier des charges | Back           | 🧪 Testée | Seul un employé ou un administrateur authentifié peut créer, modifier ou supprimer un menu. |
| RM-016 | ⚙️ Conception         | Front + Back   | 🧪 Testée | Les données obligatoires d'un menu sont contrôlées avant enregistrement.                    |
| RM-017 | ⚙️ Conception         | Back + BDD     | 🧪 Testée | Les associations entre menus, plats, thèmes et régimes respectent l'intégrité des données.  |

---

# 4. Gestion des plats et associations

| ID     | Origine               | Implémentation     | Statut    | Règle métier                                                                                                        |
| ------ | --------------------- | ------------------ | --------- | ------------------------------------------------------------------------------------------------------------------- |
| RM-018 | 📋 Cahier des charges | Front + Back       | 🧪 Testée | Les plats associés à un menu sont visibles lors de sa consultation.                                                 |
| RM-019 | ⚙️ Conception         | BDD                | 🧪 Testée | Un plat peut appartenir à plusieurs menus grâce aux tables d'association.                                           |
| RM-020 | ⚙️ Conception         | Front + Back + BDD | 🧪 Testée | Les allergènes sont gérés par association entre plats et allergènes et sont affichés dans le détail public du menu. |
| RM-021 | 📋 Cahier des charges | Back               | 🧪 Testée | La gestion des plats est réservée aux utilisateurs autorisés.                                                       |

---

# 5. Gestion des commandes

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                                                                                                                                                |
| ------ | --------------------- | -------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RM-022 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Seul un client authentifié peut créer une commande.                                                                                                                                                         |
| RM-023 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Une commande doit être associée à un menu existant.                                                                                                                                                         |
| RM-024 | ⚙️ Conception         | Back           | 🧪 Testée | Le serveur calcule automatiquement les montants d'une commande (prix du menu, remise éventuelle, frais de livraison et total).                                                                              |
| RM-025 | 📋 Cahier des charges | Back           | 🧪 Testée | Livraison gratuite dans la commune de Bordeaux ; hors Bordeaux, frais = `5 + 0,59 × distance_km` (distance routière depuis le siège, calculée côté serveur). Adresse introuvable ou service indisponible : erreur explicite, jamais 0 € par défaut. |
| RM-026 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Un employé peut consulter et traiter les commandes clients (suivi des statuts et annulation).                                                                                                               |
| RM-041 | ⚙️ Conception         | Back + BDD     | 🧪 Testée | Une commande créée démarre au statut « En attente ». Les statuts autorisés sont : En attente, Acceptée, En préparation, En cours de livraison, Livrée, En attente du retour de matériel, Terminée, Annulée. |
| RM-042 | ⚙️ Conception         | Back + BDD     | 🧪 Testée | La création et la modification de quantité d'une commande vérifient le stock du menu et le mettent à jour dans une transaction MariaDB.                                                                     |
| RM-043 | ⚙️ Conception         | Back + BDD     | 🧪 Testée | L'annulation d'une commande restaure le stock du menu concerné.                                                                                                                                             |
| RM-044 | ⚙️ Conception         | Front + Back   | 🧪 Testée | Un client peut modifier ou annuler sa commande uniquement lorsqu'elle est au statut « En attente ».                                                                                                         |
| RM-045 | ⚙️ Conception         | Front + Back   | 🧪 Testée | Un employé peut annuler une commande non déjà annulée en renseignant un motif et un mode de contact (Téléphone ou Mail).                                                                                    |
| RM-046 | ⚙️ Conception         | Back           | 🧪 Testée | Une remise de 10 % est appliquée sur le prix du menu lorsque le nombre de personnes est supérieur ou égal au minimum du menu + 5.                                                                           |
| RM-047 | ⚙️ Conception         | Back           | 🧪 Testée | Le prix total d'une commande correspond à la somme du prix du menu (après remise éventuelle) et des frais de livraison.                                                                                     |
| RM-048 | ⚙️ Conception         | Back           | 🧪 Testée | Un e-mail de confirmation est envoyé après la création réussie d'une commande ; un e-mail d'annulation est envoyé après annulation.                                                                         |

#### Lecture de la règle RM-025

À Bordeaux, la livraison ne coûte rien. Ailleurs, le prix est de 5 € plus 0,59 € par kilomètre de route depuis le siège du traiteur. La distance est calculée par le serveur, à l'aide d'un service d'itinéraire. Si l'adresse est introuvable ou si ce service ne répond pas, la commande n'est pas enregistrée avec des frais à 0 € : un message d'erreur est affiché. Les montants envoyés par la page ne sont pas repris tels quels.

---

# 6. Gestion des statistiques MongoDB

| ID     | Origine               | Implémentation         | Statut    | Règle métier                                                                             |
| ------ | --------------------- | ---------------------- | --------- | ---------------------------------------------------------------------------------------- |
| RM-027 | 📋 Cahier des charges | Back + MongoDB         | 🧪 Testée | Les données statistiques nécessaires aux analyses sont enregistrées dans MongoDB.        |
| RM-028 | ⚙️ Conception         | Back + MongoDB         | 🧪 Testée | `nombre_commandes` : +1 à la création, −1 à l'annulation (hors Annulée). `chiffre_affaires` : uniquement si statut ∈ { Livrée, En attente du retour de matériel, Terminée } — +CA à l'entrée dans ces statuts, −CA à la sortie / annulation si déjà réglée ; modification tarifaire : delta CA seulement si déjà réglée. |
| RM-029 | 📋 Cahier des charges | Back + MongoDB         | 🧪 Testée | Le nombre de commandes par menu peut être calculé.                                       |
| RM-030 | 📋 Cahier des charges | Front + Back + MongoDB | 🧪 Testée | Les statistiques peuvent être affichées sous forme graphique pour l'administrateur.      |
| RM-031 | 📋 Cahier des charges | Front + Back + MongoDB | 🧪 Testée | L'administrateur peut comparer les performances des menus.                               |

#### Lecture des règles RM-028 et RM-036

Le nombre de commandes augmente lorsqu'une commande est créée, et diminue si elle est annulée. Le chiffre d'affaires n'entre dans les statistiques que lorsque la commande est livrée, en attente du retour de matériel, ou terminée. Il est ajouté à l'entrée dans l'un de ces statuts, retiré à la sortie, et ajusté si le montant change alors que la commande est déjà comptée. Une opération de recalcul peut reconstruire ces totaux à partir des commandes enregistrées. Ces chiffres suivent l'avancement des commandes. Ils ne prouvent pas un encaissement bancaire.

---

# 7. Gestion du chiffre d'affaires

| ID     | Origine               | Implémentation         | Statut    | Règle métier                                                                                                        |
| ------ | --------------------- | ---------------------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| RM-032 | 📋 Cahier des charges | Back + MongoDB         | 🧪 Testée | Le chiffre d'affaires généré par les menus peut être calculé.                                                       |
| RM-033 | 📋 Cahier des charges | Front + Back + MongoDB | 🧪 Testée | L'administrateur peut consulter le chiffre d'affaires sous forme graphique.                                         |
| RM-034 | 📋 Cahier des charges | Front + Back + MongoDB | 🧪 Testée | Le chiffre d'affaires peut être filtré par menu.                                                                    |
| RM-035 | 📋 Cahier des charges | Front + Back + MongoDB | 🧪 Testée | Le chiffre d'affaires peut être filtré sur une période donnée.                                                      |
| RM-036 | ⚙️ Conception         | Back + MongoDB         | 🧪 Testée | Le CA Mongo (`prix_menu + prix_livraison`) ne compte que les commandes réputées réglées à la livraison (statuts Livrée / retour matériel / Terminée). Le volume (`nombre_commandes`) reste distinct. Un `stats:resync` recalcule les deux indicateurs selon la même règle. |

#### Lecture des règles RM-034 et RM-035

Le filtre de calcul porte sur le mois de la date de commande. Sans période, tous les mois sont inclus. Avec une période, les deux bornes sont obligatoires, au format strict AAAA-MM, sans espace, et elles sont inclusives : le mois de début peut être identique au mois de fin. Une seule borne, un mois inexistant, un format incorrect ou un début postérieur à la fin est refusé, côté page et côté serveur. Les seuls paramètres acceptés sont `menu_id`, `periode_debut` et `periode_fin`. Un nom inattendu, y compris une clé avec des crochets, ou une valeur répétée est refusé. L'identifiant de menu est un entier strictement positif, sans perte de précision, au plus égal à 2147483647. L'absence de statistique répond par une liste vide. Une statistique dont le chiffre d'affaires vaut 0 € reste affichée. Le total annuel et les graphiques ne dépendent pas de ce filtre.

---

# 8. Sécurité et validation

| ID     | Origine           | Implémentation | Statut    | Règle métier                                                      |
| ------ | ----------------- | -------------- | --------- | ----------------------------------------------------------------- |
| RM-037 | 🔒 Bonne pratique | Back           | 🧪 Testée | Toutes les opérations sensibles nécessitent une authentification. |
| RM-038 | 🔒 Bonne pratique | Back           | 🧪 Testée | Les permissions sont vérifiées avant chaque action protégée.      |
| RM-039 | 🔒 Bonne pratique | Back           | 🧪 Testée | Les erreurs serveur ne retournent pas d'informations sensibles.   |
| RM-040 | 🔒 Bonne pratique | Back           | 🧪 Testée | Les données reçues par l'API sont contrôlées avant traitement.    |

---

# 9. Gestion des avis clients

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                                                                                                |
| ------ | --------------------- | -------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RM-049 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Un client peut déposer un avis uniquement s'il possède au moins une commande au statut « Terminée ».                                                        |
| RM-050 | ⚙️ Conception         | Front + Back   | 🧪 Testée | La note d'un avis est un entier compris entre 1 et 5 ; le commentaire est obligatoire et limité à 500 caractères.                                           |
| RM-051 | ⚙️ Conception         | Back           | 🧪 Testée | Tout nouvel avis est créé au statut « En attente », indépendamment de la valeur éventuelle fournie par le client.                                           |
| RM-052 | ⚙️ Conception         | Back           | 🧪 Testée | Un client ne peut pas déposer un nouvel avis s'il possède déjà un avis « En attente » ou « Validé » ; un nouvel avis est possible après un avis « Refusé ». |
| RM-053 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Un employé peut modérer les avis (validation ou refus) ; seuls les avis « Validé » sont affichés sur la page d'accueil.                                     |

---

# 10. Contact et e-mails automatiques

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                                                                                |
| ------ | --------------------- | -------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| RM-054 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Un visiteur peut envoyer un message via le formulaire de contact (nom, e-mail et message obligatoires).                                     |
| RM-055 | ⚙️ Conception         | Back           | 🧪 Testée | L'envoi du message de contact vers l'adresse configurée est bloquant ; l'accusé de réception au visiteur est tenté sans bloquer la réponse. |
| RM-056 | ⚙️ Conception         | Back           | 🧪 Testée | Un e-mail de bienvenue est envoyé après l'inscription d'un client (envoi non bloquant).                                                     |
| RM-057 | ⚙️ Conception         | Back           | 🧪 Testée | Les e-mails automatiques sont envoyés par un service dédié : contact, accusé de réception, bienvenue, confirmation et annulation de commande, lien de nouveau mot de passe, confirmation du changement de mot de passe. |

#### Lecture de la règle RM-057

Deux modes existent. Le mode journal (`log`) inscrit l'e-mail dans les traces du serveur, sans l'envoyer sur internet. C'est le mode utilisé en local. Le mode Resend envoie réellement le message lorsque la clé du service est configurée. Il n'existe pas d'e-mail pour les autres changements de statut d'une commande, ni lors de la création d'un compte employé.

---

# 11. Horaires et informations légales

| ID     | Origine               | Implémentation | Statut    | Règle métier                                                                                         |
| ------ | --------------------- | -------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| RM-058 | 📋 Cahier des charges | Front + Back   | 🧪 Testée | Les horaires d'ouverture sont consultables publiquement et affichés dans le pied de page.            |
| RM-059 | ⚙️ Conception         | Front + Back   | 🧪 Testée | Un employé peut gérer les horaires d'ouverture.                                                      |
| RM-060 | 📋 Cahier des charges | Front          | 🧪 Testée | Les pages Mentions légales et Conditions générales de vente sont accessibles depuis le pied de page. |

---

# 12. Réinitialisation du mot de passe

La réinitialisation permet à une personne qui possède déjà un compte de choisir un nouveau mot de passe si elle l'a oublié. Le nouveau mot de passe suit la règle RM-004.

| ID     | Origine           | Implémentation | Statut    | Règle métier                                                                                                                                 |
| ------ | ----------------- | -------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| RM-065 | ⚙️ Conception     | Front + Back   | 🧪 Testée | Un client, un employé ou un administrateur peut demander un nouveau mot de passe depuis la page de connexion, sans être déjà connecté.       |
| RM-066 | 🔒 Bonne pratique | Back           | 🧪 Testée | Le lien n'est envoyé que si le compte existe et n'est pas désactivé. Pour une adresse e-mail correctement écrite, le message affiché est le même dans tous les cas. |
| RM-067 | ⚙️ Conception     | Back + BDD     | 🧪 Testée | Le lien reste valable 30 minutes, ne sert qu'une fois, et une nouvelle demande rend les liens précédents inutilisables.                     |
| RM-068 | 🔒 Bonne pratique | Back           | 🧪 Testée | Le nombre de demandes de lien et le nombre d'essais du nouveau mot de passe sont limités.                                                    |
| RM-069 | 🔒 Bonne pratique | Back           | 🧪 Testée | Après le changement de mot de passe, les connexions déjà ouvertes avec ce compte ne fonctionnent plus. Il faut se reconnecter.              |
| RM-070 | ⚙️ Conception     | Back           | 🧪 Testée | Un e-mail confirme le changement de mot de passe. Si cet envoi échoue, le nouveau mot de passe reste enregistré.                             |
| RM-071 | 🔒 Bonne pratique | Back + BDD     | 🧪 Testée | Deux demandes ou deux utilisations de lien en même temps, pour le même compte, sont traitées l'une après l'autre.                            |

#### Détail de la règle RM-066

**Ce que l'application garantit.** Aucun lien n'est envoyé pour une adresse inconnue ou pour un compte désactivé. Le message de confirmation reste identique, afin de ne pas indiquer si un compte existe. Une adresse qui n'a pas la forme d'un e-mail est refusée par un message d'erreur distinct.

**Pourquoi.** Empêcher de découvrir les adresses inscrites, tout en signalant une saisie inutilisable.

#### Détail de la règle RM-068

**Ce que l'application garantit.**

- 5 demandes de lien en 15 minutes depuis la même adresse réseau ;
- 3 demandes par heure pour la même adresse e-mail, y compris lorsqu'aucun compte ne correspond ;
- 10 essais pour choisir le nouveau mot de passe en 15 minutes, depuis la même adresse IP.

L'adresse IP identifie la connexion internet utilisée. La limite de 5 demandes et celle de 10 essais s'appliquent chacune par adresse IP. La limite par adresse e-mail s'applique aussi aux adresses inconnues, pour ne pas révéler si un compte existe.

**Pourquoi.** Ralentir les essais répétés, automatiques ou non.

#### Détail de la règle RM-069

**Ce que l'application garantit.** Dès que le nouveau mot de passe est enregistré, une connexion ouverte auparavant avec ce compte n'est plus acceptée.

**Pourquoi.** Une personne qui disposait encore de l'ancienne connexion ne doit plus pouvoir agir après le changement.

**Précision technique.** Le serveur compare un numéro de version de la connexion avec celui du compte. Le mécanisme est décrit dans la documentation technique.

#### Détail de la règle RM-071

**Ce que l'application garantit.** Pour un même compte, une nouvelle demande ne peut pas laisser un ancien lien utilisable, et deux changements de mot de passe ne peuvent pas être appliqués en parallèle.

**Pourquoi.** Éviter deux liens valides en même temps, ou deux résultats contradictoires.

**Précision technique.** Le serveur traite ces opérations l'une après l'autre grâce à des verrous. Leur mise en œuvre est décrite dans la documentation technique.

---

# Bilan

Les fonctionnalités principales développées et validées concernent :

- l'architecture API Node.js / Express ;
- la connexion MariaDB et l'environnement Docker Compose local ;
- la gestion des menus, plats et associations ;
- le catalogue public filtrable et le détail enrichi des menus (stock, conditions, allergènes, information de remise) ;
- l'inscription client et l'authentification par jeton de session ;
- la politique de mot de passe à la création et au remplacement, sans bloquer la connexion d'un ancien mot de passe encore valide (RM-004, RM-064) ;
- la réinitialisation du mot de passe pour les clients, les employés et les administrateurs (RM-065 à RM-071) ;
- la gestion des rôles, la création et la désactivation des comptes employés (RM-072) ;
- la gestion complète des commandes (stock, statuts, annulations, calculs tarifaires) ;
- l'envoi des e-mails automatiques (contact, bienvenue, confirmation et annulation de commande, lien de nouveau mot de passe, confirmation du changement de mot de passe) ;
- le dépôt et la modération des avis clients ;
- l'affichage des horaires et des pages légales (mentions, CGV) ;
- l'intégration MongoDB ;
- les statistiques administrateur : volume hors annulées ; chiffre d'affaires uniquement pour Livrée / retour matériel / Terminée (`prix_menu + prix_livraison`), avec resynchronisation possible (`stats:resync`) ;
- les graphiques et les filtres par menu et période.

La préproduction locale est en place (Docker Compose, Nginx, MariaDB, MongoDB, variables d'environnement et tests de déploiement local). Le 14 décembre 2026, le site public est en ligne en HTTPS à l'adresse https://viteetgourmand.ooguy.com. Le détail est dans `docs/livrables/deploiement-production.md`. Les évolutions restantes concernent l'industrialisation : CI/CD, supervision et sauvegardes automatiques.
