const rateLimit = require("express-rate-limit");

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Trop de tentatives de connexion. Réessayez dans 15 minutes.",
  },
});

const contactRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Trop de messages envoyés. Réessayez dans une heure.",
  },
});

const registerRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Trop de créations de compte. Réessayez dans une heure.",
  },
});

const commandeCreateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Trop de commandes créées. Réessayez dans quelques minutes.",
  },
});

const MESSAGE_TROP_DE_DEMANDES_REINITIALISATION = {
  message:
    "Trop de demandes de réinitialisation. Réessayez dans quelques minutes.",
};

// Par adresse IP
const forgotPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: MESSAGE_TROP_DE_DEMANDES_REINITIALISATION,
});

// Par adresse e-mail visée, même si les demandes viennent d'IP différentes.
// S'applique aussi aux adresses inconnues : ne révèle pas l'existence du compte.
const forgotPasswordEmailRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    String(req.body?.email ?? "").trim().toLowerCase(),
  message: MESSAGE_TROP_DE_DEMANDES_REINITIALISATION,
});

const resetPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Trop de tentatives de réinitialisation. Réessayez dans 15 minutes.",
  },
});

module.exports = {
  loginRateLimiter,
  contactRateLimiter,
  registerRateLimiter,
  commandeCreateRateLimiter,
  forgotPasswordRateLimiter,
  forgotPasswordEmailRateLimiter,
  resetPasswordRateLimiter,
};
