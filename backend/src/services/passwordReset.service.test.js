/**
 * Tests UNITAIRES (mocks) du service de réinitialisation du mot de passe.
 * Aucune base de données : les modèles et la connexion sont simulés.
 * La sécurité transactionnelle réelle (verrous, concurrence) est vérifiée
 * dans src/integration/passwordReset.integration.test.js.
 */
const { describe, it, beforeEach, afterEach, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const bcrypt = require("bcrypt");
const database = require("../config/database");
const {
  createPasswordResetService,
  buildResetLink,
  hashToken,
  generateToken,
  MESSAGE_LIEN_INVALIDE,
} = require("./passwordReset.service");

const FRONTEND_URL = "http://localhost:5173";
const TOKEN_VALIDE = "b".repeat(64);

const UTILISATEUR_ACTIF = {
  utilisateur_id: 3,
  email: "client@vite-gourmand.fr",
  prenom: "Claire",
  actif: 1,
};

function createFakeDatabase(events) {
  return {
    getConnection: async () => {
      events.push("getConnection");
      return {
        beginTransaction: async () => events.push("beginTransaction"),
        commit: async () => events.push("commit"),
        rollback: async () => events.push("rollback"),
        release: () => events.push("release"),
      };
    },
  };
}

function setup({
  utilisateur = UTILISATEUR_ACTIF,
  compteVerrouille = UTILISATEUR_ACTIF,
  utilisateurIdDuJeton = 3,
  jeton = { jeton_reinitialisation_id: 1 },
  updatePasswordResult = true,
  emailService,
  jetonOverrides = {},
  frontendUrl = FRONTEND_URL,
} = {}) {
  const events = [];
  const calls = {
    create: [],
    invalidateAllForUser: [],
    lockUser: [],
    findUtilisateurId: [],
    findValid: [],
    updatePassword: [],
    resetEmails: [],
    changedEmails: [],
  };
  const logger = { errorCalls: [], error: (...args) => logger.errorCalls.push(args) };

  const service = createPasswordResetService({
    database: createFakeDatabase(events),
    frontendUrl,
    logger,
    utilisateurModel: {
      findByEmail: async () => utilisateur,
      findByIdForUpdate: async (id, connection) => {
        events.push("lockUser");
        calls.lockUser.push({ id, connection });
        return compteVerrouille;
      },
      updatePassword: async (id, hash, connection) => {
        events.push("updatePassword");
        calls.updatePassword.push({ id, hash, connection });
        return updatePasswordResult;
      },
    },
    jetonModel: {
      create: async (id, empreinte, duree, connection) => {
        events.push("create");
        calls.create.push({ id, empreinte, duree, connection });
        return 1;
      },
      invalidateAllForUser: async (id, connection) => {
        events.push("invalidateAllForUser");
        calls.invalidateAllForUser.push({ id, connection });
        return 1;
      },
      findUtilisateurIdByEmpreinte: async (empreinte) => {
        events.push("findUtilisateurId");
        calls.findUtilisateurId.push({ empreinte });
        return utilisateurIdDuJeton;
      },
      findValidByEmpreinteForUpdate: async (empreinte, utilisateurId, connection) => {
        events.push("findValid");
        calls.findValid.push({ empreinte, utilisateurId, connection });
        return jeton;
      },
      ...jetonOverrides,
    },
    emailService: emailService ?? {
      sendPasswordResetEmail: async (payload) => {
        calls.resetEmails.push(payload);
        return { ok: true };
      },
      sendPasswordChangedEmail: async (payload) => {
        calls.changedEmails.push(payload);
        return { ok: true };
      },
    },
  });

  return { service, events, calls, logger };
}

function tokenDepuisLien(lien) {
  return lien.split("#token=")[1];
}

after(async () => {
  await database.end().catch(() => {});
});

describe("génération et empreinte des jetons", () => {
  it("génère 32 octets aléatoires encodés en 64 caractères hexadécimaux", () => {
    const token = generateToken();

    assert.match(token, /^[a-f0-9]{64}$/);
    assert.notEqual(generateToken(), token);
  });

  it("utilise crypto.randomBytes(32)", () => {
    const spy = mock.method(crypto, "randomBytes");

    generateToken();

    assert.equal(spy.mock.calls[0].arguments[0], 32);
    mock.restoreAll();
  });

  it("calcule l'empreinte SHA-256 du jeton", () => {
    const attendu = crypto
      .createHash("sha256")
      .update(TOKEN_VALIDE)
      .digest("hex");

    assert.equal(hashToken(TOKEN_VALIDE), attendu);
    assert.notEqual(hashToken(TOKEN_VALIDE), TOKEN_VALIDE);
  });
});

describe("buildResetLink", () => {
  it("construit le lien depuis FRONTEND_URL avec le jeton après #", () => {
    assert.equal(
      buildResetLink("http://localhost:5173", "abc"),
      "http://localhost:5173/reinitialiser-mot-de-passe#token=abc",
    );
  });

  it("gère une barre oblique finale et un sous-chemin", () => {
    assert.equal(
      buildResetLink("https://www.example.com/app/", "abc"),
      "https://www.example.com/app/reinitialiser-mot-de-passe#token=abc",
    );
  });

  it("accepte HTTP uniquement sur localhost / 127.0.0.1", () => {
    assert.ok(buildResetLink("http://127.0.0.1:5173", "x"));
    assert.ok(buildResetLink("https://www.example.com", "x"));

    assert.throws(() => buildResetLink("http://www.example.com", "x"), {
      message: "FRONTEND_URL doit utiliser HTTPS (sauf sur localhost).",
    });
    assert.throws(() => buildResetLink("http://localhost.evil.com", "x"), {
      message: "FRONTEND_URL doit utiliser HTTPS (sauf sur localhost).",
    });
  });

  it("refuse une FRONTEND_URL absente ou invalide", () => {
    assert.throws(() => buildResetLink(undefined, "x"), {
      message: "FRONTEND_URL est absente ou invalide.",
    });
    assert.throws(() => buildResetLink("pas une url", "x"), {
      message: "FRONTEND_URL est absente ou invalide.",
    });
  });
});

describe("passwordResetService.requestPasswordReset", () => {
  it("compte actif : verrouille l'utilisateur, invalide les anciens jetons puis stocke uniquement l'empreinte", async () => {
    const { service, events, calls } = setup();

    await service.requestPasswordReset("client@vite-gourmand.fr");

    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "lockUser",
      "invalidateAllForUser",
      "create",
      "commit",
      "release",
    ]);

    assert.equal(calls.resetEmails.length, 1);
    const email = calls.resetEmails[0];
    const token = tokenDepuisLien(email.lien);

    assert.match(token, /^[a-f0-9]{64}$/);
    assert.ok(
      email.lien.startsWith(
        "http://localhost:5173/reinitialiser-mot-de-passe#token=",
      ),
    );
    assert.equal(email.to, UTILISATEUR_ACTIF.email);
    assert.equal(email.prenom, "Claire");
    assert.equal(email.dureeMinutes, 30);

    assert.equal(calls.create[0].id, 3);
    assert.equal(calls.create[0].duree, 30);
    assert.equal(calls.create[0].empreinte, hashToken(token));
    assert.notEqual(calls.create[0].empreinte, token);
    assert.equal(calls.invalidateAllForUser[0].id, 3);
  });

  it("compte inconnu : aucune écriture et aucun e-mail", async () => {
    const { service, events, calls } = setup({ utilisateur: null });

    await service.requestPasswordReset("inconnu@example.com");

    assert.deepEqual(events, []);
    assert.equal(calls.resetEmails.length, 0);
  });

  it("compte désactivé : aucune écriture et aucun e-mail", async () => {
    const { service, events, calls } = setup({
      utilisateur: { ...UTILISATEUR_ACTIF, actif: 0 },
    });

    await service.requestPasswordReset(UTILISATEUR_ACTIF.email);

    assert.deepEqual(events, []);
    assert.equal(calls.resetEmails.length, 0);
  });

  it("compte désactivé entre la lecture et le verrou : aucun jeton ni e-mail", async () => {
    const { service, events, calls } = setup({
      compteVerrouille: { ...UTILISATEUR_ACTIF, actif: 0 },
    });

    await service.requestPasswordReset(UTILISATEUR_ACTIF.email);

    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "lockUser",
      "commit",
      "release",
    ]);
    assert.equal(calls.create.length, 0);
    assert.equal(calls.resetEmails.length, 0);
  });

  it("échec d'envoi de l'e-mail : ne lève pas d'erreur et ne journalise pas le jeton", async () => {
    let lienEnvoye;
    const { service, logger } = setup({
      emailService: {
        sendPasswordResetEmail: async ({ lien }) => {
          lienEnvoye = lien;
          throw new Error("Resend indisponible");
        },
      },
    });

    await service.requestPasswordReset(UTILISATEUR_ACTIF.email);

    assert.equal(logger.errorCalls.length, 1);
    const journal = JSON.stringify(logger.errorCalls);
    assert.ok(journal.includes("Resend indisponible"));
    assert.equal(journal.includes(tokenDepuisLien(lienEnvoye)), false);
  });

  it("FRONTEND_URL non HTTPS en production : aucune écriture ni envoi", async () => {
    const { service, events, calls } = setup({
      frontendUrl: "http://www.example.com",
    });

    await assert.rejects(
      () => service.requestPasswordReset(UTILISATEUR_ACTIF.email),
      { message: "FRONTEND_URL doit utiliser HTTPS (sauf sur localhost)." },
    );
    assert.deepEqual(events, []);
    assert.equal(calls.resetEmails.length, 0);
  });

  it("deux demandes successives produisent deux jetons différents", async () => {
    const { service, calls } = setup();

    await service.requestPasswordReset(UTILISATEUR_ACTIF.email);
    await service.requestPasswordReset(UTILISATEUR_ACTIF.email);

    assert.notEqual(calls.create[0].empreinte, calls.create[1].empreinte);
    assert.equal(calls.invalidateAllForUser.length, 2);
  });
});

describe("passwordResetService.resetPassword", () => {
  let hashCalls;

  beforeEach(() => {
    hashCalls = [];
    mock.method(bcrypt, "hash", async (password, rounds) => {
      hashCalls.push({ password, rounds });
      return "nouveau-hash";
    });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it("jeton valide : verrouille l'utilisateur puis le jeton, met à jour le mot de passe, invalide les jetons et notifie", async () => {
    const { service, events, calls } = setup();

    await service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc");

    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "findUtilisateurId",
      "lockUser",
      "findValid",
      "updatePassword",
      "invalidateAllForUser",
      "commit",
      "release",
    ]);
    assert.equal(calls.findUtilisateurId[0].empreinte, hashToken(TOKEN_VALIDE));
    assert.equal(calls.lockUser[0].id, 3);
    assert.equal(calls.findValid[0].empreinte, hashToken(TOKEN_VALIDE));
    assert.equal(calls.findValid[0].utilisateurId, 3);
    assert.deepEqual(
      { id: calls.updatePassword[0].id, hash: calls.updatePassword[0].hash },
      { id: 3, hash: "nouveau-hash" },
    );
    assert.equal(calls.invalidateAllForUser[0].id, 3);
    assert.equal(calls.changedEmails.length, 1);
    assert.deepEqual(calls.changedEmails[0], {
      to: UTILISATEUR_ACTIF.email,
      prenom: "Claire",
    });
    assert.equal(
      JSON.stringify(calls.changedEmails).includes("Abcd1234!abc"),
      false,
    );
  });

  it("hache avec bcrypt et un facteur de coût de 10", async () => {
    const { service } = setup();

    await service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc");

    assert.deepEqual(hashCalls, [{ password: "Abcd1234!abc", rounds: 10 }]);
  });

  for (const token of [undefined, null, "", "abc", "Z".repeat(64), { $ne: null }, ["x"]]) {
    it(`jeton au format invalide (${JSON.stringify(token)}) : refusé sans accès à la base`, async () => {
      const { service, events } = setup();

      await assert.rejects(
        () => service.resetPassword(token, "Abcd1234!abc"),
        { message: MESSAGE_LIEN_INVALIDE },
      );
      assert.deepEqual(events, []);
      assert.equal(hashCalls.length, 0);
    });
  }

  it("jeton inconnu : refusé sans verrouiller d'utilisateur", async () => {
    const { service, events, calls } = setup({ utilisateurIdDuJeton: null });

    await assert.rejects(
      () => service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc"),
      { message: MESSAGE_LIEN_INVALIDE },
    );
    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "findUtilisateurId",
      "rollback",
      "release",
    ]);
    assert.equal(calls.updatePassword.length, 0);
  });

  it("compte désactivé constaté après le verrou : refusé et transaction annulée", async () => {
    const { service, events, calls } = setup({
      compteVerrouille: { ...UTILISATEUR_ACTIF, actif: 0 },
    });

    await assert.rejects(
      () => service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc"),
      { message: MESSAGE_LIEN_INVALIDE },
    );
    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "findUtilisateurId",
      "lockUser",
      "rollback",
      "release",
    ]);
    assert.equal(calls.updatePassword.length, 0);
  });

  it("jeton expiré ou déjà utilisé (revérifié après le verrou) : refusé et transaction annulée", async () => {
    const { service, events, calls } = setup({ jeton: null });

    await assert.rejects(
      () => service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc"),
      { message: MESSAGE_LIEN_INVALIDE },
    );
    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "findUtilisateurId",
      "lockUser",
      "findValid",
      "rollback",
      "release",
    ]);
    assert.equal(calls.updatePassword.length, 0);
    assert.equal(calls.changedEmails.length, 0);
  });

  it("annule la transaction si l'invalidation des jetons échoue", async () => {
    const { service, events, calls } = setup({
      jetonOverrides: {
        invalidateAllForUser: async () => {
          events.push("invalidateAllForUser");
          throw new Error("panne SQL");
        },
      },
    });

    await assert.rejects(
      () => service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc"),
      { message: "panne SQL" },
    );
    assert.deepEqual(events, [
      "getConnection",
      "beginTransaction",
      "findUtilisateurId",
      "lockUser",
      "findValid",
      "updatePassword",
      "invalidateAllForUser",
      "rollback",
      "release",
    ]);
    assert.equal(calls.changedEmails.length, 0);
  });

  it("annule la transaction si le compte n'a pas pu être mis à jour", async () => {
    const { service, events } = setup({ updatePasswordResult: false });

    await assert.rejects(
      () => service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc"),
      { message: MESSAGE_LIEN_INVALIDE },
    );
    assert.ok(events.includes("rollback"));
    assert.ok(!events.includes("commit"));
  });

  it("un échec de la notification n'annule pas la modification déjà validée", async () => {
    const { service, events, logger } = setup({
      emailService: {
        sendPasswordChangedEmail: async () => {
          throw new Error("Resend indisponible");
        },
      },
    });

    await service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc");

    assert.ok(events.includes("commit"));
    assert.ok(!events.includes("rollback"));
    assert.equal(logger.errorCalls.length, 1);
  });

  describe("politique de mot de passe", () => {
    const REGLES = "Le mot de passe ne respecte pas les règles de sécurité.";
    const TROP_LONG = "Votre mot de passe est trop long. Veuillez le raccourcir.";

    async function attendreRefus(password, message) {
      const { service, events } = setup();

      await assert.rejects(() => service.resetPassword(TOKEN_VALIDE, password), {
        message,
      });
      assert.deepEqual(events, []);
      assert.equal(hashCalls.length, 0);
    }

    it("refuse un mot de passe conforme de 11 caractères", async () => {
      await attendreRefus("Abcd1234!ab", REGLES);
    });

    it("accepte un mot de passe conforme de 12 caractères", async () => {
      const { service } = setup();

      await service.resetPassword(TOKEN_VALIDE, "Abcd1234!abc");

      assert.equal(hashCalls[0].password, "Abcd1234!abc");
    });

    it("refuse les mots de passe qui ne respectent pas la composition", async () => {
      await attendreRefus("abcd1234!abc", REGLES); // sans majuscule
      await attendreRefus("ABCD1234!ABC", REGLES); // sans minuscule
      await attendreRefus("Abcdefgh!abc", REGLES); // sans chiffre
      await attendreRefus("Abcd1234abcd", REGLES); // sans caractère spécial
    });

    it("accepte un mot de passe conforme de 72 octets", async () => {
      const password = `Aa1!${"a".repeat(68)}`;
      assert.equal(Buffer.byteLength(password, "utf8"), 72);

      const { service } = setup();
      await service.resetPassword(TOKEN_VALIDE, password);

      assert.equal(hashCalls[0].password, password);
      assert.equal(hashCalls[0].rounds, 10);
    });

    it("refuse un mot de passe de 73 octets avec le message existant", async () => {
      const password = `Aa1!${"a".repeat(69)}`;
      assert.equal(Buffer.byteLength(password, "utf8"), 73);

      await attendreRefus(password, TROP_LONG);
    });

    it("refuse un mot de passe multioctet dépassant 72 octets UTF-8", async () => {
      const password = `Aa1!${"é".repeat(34)}b`;
      assert.equal(password.length, 39);
      assert.equal(Buffer.byteLength(password, "utf8"), 73);

      await attendreRefus(password, TROP_LONG);
    });

    it("refuse un mot de passe absent ou non textuel", async () => {
      await attendreRefus("", "Le mot de passe est obligatoire.");
      await attendreRefus(undefined, "Le mot de passe est obligatoire.");
      await attendreRefus({ length: 20 }, "Le mot de passe est obligatoire.");
    });
  });
});
