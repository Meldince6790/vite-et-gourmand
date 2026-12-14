const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");

const statistiqueService = require("../services/statistique.service");
const statistiqueController = require("./statistique.controller");

const filtreDOrigine = statistiqueService.getChiffreAffairesFiltre;

function reponse() {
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

describe("chiffre d'affaires filtré", () => {
  afterEach(() => {
    statistiqueService.getChiffreAffairesFiltre = filtreDOrigine;
  });

  it("renvoie 400 sans interroger les statistiques si le filtre est invalide", async () => {
    let appels = 0;
    statistiqueService.getChiffreAffairesFiltre = async () => {
      appels += 1;
      return [];
    };
    const res = reponse();

    await statistiqueController.getChiffreAffairesFiltre(
      { query: { periode_debut: "2026-07" } },
      res,
    );

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /début et la période de fin/);
    assert.equal(appels, 0);
  });

  it("renvoie 200 et un tableau vide lorsqu'aucune donnée ne correspond", async () => {
    statistiqueService.getChiffreAffairesFiltre = async (filtres) => {
      assert.deepEqual(filtres, {
        menu_id: undefined,
        periode_debut: "2026-01",
        periode_fin: "2026-02",
      });
      return [];
    };
    const res = reponse();

    await statistiqueController.getChiffreAffairesFiltre(
      { query: { periode_debut: "2026-01", periode_fin: "2026-02" } },
      res,
    );

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, []);
  });

  it("conserve un chiffre d'affaires égal à zéro", async () => {
    statistiqueService.getChiffreAffairesFiltre = async () => [
      { menu: "Menu Végétarien Gourmand", chiffre_affaires: 0 },
    ];
    const res = reponse();

    await statistiqueController.getChiffreAffairesFiltre(
      { query: { menu_id: "2" } },
      res,
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body[0].chiffre_affaires, 0);
  });

  it("conserve une erreur serveur distincte d'un filtre invalide", async () => {
    statistiqueService.getChiffreAffairesFiltre = async () => {
      throw new Error("base indisponible");
    };
    const res = reponse();

    await statistiqueController.getChiffreAffairesFiltre({ query: {} }, res);

    assert.equal(res.statusCode, 500);
    assert.match(res.body.message, /Erreur serveur/);
  });
});
