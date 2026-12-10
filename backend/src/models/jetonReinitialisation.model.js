const database = require("../config/database");

// Seule l'empreinte SHA-256 du jeton est stockée, jamais le jeton lui-même.
// Les dates sont calculées par MariaDB (NOW()) pour éviter tout décalage
// de fuseau horaire entre Node.js et la base.
const JetonReinitialisation = {
  async create(utilisateurId, empreinteJeton, dureeMinutes, connection = null) {
    const db = connection ?? database;
    const [result] = await db.query(
      `
        INSERT INTO jeton_reinitialisation (
          utilisateur_id,
          empreinte_jeton,
          date_expiration
        )
        VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))
      `,
      [utilisateurId, empreinteJeton, dureeMinutes],
    );

    return result.insertId;
  },

  // Utilisé lors d'une nouvelle demande et après une réinitialisation réussie
  async invalidateAllForUser(utilisateurId, connection = null) {
    const db = connection ?? database;
    const [result] = await db.query(
      `
        UPDATE jeton_reinitialisation
        SET date_invalidation = NOW()
        WHERE utilisateur_id = ?
          AND date_invalidation IS NULL
      `,
      [utilisateurId],
    );

    return result.affectedRows;
  },

  // Lecture sans verrou : sert uniquement à savoir quel utilisateur verrouiller.
  async findUtilisateurIdByEmpreinte(empreinteJeton, connection = null) {
    const db = connection ?? database;
    const [rows] = await db.query(
      `
        SELECT utilisateur_id
        FROM jeton_reinitialisation
        WHERE empreinte_jeton = ?
      `,
      [empreinteJeton],
    );

    return rows[0]?.utilisateur_id;
  },

  // À appeler APRÈS avoir verrouillé l'utilisateur (ordre : utilisateur,
  // puis jetons). FOR UPDATE lit la dernière version validée : un jeton
  // utilisé ou remplacé entre-temps n'est plus trouvé.
  async findValidByEmpreinteForUpdate(
    empreinteJeton,
    utilisateurId,
    connection = null,
  ) {
    const db = connection ?? database;
    const [rows] = await db.query(
      `
        SELECT jeton_reinitialisation_id
        FROM jeton_reinitialisation
        WHERE empreinte_jeton = ?
          AND utilisateur_id = ?
          AND date_invalidation IS NULL
          AND date_expiration > NOW()
        FOR UPDATE
      `,
      [empreinteJeton, utilisateurId],
    );

    return rows[0];
  },
};

module.exports = JetonReinitialisation;
