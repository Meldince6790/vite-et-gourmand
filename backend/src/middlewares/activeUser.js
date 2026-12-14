const Utilisateur = require("../models/utilisateur.model");

/**
 * Charge un utilisateur actif à partir du payload JWT.
 * Retourne null si le compte est absent ou désactivé, ou si le JWT a été
 * émis avant la dernière réinitialisation du mot de passe (version_session).
 * @param {object} decoded - payload JWT
 * @param {{ findById?: Function }} [deps] - injection optionnelle pour les tests
 */
async function loadActiveUserFromToken(decoded, deps = {}) {
  const findById =
    deps.findById || ((id) => Utilisateur.findSessionById(id));
  const utilisateurId = Number(decoded?.utilisateur_id);

  if (!Number.isInteger(utilisateurId) || utilisateurId <= 0) {
    return null;
  }

  const utilisateur = await findById(utilisateurId);

  if (!utilisateur || !utilisateur.actif) {
    return null;
  }

  // Les JWT émis avant l'ajout de version_session n'ont pas ce champ : 0.
  const versionJeton = Number(decoded.version_session ?? 0);
  const versionCompte = Number(utilisateur.version_session ?? 0);

  if (versionJeton !== versionCompte) {
    return null;
  }

  return {
    utilisateur_id: utilisateur.utilisateur_id,
    role_id: utilisateur.role_id,
    email: utilisateur.email,
  };
}

module.exports = {
  loadActiveUserFromToken,
};
