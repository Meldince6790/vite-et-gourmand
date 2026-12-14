const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const {
  loginRateLimiter,
  forgotPasswordRateLimiter,
  forgotPasswordEmailRateLimiter,
  resetPasswordRateLimiter,
} = require("../middlewares/rateLimit.middleware");

router.post("/login", loginRateLimiter, authController.login);

// Demande d'un lien de réinitialisation (réponse toujours générique)
router.post(
  "/mot-de-passe-oublie",
  forgotPasswordRateLimiter,
  forgotPasswordEmailRateLimiter,
  authController.forgotPassword,
);

// Choix du nouveau mot de passe à l'aide du jeton reçu par e-mail
router.post(
  "/reinitialisation-mot-de-passe",
  resetPasswordRateLimiter,
  authController.resetPassword,
);

module.exports = router;
