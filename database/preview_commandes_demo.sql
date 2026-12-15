-- =============================================================================
-- PREVIEW (lecture seule) — 3 commandes de démonstration (004 / 005 / 006)
-- =============================================================================
-- Aucune écriture. À exécuter avant insert_commandes_demo.sql.
-- La conformité et la décision sont calculées une seule fois, avec les mêmes
-- champs que l'insertion, y compris les NULL. Les sections suivantes les
-- réutilisent. Les comparaisons utilisent <=> : un NULL n'est pas égal à 0.
-- Ne pas afficher d'e-mail, de téléphone, de mot de passe ni d'adresse du compte.
-- Les adresses ci-dessous sont celles des livraisons de démonstration.
-- =============================================================================

SET NAMES utf8mb4;

START TRANSACTION READ ONLY;

SELECT '=== A. Commandes actuelles ===' AS section;
SELECT
  c.commande_id,
  c.numero_commande,
  c.statut,
  c.menu_id,
  m.titre AS menu,
  c.utilisateur_id,
  c.nombre_personne,
  c.prix_menu,
  c.prix_livraison,
  c.distance_km,
  c.date_commande,
  c.date_prestation,
  c.heure_livraison,
  c.pret_materiel,
  c.restitution_materiel,
  c.mode_contact_annulation,
  c.date_annulation
FROM commande AS c
INNER JOIN menu AS m ON m.menu_id = c.menu_id
ORDER BY c.commande_id;

SELECT '=== B. Commandes historiques ===' AS section;
SELECT
  c.numero_commande,
  c.statut,
  c.menu_id,
  m.titre,
  CASE
    WHEN c.numero_commande = 'CMD-2026-001'
         AND c.menu_id = 1 AND c.statut = 'Terminée' THEN 'OK'
    WHEN c.numero_commande = 'CMD-2026-002'
         AND c.menu_id = 2 AND c.statut = 'En préparation' THEN 'OK'
    WHEN c.numero_commande = 'CMD-2026-003'
         AND c.menu_id = 3 AND c.statut = 'Annulée' THEN 'OK'
    ELSE 'ECART'
  END AS controle
FROM commande AS c
INNER JOIN menu AS m ON m.menu_id = c.menu_id
WHERE c.numero_commande IN ('CMD-2026-001', 'CMD-2026-002', 'CMD-2026-003')
ORDER BY c.numero_commande;

SELECT '=== C. Client cible (sans donnée personnelle) ===' AS section;
SELECT
  utilisateur_id,
  role_id,
  actif,
  CASE
    WHEN utilisateur_id IS NULL THEN 'absent'
    WHEN actif <> 1 THEN 'inactif'
    WHEN role_id <> 1 THEN 'role_incompatible'
    ELSE 'OK'
  END AS controle
FROM (
  SELECT 3 AS utilisateur_attendu
) AS attendu
LEFT JOIN utilisateur
  ON utilisateur.utilisateur_id = attendu.utilisateur_attendu;

SELECT '=== D. Menus cibles 4 / 7 / 8 ===' AS section;
SELECT
  attendu.menu_id AS menu_id_attendu,
  attendu.titre AS titre_attendu,
  m.menu_id,
  m.titre,
  m.prix_par_personne,
  m.nombre_personne_minimum,
  m.quantite_restante,
  CASE
    WHEN m.menu_id IS NULL THEN 'absent'
    WHEN m.titre <> attendu.titre THEN 'titre_incompatible'
    WHEN (
      SELECT COUNT(*)
      FROM menu AS autre
      WHERE autre.titre = attendu.titre AND autre.menu_id <> attendu.menu_id
    ) > 0 THEN 'ambigu'
    ELSE 'OK'
  END AS controle
FROM (
  SELECT 4 AS menu_id, 'Menu Cocktail Dinatoire' AS titre
  UNION ALL SELECT 7, 'Menu Estival Méditerranéen'
  UNION ALL SELECT 8, 'Menu Brunch Festif'
) AS attendu
LEFT JOIN menu AS m ON m.menu_id = attendu.menu_id
ORDER BY attendu.menu_id;

SELECT COUNT(*) INTO @dup
FROM (
  SELECT numero_commande
  FROM commande
  GROUP BY numero_commande
  HAVING COUNT(*) > 1
) AS doublons;

SELECT COUNT(*) INTO @hors
FROM commande
WHERE numero_commande NOT IN (
  'CMD-2026-001', 'CMD-2026-002', 'CMD-2026-003',
  'CMD-2026-004', 'CMD-2026-005', 'CMD-2026-006'
);

SELECT COUNT(*) INTO @hist_ok
FROM commande
WHERE
  (numero_commande = 'CMD-2026-001' AND menu_id = 1 AND statut = 'Terminée'
    AND utilisateur_id = 3 AND nombre_personne = 25 AND prix_menu = 787)
  OR (numero_commande = 'CMD-2026-002' AND menu_id = 2 AND statut = 'En préparation'
    AND utilisateur_id = 3 AND nombre_personne = 15 AND prix_menu = 480)
  OR (numero_commande = 'CMD-2026-003' AND menu_id = 3 AND statut = 'Annulée'
    AND utilisateur_id = 3 AND nombre_personne = 30 AND prix_menu = 1350);

SELECT COUNT(*), COALESCE(MAX(actif), -1), COALESCE(MAX(role_id), -1)
INTO @client_n, @client_actif, @client_role
FROM utilisateur
WHERE utilisateur_id = 3;

SELECT COUNT(*) INTO @ambigu
FROM menu
WHERE (titre = 'Menu Cocktail Dinatoire' AND menu_id <> 4)
   OR (titre = 'Menu Estival Méditerranéen' AND menu_id <> 7)
   OR (titre = 'Menu Brunch Festif' AND menu_id <> 8);

SELECT COUNT(*) INTO @menus_ok
FROM menu
WHERE (menu_id = 4 AND titre = 'Menu Cocktail Dinatoire'
    AND nombre_personne_minimum = 15 AND prix_par_personne = 38
    AND conditions LIKE '%15 personnes%')
   OR (menu_id = 7 AND titre = 'Menu Estival Méditerranéen'
    AND nombre_personne_minimum = 12 AND prix_par_personne = 39
    AND conditions LIKE '%4 jours%')
   OR (menu_id = 8 AND titre = 'Menu Brunch Festif'
    AND nombre_personne_minimum = 15 AND prix_par_personne = 31
    AND conditions LIKE '%week-end%' AND conditions LIKE '%3 jours%');

SELECT
  ROUND(m4.prix_par_personne * 20 * IF(20 >= m4.nombre_personne_minimum + 5, 0.9, 1), 2),
  ROUND(m7.prix_par_personne * 18 * IF(18 >= m7.nombre_personne_minimum + 5, 0.9, 1), 2),
  ROUND(m8.prix_par_personne * 25 * IF(25 >= m8.nombre_personne_minimum + 5, 0.9, 1), 2),
  m4.quantite_restante,
  m7.quantite_restante,
  m8.quantite_restante
INTO @prix_004, @prix_005, @prix_006, @stock_4, @stock_7, @stock_8
FROM (SELECT 1 AS ancre) AS ancre
LEFT JOIN menu AS m4
  ON m4.menu_id = 4 AND m4.titre = 'Menu Cocktail Dinatoire'
LEFT JOIN menu AS m7
  ON m7.menu_id = 7 AND m7.titre = 'Menu Estival Méditerranéen'
LEFT JOIN menu AS m8
  ON m8.menu_id = 8 AND m8.titre = 'Menu Brunch Festif';

SELECT
  COALESCE(SUM(
    numero_commande = 'CMD-2026-004'
    AND menu_id <=> 4
    AND (SELECT titre FROM menu WHERE menu.menu_id = commande.menu_id) <=> 'Menu Cocktail Dinatoire'
    AND utilisateur_id <=> 3
    AND statut <=> 'Acceptée'
    AND nombre_personne <=> 20
    AND ROUND(prix_menu, 2) <=> 684.00
    AND prix_livraison <=> 0.00
    AND distance_km <=> 0.00
    AND date_commande <=> '2026-09-02'
    AND date_prestation <=> '2026-09-20'
    AND heure_livraison <=> '12:30'
    AND adresse_livraison <=> '12 rue Sainte-Catherine, 33000 Bordeaux'
    AND pret_materiel <=> 0
    AND restitution_materiel <=> 0
    AND informations_complementaires <=> 'Démonstration — cocktail dînatoire'
    AND mode_contact_annulation <=> NULL
    AND motif_annulation <=> NULL
    AND date_annulation <=> NULL
  ), 0),
  COALESCE(SUM(numero_commande = 'CMD-2026-004'), 0),
  COALESCE(SUM(
    numero_commande = 'CMD-2026-005'
    AND menu_id <=> 7
    AND (SELECT titre FROM menu WHERE menu.menu_id = commande.menu_id) <=> 'Menu Estival Méditerranéen'
    AND utilisateur_id <=> 3
    AND statut <=> 'En préparation'
    AND nombre_personne <=> 18
    AND ROUND(prix_menu, 2) <=> 631.80
    AND prix_livraison <=> 0.00
    AND distance_km <=> 0.00
    AND date_commande <=> '2026-09-08'
    AND date_prestation <=> '2026-09-28'
    AND heure_livraison <=> '19:00'
    AND adresse_livraison <=> '45 cours de l''Intendance, 33000 Bordeaux'
    AND pret_materiel <=> 0
    AND restitution_materiel <=> 0
    AND informations_complementaires <=> 'Démonstration — estival méditerranéen'
    AND mode_contact_annulation <=> NULL
    AND motif_annulation <=> NULL
    AND date_annulation <=> NULL
  ), 0),
  COALESCE(SUM(numero_commande = 'CMD-2026-005'), 0),
  COALESCE(SUM(
    numero_commande = 'CMD-2026-006'
    AND menu_id <=> 8
    AND (SELECT titre FROM menu WHERE menu.menu_id = commande.menu_id) <=> 'Menu Brunch Festif'
    AND utilisateur_id <=> 3
    AND statut <=> 'Terminée'
    AND nombre_personne <=> 25
    AND ROUND(prix_menu, 2) <=> 697.50
    AND prix_livraison <=> 0.00
    AND distance_km <=> 0.00
    AND date_commande <=> '2026-09-12'
    AND date_prestation <=> '2026-10-04'
    AND heure_livraison <=> '11:00'
    AND adresse_livraison <=> '1 place de la Bourse, 33000 Bordeaux'
    AND pret_materiel <=> 1
    AND restitution_materiel <=> 1
    AND informations_complementaires <=> 'Démonstration — brunch festif'
    AND mode_contact_annulation <=> NULL
    AND motif_annulation <=> NULL
    AND date_annulation <=> NULL
  ), 0),
  COALESCE(SUM(numero_commande = 'CMD-2026-006'), 0)
INTO @ok_004, @n_004, @ok_005, @n_005, @ok_006, @n_006
FROM commande
WHERE numero_commande IN ('CMD-2026-004', 'CMD-2026-005', 'CMD-2026-006');

SET @incompat = (@n_004 = 1 AND @ok_004 <> 1)
  + (@n_005 = 1 AND @ok_005 <> 1)
  + (@n_006 = 1 AND @ok_006 <> 1);
SET @absentes = (@n_004 = 0) + (@n_005 = 0) + (@n_006 = 0);
SET @conformes = (@ok_004 = 1) + (@ok_005 = 1) + (@ok_006 = 1);
SET @brunch_weekend = DAYOFWEEK('2026-10-04') IN (1, 7);
SET @delai_ok = DATEDIFF('2026-10-04', '2026-09-12') >= 3
  AND DATEDIFF('2026-09-28', '2026-09-08') >= 4;
SET @prix_ok = ROUND(@prix_004, 2) = 684.00
  AND ROUND(@prix_005, 2) = 631.80
  AND ROUND(@prix_006, 2) = 697.50;
SET @stock_ok = @stock_4 >= 20 AND @stock_7 >= 18 AND @stock_8 >= 25;

SET @decision = CASE
  WHEN @dup > 0 THEN 'refus_doublon'
  WHEN @hors > 0 THEN 'refus_hors_perimetre'
  WHEN @hist_ok <> 3 THEN 'refus_historiques'
  WHEN @client_n <> 1 THEN 'refus_client_absent'
  WHEN @client_actif <> 1 THEN 'refus_client_inactif'
  WHEN @client_role <> 1 THEN 'refus_client_role'
  WHEN @ambigu > 0 THEN 'refus_catalogue_ambigu'
  WHEN @menus_ok <> 3 THEN 'refus_catalogue_incompatible'
  WHEN @brunch_weekend <> 1 THEN 'refus_brunch_hors_week_end'
  WHEN @delai_ok <> 1 THEN 'refus_delai'
  WHEN @prix_ok <> 1 THEN 'refus_prix'
  WHEN @incompat > 0 THEN 'refus_reference_incompatible'
  WHEN @conformes = 3 AND @absentes = 0 THEN 'deja_presentes'
  WHEN @conformes = 0 AND @absentes = 3 AND @stock_ok = 1 THEN 'insertion_possible'
  WHEN @conformes = 0 AND @absentes = 3 THEN 'refus_stock'
  ELSE 'refus_jeu_partiel'
END;

SELECT '=== E. Références cibles ===' AS section;
SELECT
  ref.numero_commande,
  CASE ref.numero_commande
    WHEN 'CMD-2026-004' THEN
      CASE
        WHEN @n_004 = 0 THEN 'absente'
        WHEN @n_004 > 1 THEN 'doublon'
        WHEN @ok_004 = 1 THEN 'conforme'
        ELSE 'incompatible'
      END
    WHEN 'CMD-2026-005' THEN
      CASE
        WHEN @n_005 = 0 THEN 'absente'
        WHEN @n_005 > 1 THEN 'doublon'
        WHEN @ok_005 = 1 THEN 'conforme'
        ELSE 'incompatible'
      END
    ELSE
      CASE
        WHEN @n_006 = 0 THEN 'absente'
        WHEN @n_006 > 1 THEN 'doublon'
        WHEN @ok_006 = 1 THEN 'conforme'
        ELSE 'incompatible'
      END
  END AS disponibilite
FROM (
  SELECT 'CMD-2026-004' AS numero_commande
  UNION ALL SELECT 'CMD-2026-005'
  UNION ALL SELECT 'CMD-2026-006'
) AS ref
ORDER BY ref.numero_commande;

SELECT '=== F. Proposition (valeurs prévues — non insérées) ===' AS section;
SELECT * FROM (
  SELECT
    'CMD-2026-004' AS numero_commande,
    4 AS menu_id,
    'Menu Cocktail Dinatoire' AS menu,
    3 AS utilisateur_id,
    20 AS nombre_personne,
    684.00 AS prix_menu,
    0.00 AS prix_livraison,
    0.00 AS distance_km,
    'Acceptée' AS statut,
    '2026-09-02' AS date_commande,
    '2026-09-20' AS date_prestation,
    '12:30' AS heure_livraison,
    '12 rue Sainte-Catherine, 33000 Bordeaux' AS adresse_livraison,
    'Démonstration — cocktail dînatoire' AS informations_complementaires,
    NULL AS mode_contact_annulation,
    NULL AS motif_annulation,
    NULL AS date_annulation
  UNION ALL
  SELECT
    'CMD-2026-005', 7, 'Menu Estival Méditerranéen', 3,
    18, 631.80, 0.00, 0.00, 'En préparation',
    '2026-09-08', '2026-09-28', '19:00',
    '45 cours de l''Intendance, 33000 Bordeaux',
    'Démonstration — estival méditerranéen',
    NULL, NULL, NULL
  UNION ALL
  SELECT
    'CMD-2026-006', 8, 'Menu Brunch Festif', 3,
    25, 697.50, 0.00, 0.00, 'Terminée',
    '2026-09-12', '2026-10-04', '11:00',
    '1 place de la Bourse, 33000 Bordeaux',
    'Démonstration — brunch festif',
    NULL, NULL, NULL
) AS proposal
ORDER BY numero_commande;

SELECT '=== G. Stocks prévisionnels ===' AS section;
SELECT
  attendu.menu_id,
  m.titre,
  m.quantite_restante AS stock_actuel,
  attendu.numero_commande,
  attendu.decrement,
  CASE
    WHEN m.menu_id IS NULL THEN NULL
    WHEN @decision = 'insertion_possible' AND m.quantite_restante >= attendu.decrement
      THEN m.quantite_restante - attendu.decrement
    ELSE m.quantite_restante
  END AS stock_previsionnel,
  CASE
    WHEN m.menu_id IS NULL THEN 'menu absent — aucune modification'
    WHEN @decision = 'insertion_possible' THEN 'decrement prevu'
    WHEN @decision = 'deja_presentes' THEN 'aucun decremente supplementaire'
    ELSE 'aucune modification'
  END AS effet,
  @decision AS decision
FROM (
  SELECT 4 AS menu_id, 'CMD-2026-004' AS numero_commande, 20 AS decrement
  UNION ALL SELECT 7, 'CMD-2026-005', 18
  UNION ALL SELECT 8, 'CMD-2026-006', 25
) AS attendu
LEFT JOIN menu AS m ON m.menu_id = attendu.menu_id
ORDER BY attendu.menu_id;

SELECT '=== H. Règles métier des trois propositions ===' AS section;
SELECT
  'CMD-2026-004' AS numero_commande,
  20 >= 15 AS minimum_respecte,
  20 >= 15 + 5 AS remise_10,
  ROUND(38 * 20 * 0.9, 2) AS prix_calcule,
  0 AS distance_km_bordeaux,
  0 AS prix_livraison,
  NULL AS contrainte_jour,
  NULL AS delai_jours_minimum,
  DATEDIFF('2026-09-20', '2026-09-02') AS delai_jours
UNION ALL
SELECT
  'CMD-2026-005',
  18 >= 12,
  18 >= 12 + 5,
  ROUND(39 * 18 * 0.9, 2),
  0,
  0,
  NULL,
  4,
  DATEDIFF('2026-09-28', '2026-09-08')
UNION ALL
SELECT
  'CMD-2026-006',
  25 >= 15,
  25 >= 15 + 5,
  ROUND(31 * 25 * 0.9, 2),
  0,
  0,
  IF(DAYOFWEEK('2026-10-04') IN (1, 7), 'week-end', 'hors week-end'),
  3,
  DATEDIFF('2026-10-04', '2026-09-12');

SELECT '=== I. Décision ===' AS section;
SELECT
  @decision AS decision,
  @dup AS doublons,
  @hors AS hors_perimetre,
  @hist_ok AS historiques,
  @client_n AS client_present,
  @ok_004 AS conforme_004,
  @ok_005 AS conforme_005,
  @ok_006 AS conforme_006;

COMMIT;
