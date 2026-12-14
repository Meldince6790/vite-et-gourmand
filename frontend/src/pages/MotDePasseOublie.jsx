import { useState } from "react";
import { Link } from "react-router-dom";

import authService from "../services/auth.service";
import "../styles/pages.css";

const MESSAGE_ERREUR_GENERIQUE =
  "Impossible d'envoyer la demande pour le moment. Veuillez réessayer plus tard.";

function MotDePasseOublie() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");

    try {
      const result = await authService.forgotPassword(email.trim());

      setSuccess(result.message);
      setEmail("");
    } catch (err) {
      console.error(err);
      // Erreur réseau ou réponse illisible : message compréhensible
      const estErreurTechnique =
        err instanceof TypeError || err instanceof SyntaxError;
      setError(estErreurTechnique ? MESSAGE_ERREUR_GENERIQUE : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-title">Mot de passe oublié</h1>

        {success ? (
          <p className="auth-success" role="status">
            {success}
          </p>
        ) : null}
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        <form className="login-form" onSubmit={handleSubmit}>
          <p className="auth-intro">
            Saisissez l&apos;adresse e-mail de votre compte. Nous vous
            enverrons un lien pour choisir un nouveau mot de passe.
          </p>

          <div className="auth-field-row">
            <label htmlFor="email-oubli">E-mail</label>
            <input
              id="email-oubli"
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Envoi..." : "Envoyer le lien"}
          </button>

          <Link to="/login" className="auth-back-link">
            Retour à la connexion
          </Link>
        </form>
      </div>
    </div>
  );
}

export default MotDePasseOublie;
