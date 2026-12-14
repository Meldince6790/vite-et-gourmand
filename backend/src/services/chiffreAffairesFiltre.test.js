const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  FiltreChiffreAffairesError,
  validerFiltresChiffreAffaires,
} = require("./chiffreAffairesFiltre");

function messageInvalide(query) {
  assert.throws(
    () => validerFiltresChiffreAffaires(query),
    (error) => {
      assert.ok(error instanceof FiltreChiffreAffairesError);
      assert.equal(error.statusCode, 400);
      assert.equal(typeof error.message, "string");
      assert.ok(error.message.length > 0);
      return true;
    },
  );
}

describe("validation des filtres de chiffre d'affaires", () => {
  it("accepte une recherche sans filtre", () => {
    assert.deepEqual(validerFiltresChiffreAffaires({}), {
      menu_id: undefined,
      periode_debut: undefined,
      periode_fin: undefined,
    });
  });

  it("accepte un menu uniquement", () => {
    assert.deepEqual(validerFiltresChiffreAffaires({ menu_id: "4" }), {
      menu_id: "4",
      periode_debut: undefined,
      periode_fin: undefined,
    });
  });

  it("accepte une période valide", () => {
    assert.deepEqual(
      validerFiltresChiffreAffaires({
        periode_debut: "2026-01",
        periode_fin: "2026-07",
      }),
      {
        menu_id: undefined,
        periode_debut: "2026-01",
        periode_fin: "2026-07",
      },
    );
  });

  it("accepte deux mois identiques", () => {
    assert.deepEqual(
      validerFiltresChiffreAffaires({
        periode_debut: "2026-07",
        periode_fin: "2026-07",
      }),
      {
        menu_id: undefined,
        periode_debut: "2026-07",
        periode_fin: "2026-07",
      },
    );
  });

  it("accepte un menu et une période", () => {
    assert.deepEqual(
      validerFiltresChiffreAffaires({
        menu_id: "8",
        periode_debut: "2026-03",
        periode_fin: "2026-03",
      }),
      {
        menu_id: "8",
        periode_debut: "2026-03",
        periode_fin: "2026-03",
      },
    );
  });

  it("refuse une période de début seule", () => {
    assert.throws(
      () => validerFiltresChiffreAffaires({ periode_debut: "2026-07" }),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.match(error.message, /début et la période de fin/);
        return true;
      },
    );
  });

  it("refuse une période de fin seule", () => {
    assert.throws(
      () => validerFiltresChiffreAffaires({ periode_fin: "2026-07" }),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.match(error.message, /début et la période de fin/);
        return true;
      },
    );
  });

  it("refuse une période inversée", () => {
    assert.throws(
      () =>
        validerFiltresChiffreAffaires({
          periode_debut: "2026-08",
          periode_fin: "2026-02",
        }),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.match(error.message, /postérieure/);
        return true;
      },
    );
  });

  it("refuse un format de période invalide", () => {
    messageInvalide({ periode_debut: "juillet", periode_fin: "2026-07" });
    messageInvalide({ periode_debut: "2026-7", periode_fin: "2026-07" });
  });

  it("refuse les mois 00 et 13", () => {
    assert.throws(
      () =>
        validerFiltresChiffreAffaires({
          periode_debut: "2026-00",
          periode_fin: "2026-07",
        }),
      (error) => {
        assert.match(error.message, /n'existe pas/);
        return true;
      },
    );
    assert.throws(
      () =>
        validerFiltresChiffreAffaires({
          periode_debut: "2026-01",
          periode_fin: "2026-13",
        }),
      (error) => {
        assert.match(error.message, /n'existe pas/);
        return true;
      },
    );
  });

  it("refuse un identifiant de menu invalide", () => {
    messageInvalide({ menu_id: "0" });
    messageInvalide({ menu_id: "-3" });
    messageInvalide({ menu_id: "1.5" });
    messageInvalide({ menu_id: "01" });
    messageInvalide({ menu_id: "abc" });
  });

  it("refuse un paramètre tableau ou objet", () => {
    messageInvalide({ periode_debut: ["2026-01"] });
    messageInvalide({ periode_fin: { mois: "2026-07" } });
    messageInvalide({ menu_id: ["4"] });
  });

  it("refuse un nom de paramètre inattendu", () => {
    assert.throws(
      () => validerFiltresChiffreAffaires({ "periode_debut[]": "2026-01" }),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.match(error.message, /n'est pas autorisé/);
        return true;
      },
    );
    messageInvalide({ tri: "desc" });
    messageInvalide({ "menu_id[0]": "4" });
  });

  it("accepte la borne maximale d'un INT signé et refuse celle d'après", () => {
    assert.equal(
      validerFiltresChiffreAffaires({ menu_id: "2147483647" }).menu_id,
      "2147483647",
    );
    messageInvalide({ menu_id: "2147483648" });
  });

  it("refuse un identifiant que Number() modifierait", () => {
    const identifiant = "9007199254740993";

    assert.notEqual(String(Number(identifiant)), identifiant);
    messageInvalide({ menu_id: identifiant });
  });

  it("refuse une période entourée d'espaces", () => {
    assert.throws(
      () =>
        validerFiltresChiffreAffaires({
          periode_debut: " 2026-07",
          periode_fin: "2026-07 ",
        }),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.match(error.message, /AAAA-MM/);
        return true;
      },
    );
  });
});
