function PasswordRules({ id }) {
  return (
    <div className="auth-password-rules" id={id}>
      <p>Règles mot de passe :</p>
      <ul>
        <li>Min. 12 caractères</li>
        <li>Min. 1 majuscule</li>
        <li>Min. 1 minuscule</li>
        <li>Min. 1 chiffre</li>
        <li>Min. 1 caractère spécial</li>
      </ul>
    </div>
  );
}

export default PasswordRules;
