const crypto = require("node:crypto");
const bcrypt = require("bcrypt");

const databaseModule = require("../config/database");
const UtilisateurModel = require("../models/utilisateur.model");
const JetonReinitialisationModel = require("../models/jetonReinitialisation.model");
const emailServiceModule = require("./email.service");
const withTransaction = require("../utils/withTransaction");
const {
  BCRYPT_COST,
  MESSAGE_MOT_DE_PASSE_TROP_LONG,
  MESSAGE_MOT_DE_PASSE_NON_CONFORME,
  depasseLimiteBcrypt,
  validatePassword,
} = require("../utils/passwordPolicy");

const DUREE_VALIDITE_MINUTES = 30;

const MESSAGE_LIEN_INVALIDE =
  "Ce lien de réinitialisation est invalide ou a expiré. Veuillez faire une nouvelle demande.";
const MESSAGE_MOT_DE_PASSE_OBLIGATOIRE = "Le mot de passe est obligatoire.";

const HOTES_LOCAUX = new Set(["localhost", "127.0.0.1", "[::1]"]);

// 32 octets aléatoires => 64 caractères hexadécimaux
function generateToken() {
  return crypto.randomBytes(32).toString("hex");
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function isTokenFormatValid(token) {
  return typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
}

/**
 * Construit le lien à partir de FRONTEND_URL (jamais de l'en-tête Host).
 * HTTPS obligatoire, sauf sur localhost pour les tests.
 * Le jeton est placé après « # » : le navigateur ne l'envoie jamais au
 * serveur (journaux nginx) ni dans l'en-tête Referer.
 */
function buildResetLink(frontendUrl, token) {
  let url;

  try {
    url = new URL(frontendUrl);
  } catch {
    throw new Error("FRONTEND_URL est absente ou invalide.");
  }

  const estLocal = url.protocol === "http:" && HOTES_LOCAUX.has(url.hostname);

  if (url.protocol !== "https:" && !estLocal) {
    throw new Error("FRONTEND_URL doit utiliser HTTPS (sauf sur localhost).");
  }

  const base = url.origin + url.pathname.replace(/\/+$/, "");

  return `${base}/reinitialiser-mot-de-passe#token=${token}`;
}

function verifierNouveauMotDePasse(password) {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error(MESSAGE_MOT_DE_PASSE_OBLIGATOIRE);
  }

  if (depasseLimiteBcrypt(password)) {
    throw new Error(MESSAGE_MOT_DE_PASSE_TROP_LONG);
  }

  if (!validatePassword(password)) {
    throw new Error(MESSAGE_MOT_DE_PASSE_NON_CONFORME);
  }
}

function createPasswordResetService({
  database = databaseModule,
  utilisateurModel = UtilisateurModel,
  jetonModel = JetonReinitialisationModel,
  emailService = emailServiceModule,
  logger = console,
  frontendUrl,
} = {}) {
  return {
    /**
     * Ne lève jamais d'erreur liée à l'existence du compte : l'appelant
     * renvoie toujours la même réponse générique.
     */
    async requestPasswordReset(email) {
      const utilisateur = await utilisateurModel.findByEmail(email);

      if (!utilisateur || !utilisateur.actif) {
        return;
      }

      const token = generateToken();
      const lien = buildResetLink(
        frontendUrl ?? process.env.FRONTEND_URL,
        token,
      );

      // Ordre des verrous : utilisateur, puis jetons. Les demandes
      // simultanées pour un même compte s'exécutent l'une après l'autre.
      const jetonCree = await withTransaction(database, async (connection) => {
        const compte = await utilisateurModel.findByIdForUpdate(
          utilisateur.utilisateur_id,
          connection,
        );

        if (!compte || !compte.actif) {
          return false;
        }

        await jetonModel.invalidateAllForUser(
          utilisateur.utilisateur_id,
          connection,
        );
        await jetonModel.create(
          utilisateur.utilisateur_id,
          hashToken(token),
          DUREE_VALIDITE_MINUTES,
          connection,
        );

        return true;
      });

      if (!jetonCree) {
        return;
      }

      try {
        await emailService.sendPasswordResetEmail({
          to: utilisateur.email,
          prenom: utilisateur.prenom,
          lien,
          dureeMinutes: DUREE_VALIDITE_MINUTES,
        });
      } catch (error) {
        // Seul le message est journalisé : jamais le lien ni le jeton.
        logger.error(
          "Erreur lors de l'envoi de l'e-mail de réinitialisation :",
          error?.message,
        );
      }
    },

    async resetPassword(token, password) {
      if (!isTokenFormatValid(token)) {
        throw new Error(MESSAGE_LIEN_INVALIDE);
      }

      verifierNouveauMotDePasse(password);

      // Hachage hors transaction pour ne pas garder de verrou pendant bcrypt.
      const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

      const empreinte = hashToken(token);

      const utilisateur = await withTransaction(
        database,
        async (connection) => {
          const utilisateurId = await jetonModel.findUtilisateurIdByEmpreinte(
            empreinte,
            connection,
          );

          if (!utilisateurId) {
            throw new Error(MESSAGE_LIEN_INVALIDE);
          }

          // Verrou 1 : l'utilisateur (même ordre que lors d'une demande)
          const compte = await utilisateurModel.findByIdForUpdate(
            utilisateurId,
            connection,
          );

          if (!compte || !compte.actif) {
            throw new Error(MESSAGE_LIEN_INVALIDE);
          }

          // Verrou 2 : le jeton, dont la validité est revérifiée
          const jeton = await jetonModel.findValidByEmpreinteForUpdate(
            empreinte,
            utilisateurId,
            connection,
          );

          if (!jeton) {
            throw new Error(MESSAGE_LIEN_INVALIDE);
          }

          const modifie = await utilisateurModel.updatePassword(
            utilisateurId,
            passwordHash,
            connection,
          );

          if (!modifie) {
            throw new Error(MESSAGE_LIEN_INVALIDE);
          }

          // Consomme ce jeton et invalide les autres jetons encore valides.
          await jetonModel.invalidateAllForUser(utilisateurId, connection);

          return compte;
        },
      );

      try {
        await emailService.sendPasswordChangedEmail({
          to: utilisateur.email,
          prenom: utilisateur.prenom,
        });
      } catch (error) {
        logger.error(
          "Erreur lors de l'envoi de l'e-mail de confirmation de changement de mot de passe :",
          error?.message,
        );
      }
    },
  };
}

const passwordResetService = createPasswordResetService();

module.exports = passwordResetService;
module.exports.createPasswordResetService = createPasswordResetService;
module.exports.buildResetLink = buildResetLink;
module.exports.hashToken = hashToken;
module.exports.generateToken = generateToken;
module.exports.DUREE_VALIDITE_MINUTES = DUREE_VALIDITE_MINUTES;
module.exports.MESSAGE_LIEN_INVALIDE = MESSAGE_LIEN_INVALIDE;
module.exports.MESSAGE_MOT_DE_PASSE_OBLIGATOIRE = MESSAGE_MOT_DE_PASSE_OBLIGATOIRE;
