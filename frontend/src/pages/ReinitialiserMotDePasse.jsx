import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import PasswordRules from "../components/PasswordRules";
import useAuth from "../hooks/useAuth";
import authService from "../services/auth.service";
import {
  MESSAGE_MOT_DE_PASSE_NON_CONFORME,
  MESSAGE_MOT_DE_PASSE_TROP_LONG,
  estMotDePasseValide,
  tailleUtf8,
} from "../utils/password";
import "../styles/pages.css";

const MESSAGE_LIEN_INVALIDE =
  "Ce lien de réinitialisation est invalide ou a expiré. Veuillez faire une nouvelle demande.";

const MESSAGE_ERREUR_GENERIQUE =
  "Impossible de modifier le mot de passe pour le moment. Veuillez réessayer plus tard.";

// Le lien reçu par e-mail a la forme /reinitialiser-mot-de-passe#token=...
function lireJetonDepuisUrl() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.get("token") || "";
}

function validerNouveauMotDePasse(password, confirmation) {
  if (!password) {
    return "Le mot de passe est obligatoire.";
  }

  if (tailleUtf8(password) > 72) {
    return MESSAGE_MOT_DE_PASSE_TROP_LONG;
  }

  if (!estMotDePasseValide(password)) {
    return MESSAGE_MOT_DE_PASSE_NON_CONFORME;
  }

  if (!confirmation) {
    return "La confirmation du mot de passe est obligatoire.";
  }

  if (confirmation !== password) {
    return "La confirmation ne correspond pas au mot de passe.";
  }

  return null;
}

function ReinitialiserMotDePasse() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const [token] = useState(lireJetonDepuisUrl);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(token ? "" : MESSAGE_LIEN_INVALIDE);

  // Retire le jeton de la barre d'adresse et de l'historique du navigateur.
  useEffect(() => {
    if (location.hash) {
      navigate(location.pathname, { replace: true });
    }
  }, [location.hash, location.pathname, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const erreurLocale = validerNouveauMotDePasse(password, confirmation);

    if (erreurLocale) {
      setError(erreurLocale);
      return;
    }

    setLoading(true);

    try {
      const result = await authService.resetPassword(token, password);

      // Les anciennes sessions sont révoquées côté serveur : on nettoie
      // aussi celle éventuellement mémorisée dans ce navigateur.
      logout();
      navigate("/login", {
        replace: true,
        state: { message: result.message },
      });
    } catch (err) {
      console.error(err);
      const estErreurTechnique =
        err instanceof TypeError || err instanceof SyntaxError;
      setError(estErreurTechnique ? MESSAGE_ERREUR_GENERIQUE : err.message);
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-title">Nouveau mot de passe</h1>

        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        {token ? (
          <form className="login-form" onSubmit={handleSubmit}>
            <p className="auth-intro">
              Choisissez un nouveau mot de passe pour votre compte.
            </p>

            <div className="auth-field-row">
              <label htmlFor="nouveau-mot-de-passe">Mot de passe</label>
              <input
                id="nouveau-mot-de-passe"
                type="password"
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                aria-describedby="regles-nouveau-mot-de-passe"
                disabled={loading}
              />
            </div>

            <div className="auth-field-row">
              <label htmlFor="confirmation-mot-de-passe">Confirmation</label>
              <input
                id="confirmation-mot-de-passe"
                type="password"
                name="confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password"
                disabled={loading}
              />
            </div>

            <PasswordRules id="regles-nouveau-mot-de-passe" />

            <button type="submit" disabled={loading}>
              {loading ? "Enregistrement..." : "Enregistrer"}
            </button>

            <Link to="/mot-de-passe-oublie" className="auth-back-link">
              Demander un nouveau lien
            </Link>
            <Link to="/login" className="auth-back-link">
              Retour à la connexion
            </Link>
          </form>
        ) : (
          <div className="login-form">
            <Link to="/mot-de-passe-oublie" className="auth-back-link">
              Demander un nouveau lien
            </Link>
            <Link to="/login" className="auth-back-link">
              Retour à la connexion
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReinitialiserMotDePasse;
