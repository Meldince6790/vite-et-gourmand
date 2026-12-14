const database = require("../config/database");

const Utilisateur = {
  async findAll() {
    const [rows] = await database.query(
      `
        SELECT
          utilisateur_id,
          email,
          nom,
          prenom,
          telephone,
          ville,
          pays,
          adresse_postale,
          role_id,
          actif
        FROM utilisateur
      `,
    );

    return rows;
  },

  async findById(id) {
    const [rows] = await database.query(
      `
        SELECT
          utilisateur_id,
          email,
          nom,
          prenom,
          telephone,
          ville,
          pays,
          adresse_postale,
          role_id,
          actif
        FROM utilisateur
        WHERE utilisateur_id = ?
      `,
      [id],
    );

    return rows[0];
  },

  // Informations nécessaires pour valider un JWT (non exposées par l'API)
  async findSessionById(id) {
    const [rows] = await database.query(
      `
        SELECT
          utilisateur_id,
          email,
          role_id,
          actif,
          version_session
        FROM utilisateur
        WHERE utilisateur_id = ?
      `,
      [id],
    );

    return rows[0];
  },

  // Premier verrou de la réinitialisation du mot de passe : toutes les
  // opérations sur les jetons d'un utilisateur sont ainsi sérialisées.
  async findByIdForUpdate(id, connection = null) {
    const db = connection ?? database;
    const [rows] = await db.query(
      `
        SELECT
          utilisateur_id,
          email,
          prenom,
          actif
        FROM utilisateur
        WHERE utilisateur_id = ?
        FOR UPDATE
      `,
      [id],
    );

    return rows[0];
  },

  async findByEmail(email) {
    const [rows] = await database.query(
      `
        SELECT *
        FROM utilisateur
        WHERE email = ?
      `,
      [email],
    );

    return rows[0];
  },

  async create(utilisateur) {
    const [result] = await database.query(
      `
        INSERT INTO utilisateur (
          email,
          password,
          nom,
          prenom,
          telephone,
          ville,
          pays,
          adresse_postale,
          role_id,
          actif
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        utilisateur.email,
        utilisateur.password,
        utilisateur.nom,
        utilisateur.prenom,
        utilisateur.telephone,
        utilisateur.ville,
        utilisateur.pays,
        utilisateur.adresse_postale,
        utilisateur.role_id,
        utilisateur.actif ?? true,
      ],
    );

    return result.insertId;
  },

  async update(id, utilisateur) {
    const [result] = await database.query(
      `
        UPDATE utilisateur
        SET
          nom = ?,
          prenom = ?,
          telephone = ?,
          ville = ?,
          pays = ?,
          adresse_postale = ?
        WHERE utilisateur_id = ?
      `,
      [
        utilisateur.nom,
        utilisateur.prenom,
        utilisateur.telephone,
        utilisateur.ville,
        utilisateur.pays,
        utilisateur.adresse_postale,
        id,
      ],
    );

    return result;
  },

  async updateActif(id, actif) {
    const [result] = await database.query(
      `
        UPDATE utilisateur
        SET actif = ?
        WHERE utilisateur_id = ?
      `,
      [actif, id],
    );

    return result.affectedRows > 0;
  },

  // Incrémenter version_session rend invalides tous les JWT déjà émis
  async updatePassword(id, passwordHash, connection = null) {
    const db = connection ?? database;
    const [result] = await db.query(
      `
        UPDATE utilisateur
        SET
          password = ?,
          version_session = version_session + 1
        WHERE utilisateur_id = ?
      `,
      [passwordHash, id],
    );

    return result.affectedRows > 0;
  },
};

module.exports = Utilisateur;
