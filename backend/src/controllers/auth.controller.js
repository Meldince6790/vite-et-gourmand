const authServiceModule = require("../services/auth.service");
const passwordResetServiceModule = require("../services/passwordReset.service");
const {
  MESSAGE_LIEN_INVALIDE,
  MESSAGE_MOT_DE_PASSE_OBLIGATOIRE,
} = require("../services/passwordReset.service");
const {
  MESSAGE_MOT_DE_PASSE_TROP_LONG,
  MESSAGE_MOT_DE_PASSE_NON_CONFORME,
} = require("../utils/passwordPolicy");

const MESSAGE_DEMANDE_PRISE_EN_COMPTE =
  "Si un compte correspond à cette adresse, vous allez recevoir un e-mail contenant un lien pour choisir un nouveau mot de passe. Pensez à vérifier vos courriers indésirables.";

const ERREURS_REINITIALISATION = new Set([
  MESSAGE_LIEN_INVALIDE,
  MESSAGE_MOT_DE_PASSE_OBLIGATOIRE,
  MESSAGE_MOT_DE_PASSE_TROP_LONG,
  MESSAGE_MOT_DE_PASSE_NON_CONFORME,
]);

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function createAuthController({
  authService = authServiceModule,
  passwordResetService = passwordResetServiceModule,
  logger = console,
} = {}) {
  return {
    async login(req, res) {
      try {
        const { email, password } = req.body;

        const utilisateur = await authService.login(email, password);

        res.status(200).json(utilisateur);
      } catch (error) {
        logger.error(error);

        if (error.message === "Identifiants incorrects.") {
          return res.status(401).json({
            message: error.message,
          });
        }

        res.status(500).json({
          message: "Erreur interne du serveur.",
        });
      }
    },

    async forgotPassword(req, res) {
      const email =
        typeof req.body?.email === "string" ? req.body.email.trim() : "";

      if (!email || email.length > 254 || !isValidEmail(email)) {
        return res.status(400).json({
          message: "L'adresse e-mail est invalide.",
        });
      }

      // Pas d'await : la réponse part immédiatement, avec le même contenu et
      // le même délai que le compte existe, soit inconnu ou désactivé.
      passwordResetService.requestPasswordReset(email).catch((error) => {
        logger.error(
          "Erreur lors de la demande de réinitialisation du mot de passe :",
          error?.message,
        );
      });

      return res.status(200).json({
        message: MESSAGE_DEMANDE_PRISE_EN_COMPTE,
      });
    },

    async resetPassword(req, res) {
      try {
        await passwordResetService.resetPassword(
          req.body?.token,
          req.body?.password,
        );

        return res.status(200).json({
          message:
            "Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.",
        });
      } catch (error) {
        if (ERREURS_REINITIALISATION.has(error?.message)) {
          return res.status(400).json({
            message: error.message,
          });
        }

        // Seul le message : l'objet d'erreur SQL contiendrait la requête.
        logger.error(
          "Erreur lors de la réinitialisation du mot de passe :",
          error?.message,
        );

        return res.status(500).json({
          message: "Erreur interne du serveur.",
        });
      }
    },
  };
}

const authController = createAuthController();

module.exports = authController;
module.exports.createAuthController = createAuthController;
module.exports.MESSAGE_DEMANDE_PRISE_EN_COMPTE = MESSAGE_DEMANDE_PRISE_EN_COMPTE;
