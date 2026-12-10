/**
 * Tests UNITAIRES (mocks) du contrôleur d'authentification :
 * demande et réalisation de la réinitialisation du mot de passe.
 */
const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");

const database = require("../config/database");
const {
  createAuthController,
  MESSAGE_DEMANDE_PRISE_EN_COMPTE,
} = require("./auth.controller");
const {
  createPasswordResetService,
  MESSAGE_LIEN_INVALIDE,
} = require("../services/passwordReset.service");

function createMockResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function createLogger() {
  const logger = {
    errorCalls: [],
    error: (...args) => logger.errorCalls.push(args),
  };
  return logger;
}

// Service réel, dépendances simulées : seul le modèle utilisateur varie.
function createRealServiceFor(utilisateur, emailCalls) {
  return createPasswordResetService({
    frontendUrl: "http://localhost:5173",
    logger: createLogger(),
    database: {
      getConnection: async () => ({
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
      }),
    },
    utilisateurModel: {
      findByEmail: async () => utilisateur,
      findByIdForUpdate: async () => utilisateur,
    },
    jetonModel: {
      invalidateAllForUser: async () => 0,
      create: async () => 1,
    },
    emailService: {
      sendPasswordResetEmail: async (payload) => {
        emailCalls.push(payload);
        return { ok: true };
      },
    },
  });
}

after(async () => {
  await database.end().catch(() => {});
});

describe("authController.forgotPassword", () => {
  it("renvoie une réponse identique pour un compte actif, inconnu ou désactivé", async () => {
    const cas = {
      actif: { utilisateur_id: 3, email: "a@b.fr", prenom: "A", actif: 1 },
      inconnu: undefined,
      desactive: { utilisateur_id: 4, email: "a@b.fr", prenom: "A", actif: 0 },
    };
    const reponses = {};
    const envois = {};

    for (const [nom, utilisateur] of Object.entries(cas)) {
      envois[nom] = [];
      const controller = createAuthController({
        passwordResetService: createRealServiceFor(utilisateur, envois[nom]),
        logger: createLogger(),
      });
      const res = createMockResponse();

      await controller.forgotPassword({ body: { email: "a@b.fr" } }, res);
      // Laisse le traitement en arrière-plan se terminer
      await new Promise((resolve) => setImmediate(resolve));

      reponses[nom] = { status: res.statusCode, body: res.body };
    }

    assert.deepEqual(reponses.actif, {
      status: 200,
      body: { message: MESSAGE_DEMANDE_PRISE_EN_COMPTE },
    });
    assert.deepEqual(reponses.inconnu, reponses.actif);
    assert.deepEqual(reponses.desactive, reponses.actif);

    assert.equal(envois.actif.length, 1);
    assert.equal(envois.inconnu.length, 0);
    assert.equal(envois.desactive.length, 0);
  });

  it("répond sans attendre la fin du traitement (pas d'écart de temps exploitable)", async () => {
    let traitementTermine = false;
    const controller = createAuthController({
      passwordResetService: {
        // Simule un traitement lent (base + envoi d'e-mail) qui ne se termine jamais
        requestPasswordReset: () =>
          new Promise(() => {}).finally(() => {
            traitementTermine = true;
          }),
      },
      logger: createLogger(),
    });
    const res = createMockResponse();

    await controller.forgotPassword({ body: { email: "a@b.fr" } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(traitementTermine, false);
  });

  it("une erreur du traitement en arrière-plan est journalisée sans changer la réponse", async () => {
    const logger = createLogger();
    const controller = createAuthController({
      passwordResetService: {
        requestPasswordReset: async () => {
          throw new Error("panne SQL");
        },
      },
      logger,
    });
    const res = createMockResponse();

    await controller.forgotPassword({ body: { email: "a@b.fr" } }, res);
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { message: MESSAGE_DEMANDE_PRISE_EN_COMPTE });
    assert.equal(logger.errorCalls.length, 1);
    assert.equal(logger.errorCalls[0][1], "panne SQL");
  });

  it("échec d'envoi de l'e-mail : même réponse générique", async () => {
    const service = createPasswordResetService({
      frontendUrl: "http://localhost:5173",
      logger: createLogger(),
      database: {
        getConnection: async () => ({
          beginTransaction: async () => {},
          commit: async () => {},
          rollback: async () => {},
          release: () => {},
        }),
      },
      utilisateurModel: {
        findByEmail: async () => ({
          utilisateur_id: 3,
          email: "a@b.fr",
          actif: 1,
        }),
        findByIdForUpdate: async () => ({
          utilisateur_id: 3,
          email: "a@b.fr",
          actif: 1,
        }),
      },
      jetonModel: { invalidateAllForUser: async () => 0, create: async () => 1 },
      emailService: {
        sendPasswordResetEmail: async () => {
          throw new Error("Resend indisponible");
        },
      },
    });
    const controller = createAuthController({
      passwordResetService: service,
      logger: createLogger(),
    });
    const res = createMockResponse();

    await controller.forgotPassword({ body: { email: "a@b.fr" } }, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { message: MESSAGE_DEMANDE_PRISE_EN_COMPTE });
  });

  for (const body of [{}, { email: "" }, { email: "invalide" }, { email: { $ne: null } }, { email: ["a@b.fr"] }, null]) {
    it(`refuse une adresse invalide (${JSON.stringify(body)}) sans lancer de traitement`, async () => {
      const controller = createAuthController({
        passwordResetService: {
          requestPasswordReset: async () => {
            throw new Error("ne doit pas être appelé");
          },
        },
        logger: createLogger(),
      });
      const res = createMockResponse();

      await controller.forgotPassword({ body }, res);

      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, { message: "L'adresse e-mail est invalide." });
    });
  }

  it("transmet l'adresse sans espaces superflus", async () => {
    let recue;
    const controller = createAuthController({
      passwordResetService: {
        requestPasswordReset: async (email) => {
          recue = email;
        },
      },
      logger: createLogger(),
    });

    await controller.forgotPassword(
      { body: { email: "  client@example.com " } },
      createMockResponse(),
    );

    assert.equal(recue, "client@example.com");
  });
});

describe("authController.resetPassword", () => {
  it("renvoie 200 en cas de succès", async () => {
    const controller = createAuthController({
      passwordResetService: { resetPassword: async () => {} },
      logger: createLogger(),
    });
    const res = createMockResponse();

    await controller.resetPassword(
      { body: { token: "a".repeat(64), password: "Abcd1234!abc" } },
      res,
    );

    assert.equal(res.statusCode, 200);
    assert.match(res.body.message, /Vous pouvez maintenant vous connecter/);
  });

  for (const message of [
    MESSAGE_LIEN_INVALIDE,
    "Le mot de passe est obligatoire.",
    "Le mot de passe ne respecte pas les règles de sécurité.",
    "Votre mot de passe est trop long. Veuillez le raccourcir.",
  ]) {
    it(`renvoie 400 avec le message métier : ${message.slice(0, 40)}…`, async () => {
      const controller = createAuthController({
        passwordResetService: {
          resetPassword: async () => {
            throw new Error(message);
          },
        },
        logger: createLogger(),
      });
      const res = createMockResponse();

      await controller.resetPassword({ body: {} }, res);

      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, { message });
    });
  }

  it("masque une erreur technique (500) et ne journalise ni le jeton ni le mot de passe", async () => {
    const logger = createLogger();
    const token = "c".repeat(64);
    const controller = createAuthController({
      passwordResetService: {
        resetPassword: async () => {
          throw Object.assign(new Error("Lock wait timeout exceeded"), {
            code: "ER_LOCK_WAIT_TIMEOUT",
            sql: "UPDATE utilisateur SET password = '$2b$10$...' WHERE ...",
          });
        },
      },
      logger,
    });
    const res = createMockResponse();

    await controller.resetPassword(
      { body: { token, password: "Abcd1234!abc" } },
      res,
    );

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { message: "Erreur interne du serveur." });
    const journal = JSON.stringify(logger.errorCalls);
    assert.equal(journal.includes(token), false);
    assert.equal(journal.includes("Abcd1234!abc"), false);
    assert.equal(journal.includes("$2b$10$"), false);
  });
});

describe("authController.login (non-régression)", () => {
  it("renvoie 401 pour des identifiants incorrects", async () => {
    const controller = createAuthController({
      authService: {
        login: async () => {
          throw new Error("Identifiants incorrects.");
        },
      },
      logger: createLogger(),
    });
    const res = createMockResponse();

    await controller.login({ body: { email: "a@b.fr", password: "x" } }, res);

    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { message: "Identifiants incorrects." });
  });
});
