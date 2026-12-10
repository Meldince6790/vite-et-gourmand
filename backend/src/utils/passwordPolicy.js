// Politique de mot de passe commune à l'inscription, à la création des
// comptes employés et à la réinitialisation du mot de passe.

const BCRYPT_COST = 10;

const MESSAGE_MOT_DE_PASSE_TROP_LONG =
  "Votre mot de passe est trop long. Veuillez le raccourcir.";

const MESSAGE_MOT_DE_PASSE_NON_CONFORME =
  "Le mot de passe ne respecte pas les règles de sécurité.";

// bcrypt ignore silencieusement tout ce qui dépasse 72 octets.
function depasseLimiteBcrypt(password) {
  return Buffer.byteLength(password, "utf8") > 72;
}

function validatePassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    password.length <= 255 &&
    !depasseLimiteBcrypt(password) &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

module.exports = {
  BCRYPT_COST,
  MESSAGE_MOT_DE_PASSE_TROP_LONG,
  MESSAGE_MOT_DE_PASSE_NON_CONFORME,
  depasseLimiteBcrypt,
  validatePassword,
};
