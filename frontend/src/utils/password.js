// Même politique que le backend (backend/src/utils/passwordPolicy.js).

export const MESSAGE_MOT_DE_PASSE_TROP_LONG =
  "Votre mot de passe est trop long. Veuillez le raccourcir.";

export const MESSAGE_MOT_DE_PASSE_NON_CONFORME =
  "Le mot de passe ne respecte pas les règles de sécurité.";

export function tailleUtf8(password) {
  return new TextEncoder().encode(password).length;
}

export function estMotDePasseValide(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    password.length <= 255 &&
    tailleUtf8(password) <= 72 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}
