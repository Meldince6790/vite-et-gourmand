-- Migration : réinitialisation du mot de passe
-- À appliquer sur une base existante (déjà intégrée dans database/vite_gourmand.sql
-- pour les nouvelles installations).
--
-- Non destructive et rejouable (IF NOT EXISTS) — MariaDB 10.11.
-- Ne supprime aucune donnée et ne modifie aucun mot de passe existant.

-- Version des sessions : incrémentée à chaque réinitialisation du mot de passe
-- pour invalider les JWT émis auparavant. Les comptes existants démarrent à 0,
-- ce qui garde valides les sessions actuelles.
ALTER TABLE `utilisateur`
  ADD COLUMN IF NOT EXISTS `version_session` int(11) NOT NULL DEFAULT 0
  AFTER `actif`;

-- Jetons de réinitialisation : seule l'empreinte SHA-256 est stockée.
-- date_invalidation est renseignée quand le jeton est utilisé ou remplacé.
CREATE TABLE IF NOT EXISTS `jeton_reinitialisation` (
  `jeton_reinitialisation_id` int(11) NOT NULL AUTO_INCREMENT,
  `utilisateur_id` int(11) NOT NULL,
  `empreinte_jeton` char(64) NOT NULL,
  `date_creation` datetime NOT NULL DEFAULT current_timestamp(),
  `date_expiration` datetime NOT NULL,
  `date_invalidation` datetime DEFAULT NULL,
  PRIMARY KEY (`jeton_reinitialisation_id`),
  UNIQUE KEY `empreinte_jeton` (`empreinte_jeton`),
  KEY `utilisateur_id` (`utilisateur_id`),
  CONSTRAINT `fk_jeton_reinitialisation_utilisateur`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateur` (`utilisateur_id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
