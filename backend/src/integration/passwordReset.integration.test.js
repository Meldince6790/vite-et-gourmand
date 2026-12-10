/**
 * Tests d'INTÉGRATION — vraie base MariaDB, aucun mock SQL.
 *
 * Vérifie ce que les tests unitaires ne peuvent pas prouver : transactions,
 * verrous FOR UPDATE, requêtes concurrentes, dates calculées par MariaDB et
 * parcours HTTP complet (routes, middlewares, contrôleurs, services).
 *
 * Ignorés si TEST_DB_NAME n'est pas défini. La base indiquée est SUPPRIMÉE
 * puis recréée à partir de database/vite_gourmand.sql : son nom doit donc
 * se terminer par « _test ». Ne jamais pointer vers la base de l'application.
 *
 * Exemple :
 *   TEST_DB_HOST=127.0.0.1 TEST_DB_PORT=3307 TEST_DB_USER=root \
 *   TEST_DB_PASSWORD=... TEST_DB_NAME=vite_gourmand_test npm run test:integration
 */
const { describe, it, before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const TEST_DB_NAME = process.env.TEST_DB_NAME;
const actif = Boolean(TEST_DB_NAME);

if (actif && !/^[a-z0-9_]+_test$/.test(TEST_DB_NAME)) {
  throw new Error("TEST_DB_NAME doit se terminer par _test.");
}

if (actif) {
  // Le pool de l'application (config/database.js) lit ces variables au chargement.
  process.env.DB_HOST = process.env.TEST_DB_HOST || "127.0.0.1";
  process.env.DB_PORT = process.env.TEST_DB_PORT || "3306";
  process.env.DB_USER = process.env.TEST_DB_USER || "root";
  process.env.DB_PASSWORD = process.env.TEST_DB_PASSWORD || "";
  process.env.DB_NAME = TEST_DB_NAME;
}

process.env.JWT_SECRET = "integration-test-secret";
process.env.JWT_EXPIRES = "1h";
process.env.FRONTEND_URL = "http://localhost:5173";
process.env.EMAIL_PROVIDER = "log";

const crypto = require("node:crypto");
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const express = require("express");

const database = require("../config/database");
const authService = require("../services/auth.service");
const emailService = require("../services/email.service");
const JetonReinitialisation = require("../models/jetonReinitialisation.model");
const { loadActiveUserFromToken } = require("../middlewares/activeUser");
const {
  createPasswordResetService,
  MESSAGE_LIEN_INVALIDE,
} = require("../services/passwordReset.service");

const ANCIEN_MOT_DE_PASSE = "AncienMotDePasse1!";
const silentLogger = { error() {}, info() {}, warn() {}, log() {} };

let compteur = 0;

function emailUnique(prefixe) {
  compteur += 1;
  return `${prefixe}${compteur}@integration.test`;
}

async function query(sql, params = []) {
  const [rows] = await database.query(sql, params);
  return rows;
}

async function creerUtilisateur({
  password = ANCIEN_MOT_DE_PASSE,
  actif: estActif = 1,
  roleId = 1,
  prefixe = "client",
} = {}) {
  const email = emailUnique(prefixe);
  const hash = await bcrypt.hash(password, 10);
  const result = await query(
    `INSERT INTO utilisateur (email, password, nom, prenom, role_id, actif)
     VALUES (?, ?, 'Test', 'Claire', ?, ?)`,
    [email, hash, roleId, estActif],
  );

  return { utilisateur_id: result.insertId, email, password };
}

async function lireUtilisateur(id) {
  const rows = await query(
    "SELECT password, version_session, actif FROM utilisateur WHERE utilisateur_id = ?",
    [id],
  );
  return rows[0];
}

async function lireJetons(id) {
  return query(
    `SELECT *, TIMESTAMPDIFF(MINUTE, date_creation, date_expiration) AS duree
     FROM jeton_reinitialisation
     WHERE utilisateur_id = ?
     ORDER BY jeton_reinitialisation_id`,
    [id],
  );
}

async function compterJetonsValides(id) {
  const rows = await query(
    `SELECT COUNT(*) AS n FROM jeton_reinitialisation
     WHERE utilisateur_id = ? AND date_invalidation IS NULL AND date_expiration > NOW()`,
    [id],
  );
  return Number(rows[0].n);
}

async function compterInterblocages() {
  const rows = await query("SHOW GLOBAL STATUS LIKE 'Innodb_deadlocks'");
  return Number(rows[0].Value);
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function createService(overrides = {}) {
  const envois = [];
  const service = createPasswordResetService({
    frontendUrl: "http://localhost:5173",
    logger: silentLogger,
    emailService: {
      sendPasswordResetEmail: async (payload) => {
        envois.push({ type: "reset", ...payload });
      },
      sendPasswordChangedEmail: async (payload) => {
        envois.push({ type: "changed", ...payload });
      },
    },
    ...overrides,
  });

  return { service, envois };
}

async function demanderJeton(service, envois, email) {
  await service.requestPasswordReset(email);
  const dernier = envois.filter((envoi) => envoi.type === "reset").at(-1);
  return dernier.lien.split("#token=")[1];
}

describe("réinitialisation du mot de passe — intégration MariaDB", {
  skip: actif ? false : "TEST_DB_NAME non défini",
}, () => {
  before(async () => {
    const admin = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      multipleStatements: true,
    });

    const schema = fs.readFileSync(
      path.join(__dirname, "..", "..", "..", "database", "vite_gourmand.sql"),
      "utf8",
    );

    await admin.query(`DROP DATABASE IF EXISTS \`${TEST_DB_NAME}\``);
    await admin.query(
      `CREATE DATABASE \`${TEST_DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`,
    );
    await admin.query(`USE \`${TEST_DB_NAME}\``);
    await admin.query(schema);
    await admin.end();
  });

  after(async () => {
    await database.end().catch(() => {});
  });

  describe("demande de réinitialisation", () => {
    it("compte actif : seule l'empreinte SHA-256 est stockée, valable 30 minutes", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();

      const token = await demanderJeton(service, envois, utilisateur.email);
      const jetons = await lireJetons(utilisateur.utilisateur_id);

      assert.match(token, /^[a-f0-9]{64}$/);
      assert.equal(jetons.length, 1);
      assert.equal(jetons[0].empreinte_jeton, sha256(token));
      assert.equal(Number(jetons[0].duree), 30);
      assert.equal(jetons[0].date_invalidation, null);
      assert.equal(JSON.stringify(jetons).includes(token), false);
      assert.equal(envois[0].to, utilisateur.email);
    });

    it("compte inconnu : aucune ligne créée et aucun e-mail", async () => {
      const { service, envois } = createService();
      const avant = await query("SELECT COUNT(*) AS n FROM jeton_reinitialisation");

      await service.requestPasswordReset("inconnu@integration.test");

      const apres = await query("SELECT COUNT(*) AS n FROM jeton_reinitialisation");
      assert.equal(Number(apres[0].n), Number(avant[0].n));
      assert.equal(envois.length, 0);
    });

    it("compte désactivé : aucune ligne créée et aucun e-mail", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur({ actif: 0, roleId: 2 });

      await service.requestPasswordReset(utilisateur.email);

      assert.equal((await lireJetons(utilisateur.utilisateur_id)).length, 0);
      assert.equal(envois.length, 0);
    });

    it("nouvelle demande : l'ancien jeton est invalidé puis refusé", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();

      const premier = await demanderJeton(service, envois, utilisateur.email);
      const second = await demanderJeton(service, envois, utilisateur.email);
      const jetons = await lireJetons(utilisateur.utilisateur_id);

      assert.equal(jetons.length, 2);
      assert.notEqual(jetons[0].date_invalidation, null);
      assert.equal(jetons[1].date_invalidation, null);

      await assert.rejects(
        () => service.resetPassword(premier, "NouveauMotDePasse1!"),
        { message: MESSAGE_LIEN_INVALIDE },
      );
      await service.resetPassword(second, "NouveauMotDePasse1!");
    });
  });

  describe("consommation du jeton", () => {
    it("jeton valide : mot de passe haché (bcrypt, coût 10), sessions et jetons invalidés, notification", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();
      const token = await demanderJeton(service, envois, utilisateur.email);

      // Jeton supplémentaire encore valide (ex. demande concurrente)
      await JetonReinitialisation.create(
        utilisateur.utilisateur_id,
        sha256("autre-jeton"),
        30,
      );

      await service.resetPassword(token, "NouveauMotDePasse1!");

      const compte = await lireUtilisateur(utilisateur.utilisateur_id);
      assert.match(compte.password, /^\$2b\$10\$/);
      assert.equal(await bcrypt.compare("NouveauMotDePasse1!", compte.password), true);
      assert.equal(compte.version_session, 1);

      const jetons = await lireJetons(utilisateur.utilisateur_id);
      assert.ok(jetons.every((jeton) => jeton.date_invalidation !== null));

      const notification = envois.find((envoi) => envoi.type === "changed");
      assert.deepEqual(notification, {
        type: "changed",
        to: utilisateur.email,
        prenom: "Claire",
      });
    });

    it("jeton déjà utilisé : refusé", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();
      const token = await demanderJeton(service, envois, utilisateur.email);

      await service.resetPassword(token, "NouveauMotDePasse1!");

      await assert.rejects(
        () => service.resetPassword(token, "EncoreUnAutre1!xx"),
        { message: MESSAGE_LIEN_INVALIDE },
      );
      const compte = await lireUtilisateur(utilisateur.utilisateur_id);
      assert.equal(await bcrypt.compare("NouveauMotDePasse1!", compte.password), true);
    });

    it("jeton expiré : refusé et mot de passe inchangé", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();
      const token = await demanderJeton(service, envois, utilisateur.email);

      await query(
        `UPDATE jeton_reinitialisation
         SET date_expiration = DATE_SUB(NOW(), INTERVAL 1 MINUTE)
         WHERE utilisateur_id = ?`,
        [utilisateur.utilisateur_id],
      );

      await assert.rejects(
        () => service.resetPassword(token, "NouveauMotDePasse1!"),
        { message: MESSAGE_LIEN_INVALIDE },
      );
      const compte = await lireUtilisateur(utilisateur.utilisateur_id);
      assert.equal(await bcrypt.compare(ANCIEN_MOT_DE_PASSE, compte.password), true);
      assert.equal(compte.version_session, 0);
    });

    it("jeton inconnu (format valide) : refusé", async () => {
      const { service } = createService();

      await assert.rejects(
        () => service.resetPassword("d".repeat(64), "NouveauMotDePasse1!"),
        { message: MESSAGE_LIEN_INVALIDE },
      );
    });

    it("compte désactivé après la demande : refusé", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur({ roleId: 2 });
      const token = await demanderJeton(service, envois, utilisateur.email);

      await query("UPDATE utilisateur SET actif = 0 WHERE utilisateur_id = ?", [
        utilisateur.utilisateur_id,
      ]);

      await assert.rejects(
        () => service.resetPassword(token, "NouveauMotDePasse1!"),
        { message: MESSAGE_LIEN_INVALIDE },
      );
      const compte = await lireUtilisateur(utilisateur.utilisateur_id);
      assert.equal(await bcrypt.compare(ANCIEN_MOT_DE_PASSE, compte.password), true);
    });

    it("10 tentatives simultanées avec le même jeton : une seule réussit", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();
      const token = await demanderJeton(service, envois, utilisateur.email);

      const motsDePasse = Array.from(
        { length: 10 },
        (_, index) => `Concurrent${index}!Abcd`,
      );
      const resultats = await Promise.allSettled(
        motsDePasse.map((password) => service.resetPassword(token, password)),
      );

      const reussites = resultats.filter((r) => r.status === "fulfilled");
      const echecs = resultats.filter((r) => r.status === "rejected");

      assert.equal(reussites.length, 1);
      assert.equal(echecs.length, 9);
      assert.ok(
        echecs.every((r) => r.reason.message === MESSAGE_LIEN_INVALIDE),
      );

      const compte = await lireUtilisateur(utilisateur.utilisateur_id);
      assert.equal(compte.version_session, 1);

      const gagnant = motsDePasse[resultats.findIndex((r) => r.status === "fulfilled")];
      assert.equal(await bcrypt.compare(gagnant, compte.password), true);
      assert.equal(
        envois.filter((envoi) => envoi.type === "changed").length,
        1,
      );
    });

    it("échec en cours de transaction : ROLLBACK réel, rien n'est modifié", async () => {
      const utilisateur = await creerUtilisateur();
      const { service: serviceNormal, envois } = createService();
      const token = await demanderJeton(serviceNormal, envois, utilisateur.email);

      const { service: serviceEnPanne } = createService({
        jetonModel: {
          ...JetonReinitialisation,
          invalidateAllForUser: async () => {
            throw new Error("panne simulée après la mise à jour du mot de passe");
          },
        },
      });

      await assert.rejects(
        () => serviceEnPanne.resetPassword(token, "NouveauMotDePasse1!"),
        { message: "panne simulée après la mise à jour du mot de passe" },
      );

      const compte = await lireUtilisateur(utilisateur.utilisateur_id);
      assert.equal(await bcrypt.compare(ANCIEN_MOT_DE_PASSE, compte.password), true);
      assert.equal(compte.version_session, 0);
      const jetons = await lireJetons(utilisateur.utilisateur_id);
      assert.equal(jetons[0].date_invalidation, null);

      // Le jeton est resté utilisable : la transaction a bien été annulée
      await serviceNormal.resetPassword(token, "NouveauMotDePasse1!");
    });
  });

  // Les scénarios appellent directement le service : les limiteurs HTTP
  // ne peuvent pas empêcher l'exécution des requêtes concurrentes.
  describe("concurrence et ordre des verrous", () => {
    const REPETITIONS = 5;

    function erreursTechniques(resultats) {
      return resultats
        .filter((r) => r.status === "rejected")
        .map((r) => r.reason)
        .filter((erreur) => erreur.message !== MESSAGE_LIEN_INVALIDE);
    }

    it("8 demandes simultanées sans jeton existant : aucune erreur, un seul jeton valide", async () => {
      const interblocagesAvant = await compterInterblocages();

      for (let i = 0; i < REPETITIONS; i += 1) {
        const { service, envois } = createService();
        const utilisateur = await creerUtilisateur();

        const resultats = await Promise.allSettled(
          Array.from({ length: 8 }, () =>
            service.requestPasswordReset(utilisateur.email),
          ),
        );

        assert.deepEqual(erreursTechniques(resultats).map((e) => e.message), []);
        assert.equal(await compterJetonsValides(utilisateur.utilisateur_id), 1);
        assert.equal((await lireJetons(utilisateur.utilisateur_id)).length, 8);

        const [valide] = await query(
          `SELECT empreinte_jeton FROM jeton_reinitialisation
           WHERE utilisateur_id = ? AND date_invalidation IS NULL`,
          [utilisateur.utilisateur_id],
        );
        const empreintesEnvoyees = envois.map((e) => sha256(e.lien.split("#token=")[1]));
        assert.ok(empreintesEnvoyees.includes(valide.empreinte_jeton));
      }

      assert.equal(await compterInterblocages(), interblocagesAvant);
    });

    it("8 demandes simultanées avec un jeton existant : aucune erreur, un seul jeton valide", async () => {
      const interblocagesAvant = await compterInterblocages();

      for (let i = 0; i < REPETITIONS; i += 1) {
        const { service, envois } = createService();
        const utilisateur = await creerUtilisateur();
        const ancien = await demanderJeton(service, envois, utilisateur.email);

        const resultats = await Promise.allSettled(
          Array.from({ length: 8 }, () =>
            service.requestPasswordReset(utilisateur.email),
          ),
        );

        assert.deepEqual(erreursTechniques(resultats).map((e) => e.message), []);
        assert.equal(await compterJetonsValides(utilisateur.utilisateur_id), 1);
        await assert.rejects(
          () => service.resetPassword(ancien, "NouveauMotDePasse1!"),
          { message: MESSAGE_LIEN_INVALIDE },
        );
      }

      assert.equal(await compterInterblocages(), interblocagesAvant);
    });

    it("consommation simultanée de deux jetons distincts du même compte : une seule réussit, sans interblocage", async () => {
      const interblocagesAvant = await compterInterblocages();

      for (let i = 0; i < REPETITIONS; i += 1) {
        const { service } = createService();
        const utilisateur = await creerUtilisateur();
        const jetons = ["e", "f"].map((c) => `${c.repeat(63)}${i}`);

        // Deux jetons valides en même temps (insérés sans passer par la demande)
        for (const jeton of jetons) {
          await JetonReinitialisation.create(utilisateur.utilisateur_id, sha256(jeton), 30);
        }

        const resultats = await Promise.allSettled([
          service.resetPassword(jetons[0], "PremierMotDePasse1!"),
          service.resetPassword(jetons[1], "SecondMotDePasse1!"),
        ]);

        assert.deepEqual(erreursTechniques(resultats).map((e) => e.message), []);
        assert.equal(resultats.filter((r) => r.status === "fulfilled").length, 1);

        const compte = await lireUtilisateur(utilisateur.utilisateur_id);
        assert.equal(compte.version_session, 1);
        assert.equal(await compterJetonsValides(utilisateur.utilisateur_id), 0);
      }

      assert.equal(await compterInterblocages(), interblocagesAvant);
    });

    it("demande concurrente à une consommation : état final cohérent, sans interblocage", async () => {
      const interblocagesAvant = await compterInterblocages();

      for (let i = 0; i < REPETITIONS; i += 1) {
        const { service, envois } = createService();
        const utilisateur = await creerUtilisateur();
        const token = await demanderJeton(service, envois, utilisateur.email);

        const [reinitialisation, demande] = await Promise.allSettled([
          service.resetPassword(token, "NouveauMotDePasse1!"),
          service.requestPasswordReset(utilisateur.email),
        ]);

        assert.equal(demande.status, "fulfilled", demande.reason?.message);
        assert.deepEqual(erreursTechniques([reinitialisation]).map((e) => e.message), []);
        // Quel que soit l'ordre, seul le jeton de la nouvelle demande reste valide
        assert.equal(await compterJetonsValides(utilisateur.utilisateur_id), 1);

        const compte = await lireUtilisateur(utilisateur.utilisateur_id);
        if (reinitialisation.status === "fulfilled") {
          assert.equal(compte.version_session, 1);
          assert.equal(await bcrypt.compare("NouveauMotDePasse1!", compte.password), true);
        } else {
          assert.equal(compte.version_session, 0);
          assert.equal(await bcrypt.compare(ANCIEN_MOT_DE_PASSE, compte.password), true);
        }
      }

      assert.equal(await compterInterblocages(), interblocagesAvant);
    });

    it("échec pendant une demande : ROLLBACK, l'ancien jeton reste valide", async () => {
      const utilisateur = await creerUtilisateur();
      const { service: serviceNormal, envois } = createService();
      const ancien = await demanderJeton(serviceNormal, envois, utilisateur.email);

      const { service: serviceEnPanne } = createService({
        jetonModel: {
          ...JetonReinitialisation,
          create: async () => {
            throw new Error("panne simulée après l'invalidation");
          },
        },
      });

      await assert.rejects(
        () => serviceEnPanne.requestPasswordReset(utilisateur.email),
        { message: "panne simulée après l'invalidation" },
      );

      assert.equal(await compterJetonsValides(utilisateur.utilisateur_id), 1);
      await serviceNormal.resetPassword(ancien, "NouveauMotDePasse1!");
    });
  });

  describe("authentification après réinitialisation", () => {
    it("nouveau mot de passe accepté, ancien refusé, anciennes sessions révoquées, autres comptes conservés", async () => {
      const { service, envois } = createService();
      const utilisateur = await creerUtilisateur();
      const autre = await creerUtilisateur();

      const ancienneSession = await authService.login(utilisateur.email, ANCIEN_MOT_DE_PASSE);
      const sessionAutre = await authService.login(autre.email, ANCIEN_MOT_DE_PASSE);

      const token = await demanderJeton(service, envois, utilisateur.email);
      await service.resetPassword(token, "NouveauMotDePasse1!");

      await assert.rejects(
        () => authService.login(utilisateur.email, ANCIEN_MOT_DE_PASSE),
        { message: "Identifiants incorrects." },
      );
      const nouvelleSession = await authService.login(utilisateur.email, "NouveauMotDePasse1!");

      const verifier = (session) =>
        loadActiveUserFromToken(jwt.verify(session.token, process.env.JWT_SECRET));

      assert.equal(await verifier(ancienneSession), null);
      assert.equal((await verifier(nouvelleSession)).utilisateur_id, utilisateur.utilisateur_id);
      assert.equal((await verifier(sessionAutre)).utilisateur_id, autre.utilisateur_id);
    });

    it("compatibilité : un ancien compte avec un mot de passe de 10 caractères peut se connecter", async () => {
      const ancien = await creerUtilisateur({ password: "Ancien1!ab" });

      const session = await authService.login(ancien.email, "Ancien1!ab");

      assert.ok(session.token);
    });

    it("compatibilité : un JWT émis avant la migration (sans version_session) reste valide", async () => {
      const utilisateur = await creerUtilisateur();
      const ancienJwt = jwt.sign(
        { utilisateur_id: utilisateur.utilisateur_id, role_id: 1, email: utilisateur.email },
        process.env.JWT_SECRET,
      );

      const resultat = await loadActiveUserFromToken(
        jwt.verify(ancienJwt, process.env.JWT_SECRET),
      );

      assert.equal(resultat.utilisateur_id, utilisateur.utilisateur_id);
    });
  });

  describe("parcours HTTP complet (routes réelles)", () => {
    let server;
    let baseUrl;

    before(async () => {
      const app = express();
      app.use(express.json({ limit: "100kb" }));
      app.use("/", require("../routes"));

      await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", resolve);
      });
      baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
      mock.restoreAll();
      await new Promise((resolve) => server.close(resolve));
    });

    async function appel(methode, chemin, { body, token } = {}) {
      const response = await fetch(`${baseUrl}${chemin}`, {
        method: methode,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      return { status: response.status, body: await response.json() };
    }

    it("demande, e-mail, nouveau mot de passe, révocation des sessions, connexion", async () => {
      const liens = [];
      mock.method(emailService, "sendPasswordResetEmail", async ({ lien }) => {
        liens.push(lien);
        return { ok: true };
      });
      mock.method(emailService, "sendPasswordChangedEmail", async () => ({ ok: true }));

      const utilisateur = await creerUtilisateur();

      const connexion = await appel("POST", "/auth/login", {
        body: { email: utilisateur.email, password: ANCIEN_MOT_DE_PASSE },
      });
      assert.equal(connexion.status, 200);
      assert.equal(
        (await appel("GET", "/utilisateurs/me", { token: connexion.body.token })).status,
        200,
      );

      const demande = await appel("POST", "/auth/mot-de-passe-oublie", {
        body: { email: utilisateur.email },
      });
      const demandeInconnue = await appel("POST", "/auth/mot-de-passe-oublie", {
        body: { email: "personne@integration.test" },
      });
      assert.equal(demande.status, 200);
      assert.deepEqual(demandeInconnue, demande);

      for (let i = 0; i < 50 && liens.length === 0; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      assert.equal(liens.length, 1);
      assert.ok(liens[0].startsWith("http://localhost:5173/reinitialiser-mot-de-passe#token="));
      const token = liens[0].split("#token=")[1];

      const tropCourt = await appel("POST", "/auth/reinitialisation-mot-de-passe", {
        body: { token, password: "Abcd1234!ab" },
      });
      assert.equal(tropCourt.status, 400);
      assert.equal(tropCourt.body.message, "Le mot de passe ne respecte pas les règles de sécurité.");

      const reinitialisation = await appel("POST", "/auth/reinitialisation-mot-de-passe", {
        body: { token, password: "NouveauMotDePasse1!" },
      });
      assert.equal(reinitialisation.status, 200);

      const rejeu = await appel("POST", "/auth/reinitialisation-mot-de-passe", {
        body: { token, password: "NouveauMotDePasse2!" },
      });
      assert.equal(rejeu.status, 400);
      assert.equal(rejeu.body.message, MESSAGE_LIEN_INVALIDE);

      assert.equal(
        (await appel("GET", "/utilisateurs/me", { token: connexion.body.token })).status,
        401,
      );
      assert.equal(
        (await appel("POST", "/auth/login", {
          body: { email: utilisateur.email, password: ANCIEN_MOT_DE_PASSE },
        })).status,
        401,
      );

      const nouvelleConnexion = await appel("POST", "/auth/login", {
        body: { email: utilisateur.email, password: "NouveauMotDePasse1!" },
      });
      assert.equal(nouvelleConnexion.status, 200);
      assert.equal(
        (await appel("GET", "/utilisateurs/me", { token: nouvelleConnexion.body.token })).status,
        200,
      );
    });

    it("non-régression : inscription, création d'employé par l'admin, contrôle des rôles", async () => {
      mock.method(emailService, "sendWelcomeEmail", async () => ({ ok: true }));

      const emailClient = emailUnique("inscription");
      const inscription = await appel("POST", "/utilisateurs", {
        body: {
          nom: "Durand",
          prenom: "Claire",
          email: emailClient,
          password: "Abcd1234!abc",
        },
      });
      assert.equal(inscription.status, 201);

      const admin = await creerUtilisateur({ roleId: 3, prefixe: "admin" });
      const sessionAdmin = await authService.login(admin.email, ANCIEN_MOT_DE_PASSE);
      const sessionClient = await authService.login(emailClient, "Abcd1234!abc");

      const emailEmploye = emailUnique("employe");
      const refus = await appel("POST", "/utilisateurs/employe", {
        token: sessionClient.token,
        body: { email: emailEmploye, password: "Abcd1234!abc" },
      });
      assert.equal(refus.status, 403);

      const creation = await appel("POST", "/utilisateurs/employe", {
        token: sessionAdmin.token,
        body: { email: emailEmploye, password: "Abcd1234!abc", nom: "Martin", prenom: "Julie" },
      });
      assert.equal(creation.status, 201);

      const sessionEmploye = await authService.login(emailEmploye, "Abcd1234!abc");
      assert.equal(sessionEmploye.role_id, 2);
    });
  });
});
