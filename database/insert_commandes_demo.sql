-- =============================================================================
-- INSERT facultatif — 3 commandes de démonstration (CMD-2026-004 / 005 / 006)
-- =============================================================================
-- Hors de l'initialisation Docker : ne pas monter dans docker-entrypoint-initdb.d.
-- Ne pas enchaîner ce script automatiquement en production.
-- Avant toute écriture sur une base à conserver : exécuter
-- database/preview_commandes_demo.sql, puis faire une sauvegarde.
-- Ce script ne reconstruit pas les statistiques MongoDB. stats:resync reste
-- une opération séparée, à lancer seulement si cette reconstruction est voulue.
--
-- Catalogue d'une installation neuve (vite_gourmand.sql) :
--   4 Menu Cocktail Dinatoire
--   7 Menu Estival Méditerranéen
--   8 Menu Brunch Festif
-- Les trois commandes historiques CMD-2026-001 / 002 / 003 ne sont pas modifiées.
--
-- Périmètre accepté, sans autre écriture :
--   - exactement ces 3 historiques, et aucune des références 004 / 005 / 006 :
--     insertion et décrémentation des stocks ;
--   - exactement ces 3 historiques et les 3 commandes de démonstration déjà
--     conformes : aucun changement.
-- Tout autre état est refusé. Aucune ligne n'est alors modifiée.
--
-- MariaDB 10.11 n'annule pas toute la transaction lorsqu'une erreur ou un
-- SIGNAL survient. Le traitement est un bloc anonyme BEGIN NOT ATOMIC :
-- pas de procédure stockée, transaction explicite, ROLLBACK puis RESIGNAL.
-- La conformité des trois références est préparée une seule fois.
-- Les comparaisons utilisent <=> afin qu'un NULL ne soit pas confondu avec 0.
-- =============================================================================

SET NAMES utf8mb4;

SET @vg_demo_conf = "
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
WHERE numero_commande IN ('CMD-2026-004', 'CMD-2026-005', 'CMD-2026-006')
";

PREPARE vg_demo_conf FROM @vg_demo_conf;

DELIMITER $$

BEGIN NOT ATOMIC
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT COUNT(*) INTO @lock_cmd FROM commande FOR UPDATE;
  SELECT COUNT(*) INTO @lock_menus
  FROM menu
  WHERE menu_id IN (4, 7, 8)
  FOR UPDATE;
  SELECT COUNT(*) INTO @lock_user
  FROM utilisateur
  WHERE utilisateur_id = 3
  FOR UPDATE;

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

  SELECT MD5(IFNULL(GROUP_CONCAT(
    CONCAT_WS(
      '#', commande_id, numero_commande, statut, menu_id, utilisateur_id,
      nombre_personne, prix_menu, prix_livraison, date_commande, date_prestation,
      pret_materiel, restitution_materiel
    )
    ORDER BY numero_commande SEPARATOR '|'
  ), '')) INTO @hist_avant
  FROM commande
  WHERE numero_commande IN ('CMD-2026-001', 'CMD-2026-002', 'CMD-2026-003');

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

  SELECT COALESCE(SUM(quantite_restante), 0) INTO @stock_sum FROM menu;

  IF @dup > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: numero de commande en double';
  END IF;

  IF @hors > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: commande hors du perimetre 001-006';
  END IF;

  IF @hist_ok <> 3 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: commandes historiques absentes ou differentes';
  END IF;

  IF @client_n <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: client 3 absent';
  END IF;

  IF @client_actif <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: client 3 inactif';
  END IF;

  IF @client_role <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: client 3 role incompatible';
  END IF;

  IF @ambigu > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: catalogue ambigu';
  END IF;

  IF @menus_ok <> 3 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: catalogue incompatible';
  END IF;

  IF DAYOFWEEK('2026-10-04') NOT IN (1, 7) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: prestation brunch hors week-end';
  END IF;

  IF DATEDIFF('2026-10-04', '2026-09-12') < 3
     OR DATEDIFF('2026-09-28', '2026-09-08') < 4 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: delai de reservation non respecte';
  END IF;

  SELECT
    ROUND(m4.prix_par_personne * 20 * IF(20 >= m4.nombre_personne_minimum + 5, 0.9, 1), 2),
    ROUND(m7.prix_par_personne * 18 * IF(18 >= m7.nombre_personne_minimum + 5, 0.9, 1), 2),
    ROUND(m8.prix_par_personne * 25 * IF(25 >= m8.nombre_personne_minimum + 5, 0.9, 1), 2),
    m4.quantite_restante,
    m7.quantite_restante,
    m8.quantite_restante
  INTO @prix_004, @prix_005, @prix_006, @stock_4, @stock_7, @stock_8
  FROM menu AS m4
  JOIN menu AS m7 ON m7.menu_id = 7 AND m7.titre = 'Menu Estival Méditerranéen'
  JOIN menu AS m8 ON m8.menu_id = 8 AND m8.titre = 'Menu Brunch Festif'
  WHERE m4.menu_id = 4 AND m4.titre = 'Menu Cocktail Dinatoire';

  IF ROUND(@prix_004, 2) <> 684.00
     OR ROUND(@prix_005, 2) <> 631.80
     OR ROUND(@prix_006, 2) <> 697.50 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: prix calcule inattendu';
  END IF;

  EXECUTE vg_demo_conf;

  SET @incompat = (@n_004 = 1 AND @ok_004 <> 1)
    + (@n_005 = 1 AND @ok_005 <> 1)
    + (@n_006 = 1 AND @ok_006 <> 1);
  SET @absentes = (@n_004 = 0) + (@n_005 = 0) + (@n_006 = 0);
  SET @conformes = (@ok_004 = 1) + (@ok_005 = 1) + (@ok_006 = 1);

  IF @incompat > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: reference incompatible avec le jeu demo';
  ELSEIF @conformes = 3 AND @absentes = 0 THEN
    SET @mode = 'deja_presentes';
  ELSEIF @conformes = 0 AND @absentes = 3 THEN
    IF @stock_4 < 20 OR @stock_7 < 18 OR @stock_8 < 25 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'REFUS demo: stock insuffisant';
    END IF;
    SET @mode = 'insertion';
  ELSE
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: jeu demo partiel';
  END IF;

  IF @mode = 'insertion' THEN
    INSERT INTO commande (
      numero_commande, date_commande, date_prestation, heure_livraison,
      adresse_livraison, distance_km, informations_complementaires,
      prix_menu, nombre_personne, prix_livraison, statut,
      pret_materiel, restitution_materiel, utilisateur_id, menu_id,
      mode_contact_annulation, motif_annulation, date_annulation
    )
    SELECT
      'CMD-2026-004', '2026-09-02', '2026-09-20', '12:30',
      '12 rue Sainte-Catherine, 33000 Bordeaux', 0.00,
      'Démonstration — cocktail dînatoire',
      @prix_004, 20, 0.00, 'Acceptée',
      0, 0, 3, 4,
      NULL, NULL, NULL
    FROM DUAL
    WHERE NOT EXISTS (
      SELECT 1 FROM commande WHERE numero_commande = 'CMD-2026-004'
    );

    UPDATE menu
    SET quantite_restante = quantite_restante - 20
    WHERE menu_id = 4
      AND titre = 'Menu Cocktail Dinatoire'
      AND quantite_restante >= 20;

    INSERT INTO commande (
      numero_commande, date_commande, date_prestation, heure_livraison,
      adresse_livraison, distance_km, informations_complementaires,
      prix_menu, nombre_personne, prix_livraison, statut,
      pret_materiel, restitution_materiel, utilisateur_id, menu_id,
      mode_contact_annulation, motif_annulation, date_annulation
    )
    SELECT
      'CMD-2026-005', '2026-09-08', '2026-09-28', '19:00',
      '45 cours de l''Intendance, 33000 Bordeaux', 0.00,
      'Démonstration — estival méditerranéen',
      @prix_005, 18, 0.00, 'En préparation',
      0, 0, 3, 7,
      NULL, NULL, NULL
    FROM DUAL
    WHERE NOT EXISTS (
      SELECT 1 FROM commande WHERE numero_commande = 'CMD-2026-005'
    );

    UPDATE menu
    SET quantite_restante = quantite_restante - 18
    WHERE menu_id = 7
      AND titre = 'Menu Estival Méditerranéen'
      AND quantite_restante >= 18;

    INSERT INTO commande (
      numero_commande, date_commande, date_prestation, heure_livraison,
      adresse_livraison, distance_km, informations_complementaires,
      prix_menu, nombre_personne, prix_livraison, statut,
      pret_materiel, restitution_materiel, utilisateur_id, menu_id,
      mode_contact_annulation, motif_annulation, date_annulation
    )
    SELECT
      'CMD-2026-006', '2026-09-12', '2026-10-04', '11:00',
      '1 place de la Bourse, 33000 Bordeaux', 0.00,
      'Démonstration — brunch festif',
      @prix_006, 25, 0.00, 'Terminée',
      1, 1, 3, 8,
      NULL, NULL, NULL
    FROM DUAL
    WHERE NOT EXISTS (
      SELECT 1 FROM commande WHERE numero_commande = 'CMD-2026-006'
    );

    UPDATE menu
    SET quantite_restante = quantite_restante - 25
    WHERE menu_id = 8
      AND titre = 'Menu Brunch Festif'
      AND quantite_restante >= 25;
  END IF;

  EXECUTE vg_demo_conf;

  SELECT COUNT(*) INTO @hist_ok
  FROM commande
  WHERE
    (numero_commande = 'CMD-2026-001' AND menu_id = 1 AND statut = 'Terminée'
      AND utilisateur_id = 3 AND nombre_personne = 25 AND prix_menu = 787)
    OR (numero_commande = 'CMD-2026-002' AND menu_id = 2 AND statut = 'En préparation'
      AND utilisateur_id = 3 AND nombre_personne = 15 AND prix_menu = 480)
    OR (numero_commande = 'CMD-2026-003' AND menu_id = 3 AND statut = 'Annulée'
      AND utilisateur_id = 3 AND nombre_personne = 30 AND prix_menu = 1350);

  SELECT MD5(IFNULL(GROUP_CONCAT(
    CONCAT_WS(
      '#', commande_id, numero_commande, statut, menu_id, utilisateur_id,
      nombre_personne, prix_menu, prix_livraison, date_commande, date_prestation,
      pret_materiel, restitution_materiel
    )
    ORDER BY numero_commande SEPARATOR '|'
  ), '')) INTO @hist_apres
  FROM commande
  WHERE numero_commande IN ('CMD-2026-001', 'CMD-2026-002', 'CMD-2026-003');

  SELECT quantite_restante INTO @stock_4_after FROM menu WHERE menu_id = 4;
  SELECT quantite_restante INTO @stock_7_after FROM menu WHERE menu_id = 7;
  SELECT quantite_restante INTO @stock_8_after FROM menu WHERE menu_id = 8;
  SELECT COALESCE(SUM(quantite_restante), 0) INTO @stock_sum_after FROM menu;
  SELECT COUNT(*) INTO @total_after FROM commande;
  SELECT COUNT(*) INTO @hors
  FROM commande
  WHERE numero_commande NOT IN (
    'CMD-2026-001', 'CMD-2026-002', 'CMD-2026-003',
    'CMD-2026-004', 'CMD-2026-005', 'CMD-2026-006'
  );

  IF @mode = 'insertion' THEN
    SET @stocks_ok = (
      @stock_4_after = @stock_4 - 20
      AND @stock_7_after = @stock_7 - 18
      AND @stock_8_after = @stock_8 - 25
      AND @stock_sum_after = @stock_sum - 63
    );
  ELSE
    SET @stocks_ok = (
      @stock_4_after = @stock_4
      AND @stock_7_after = @stock_7
      AND @stock_8_after = @stock_8
      AND @stock_sum_after = @stock_sum
    );
  END IF;

  IF @stocks_ok <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: stock final incoherent';
  END IF;

  IF @hist_ok <> 3 OR @hist_avant <> @hist_apres
     OR @ok_004 <> 1 OR @ok_005 <> 1 OR @ok_006 <> 1
     OR @hors <> 0 OR @total_after <> 6 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REFUS demo: postcondition non satisfaite';
  END IF;

  COMMIT;

  SELECT
    'COMMIT' AS resultat,
    @mode AS mode,
    @total_after AS commandes,
    @stock_4_after AS stock_cocktail,
    @stock_7_after AS stock_estival,
    @stock_8_after AS stock_brunch;
END$$

DELIMITER ;

DEALLOCATE PREPARE vg_demo_conf;
