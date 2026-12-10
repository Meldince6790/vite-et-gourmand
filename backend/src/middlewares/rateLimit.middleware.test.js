/**
 * Vérifie la configuration réelle des limiteurs de la réinitialisation
 * du mot de passe, via un petit serveur Express local (port éphémère).
 */
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const {
  forgotPasswordRateLimiter,
  forgotPasswordEmailRateLimiter,
  resetPasswordRateLimiter,
} = require("./rateLimit.middleware");

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  const ok = (req, res) => res.status(200).json({ ok: true });

  app.post("/ip", forgotPasswordRateLimiter, ok);
  app.post("/email", forgotPasswordEmailRateLimiter, ok);
  app.post("/reset", resetPasswordRateLimiter, ok);

  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function post(path, body = {}) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("limitation des demandes de réinitialisation", () => {
  it("par IP : 5 demandes acceptées puis 429", async () => {
    for (let i = 0; i < 5; i += 1) {
      const response = await post("/ip", { email: `ip${i}@example.com` });
      assert.equal(response.status, 200);
    }

    const response = await post("/ip", { email: "ip-final@example.com" });
    assert.equal(response.status, 429);
    assert.deepEqual(await response.json(), {
      message:
        "Trop de demandes de réinitialisation. Réessayez dans quelques minutes.",
    });
  });

  it("par adresse e-mail (casse et espaces ignorés) : 3 demandes puis 429, même pour une adresse inconnue", async () => {
    const variantes = [
      "victime@example.com",
      " VICTIME@example.com",
      "Victime@Example.com ",
    ];

    for (const email of variantes) {
      assert.equal((await post("/email", { email })).status, 200);
    }

    assert.equal(
      (await post("/email", { email: "victime@example.com" })).status,
      429,
    );
    assert.equal(
      (await post("/email", { email: "autre@example.com" })).status,
      200,
    );
  });
});

describe("limitation des tentatives de consommation des jetons", () => {
  it("10 tentatives acceptées puis 429", async () => {
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await post("/reset")).status, 200);
    }

    const response = await post("/reset");
    assert.equal(response.status, 429);
    assert.match((await response.json()).message, /Trop de tentatives/);
  });
});
