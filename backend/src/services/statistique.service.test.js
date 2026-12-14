const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { createStatistiqueService } = require("./statistique.service");

const COMMANDE = {
  menu_id: 1,
  date_commande: "2026-08-02T12:00:00.000Z",
  prix_menu: 100,
  prix_livraison: 10,
};

const MENU = {
  titre: "Menu Test",
};

function createDocument(initial = {}) {
  const doc = {
    menu_id: 1,
    nom_menu: "Menu Test",
    nombre_commandes: 2,
    chiffre_affaires: 220,
    periode: "2026-08",
    ...initial,
    async save() {
      doc.saveCalls = (doc.saveCalls || 0) + 1;
      return doc;
    },
  };

  return doc;
}

function createModelMock({ existing = null } = {}) {
  const created = [];
  const finds = [];

  function StatistiqueModel(data) {
    const doc = createDocument(data);
    created.push(doc);
    return doc;
  }

  StatistiqueModel.findOne = async (query) => {
    finds.push(query);
    return existing;
  };

  StatistiqueModel.find = async () => [];
  StatistiqueModel.aggregate = async () => [];
  StatistiqueModel.deleteMany = async () => {
    throw new Error("deleteMany ne doit pas être appelé");
  };
  StatistiqueModel.deleteOne = async () => {
    throw new Error("deleteOne ne doit pas être appelé");
  };

  return { StatistiqueModel, created, finds };
}

function createStoreMock(initialDocs = []) {
  const docs = initialDocs.map((data) => createDocument(data));
  const deleteCalls = [];

  function StatistiqueModel(data) {
    const doc = createDocument(data);
    doc._pendingInsert = true;

    const baseSave = doc.save.bind(doc);
    doc.save = async () => {
      if (doc._pendingInsert) {
        docs.push(doc);
        doc._pendingInsert = false;
      }
      return baseSave();
    };

    return doc;
  }

  StatistiqueModel.findOne = async ({ menu_id, periode }) =>
    docs.find(
      (doc) =>
        Number(doc.menu_id) === Number(menu_id) && doc.periode === periode,
    ) || null;

  StatistiqueModel.find = async () => [...docs];

  StatistiqueModel.deleteMany = async (...args) => {
    deleteCalls.push(["deleteMany", ...args]);
    return { deletedCount: 0 };
  };

  StatistiqueModel.deleteOne = async (...args) => {
    deleteCalls.push(["deleteOne", ...args]);
    return { deletedCount: 0 };
  };

  StatistiqueModel.findByIdAndDelete = async (...args) => {
    deleteCalls.push(["findByIdAndDelete", ...args]);
    return null;
  };

  return { StatistiqueModel, docs, deleteCalls };
}

describe("StatistiqueService.appliquerDeltaStatistique / façades", () => {
  it("updateStatistiqueCommande crée un document (+1 commande, CA inchangé)", async () => {
    const { StatistiqueModel, created, finds } = createModelMock({
      existing: null,
    });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.updateStatistiqueCommande(COMMANDE, MENU);

    assert.equal(finds.length, 1);
    assert.deepEqual(finds[0], { menu_id: 1, periode: "2026-08" });
    assert.equal(created.length, 1);
    assert.equal(result.nombre_commandes, 1);
    assert.equal(result.chiffre_affaires, 0);
    assert.equal(result.nom_menu, "Menu Test");
    assert.equal(result.periode, "2026-08");
  });

  it("updateStatistiqueCommande incrémente le compteur sans toucher au CA", async () => {
    const existing = createDocument();
    const { StatistiqueModel, created } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.updateStatistiqueCommande(COMMANDE, MENU);

    assert.equal(created.length, 0);
    assert.equal(result.nombre_commandes, 3);
    assert.equal(result.chiffre_affaires, 220);
    assert.equal(existing.saveCalls, 1);
  });

  it("retirerStatistiqueCommande retire compteur et CA si statut réglé", async () => {
    const existing = createDocument();
    const { StatistiqueModel, created } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.retirerStatistiqueCommande({
      ...COMMANDE,
      statut: "Terminée",
    });

    assert.equal(created.length, 0);
    assert.equal(result.nombre_commandes, 1);
    assert.equal(result.chiffre_affaires, 110);
  });

  it("retirerStatistiqueCommande retire seulement le compteur si non réglée", async () => {
    const existing = createDocument();
    const { StatistiqueModel } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.retirerStatistiqueCommande({
      ...COMMANDE,
      statut: "En préparation",
    });

    assert.equal(result.nombre_commandes, 1);
    assert.equal(result.chiffre_affaires, 220);
  });

  it("retirerStatistiqueCommande sans document : warning et no-op", async () => {
    const warnings = [];
    const { StatistiqueModel, created } = createModelMock({ existing: null });
    const service = createStatistiqueService({
      StatistiqueModel,
      logger: {
        warn: (...args) => warnings.push(args),
        error: () => {},
      },
    });

    const result = await service.retirerStatistiqueCommande({
      ...COMMANDE,
      statut: "Acceptée",
    });

    assert.equal(result, null);
    assert.equal(created.length, 0);
    assert.equal(warnings.length, 1);
    assert.match(String(warnings[0][0]), /introuvable/);
  });

  it("empêche les valeurs négatives après décrément d'une commande réglée", async () => {
    const existing = createDocument({
      nombre_commandes: 0,
      chiffre_affaires: 50,
    });
    const { StatistiqueModel } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.retirerStatistiqueCommande({
      ...COMMANDE,
      statut: "Livrée",
    });

    assert.equal(result.nombre_commandes, 0);
    assert.equal(result.chiffre_affaires, 0);
  });

  it("synchroniserChiffreAffairesSelonStatut ajoute le CA à Livrée", async () => {
    const existing = createDocument({
      nombre_commandes: 1,
      chiffre_affaires: 0,
    });
    const { StatistiqueModel } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.synchroniserChiffreAffairesSelonStatut(
      COMMANDE,
      "En préparation",
      "Livrée",
      { nomMenu: "Menu Test" },
    );

    assert.equal(result.nombre_commandes, 1);
    assert.equal(result.chiffre_affaires, 110);
  });

  it("synchroniserChiffreAffairesSelonStatut est no-op entre statuts réglés", async () => {
    const existing = createDocument({
      nombre_commandes: 1,
      chiffre_affaires: 110,
    });
    const { StatistiqueModel, finds } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.synchroniserChiffreAffairesSelonStatut(
      COMMANDE,
      "Livrée",
      "Terminée",
    );

    assert.equal(result, null);
    assert.equal(finds.length, 0);
    assert.equal(existing.saveCalls || 0, 0);
  });

  it("synchroniserChiffreAffairesSelonStatut retire le CA au retour amont", async () => {
    const existing = createDocument({
      nombre_commandes: 1,
      chiffre_affaires: 110,
    });
    const { StatistiqueModel } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.synchroniserChiffreAffairesSelonStatut(
      COMMANDE,
      "Terminée",
      "Acceptée",
    );

    assert.equal(result.chiffre_affaires, 0);
  });

  it("ajusterStatistiqueCommande n'applique que le delta CA (deltaCommandes = 0)", async () => {
    const existing = createDocument({
      nombre_commandes: 2,
      chiffre_affaires: 220,
    });
    const { StatistiqueModel, created } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.ajusterStatistiqueCommande(COMMANDE, 12.19);

    assert.equal(created.length, 0);
    assert.equal(result.nombre_commandes, 2);
    assert.equal(result.chiffre_affaires, 232.19);
  });

  it("ajusterStatistiqueCommande applique un delta négatif", async () => {
    const existing = createDocument({
      nombre_commandes: 2,
      chiffre_affaires: 220,
    });
    const { StatistiqueModel } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.ajusterStatistiqueCommande(COMMANDE, -10.72);

    assert.equal(result.nombre_commandes, 2);
    assert.equal(result.chiffre_affaires, 209.28);
  });

  it("ajusterStatistiqueCommande ne fait rien si le delta est nul", async () => {
    const existing = createDocument();
    const { StatistiqueModel, created, finds } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.ajusterStatistiqueCommande(COMMANDE, 0);

    assert.equal(result, null);
    assert.equal(created.length, 0);
    assert.equal(finds.length, 0);
    assert.equal(existing.saveCalls || 0, 0);
  });

  it("ajusterStatistiqueCommande normalise les deltas flottants à deux décimales", async () => {
    const existing = createDocument({
      nombre_commandes: 1,
      chiffre_affaires: 100,
    });
    const { StatistiqueModel } = createModelMock({ existing });
    const service = createStatistiqueService({ StatistiqueModel });

    const result = await service.ajusterStatistiqueCommande(
      COMMANDE,
      12.189999999,
    );

    assert.equal(result.chiffre_affaires, 112.19);
  });
});

describe("StatistiqueService.recalculerStatistiques", () => {
  const commandesActives = [
    {
      commande_id: 1,
      menu_id: 1,
      date_commande: "2026-07-10",
      prix_menu: 787,
      prix_livraison: 15,
      statut: "Terminée",
      nom_menu: "Menu Entreprise Classique",
    },
    {
      commande_id: 7,
      menu_id: 1,
      date_commande: "2026-08-02",
      prix_menu: 472.5,
      prix_livraison: 0,
      statut: "En préparation",
      nom_menu: "Menu Entreprise Classique",
    },
  ];

  it("ignore les commandes annulées si elles ne sont pas fournies", async () => {
    const { StatistiqueModel, docs } = createStoreMock();
    const service = createStatistiqueService({ StatistiqueModel });

    const rapport = await service.recalculerStatistiques(commandesActives);

    assert.equal(rapport.commandesLues, 2);
    assert.equal(rapport.agregatsCalcules, 2);
    assert.equal(docs.length, 2);
    assert.equal(
      docs.reduce((sum, doc) => sum + doc.nombre_commandes, 0),
      2,
    );
    assert.equal(
      docs.reduce((sum, doc) => sum + doc.chiffre_affaires, 0),
      802,
    );
  });

  it("agrège le volume pour toutes les actives et le CA seulement si réglées", async () => {
    const { StatistiqueModel, docs } = createStoreMock();
    const service = createStatistiqueService({ StatistiqueModel });

    await service.recalculerStatistiques([
      ...commandesActives,
      {
        commande_id: 8,
        menu_id: 1,
        date_commande: "2026-08-15",
        prix_menu: 100,
        prix_livraison: 20,
        statut: "Livrée",
        nom_menu: "Menu Entreprise Classique",
      },
      {
        commande_id: 9,
        menu_id: 1,
        date_commande: "2026-08-20",
        prix_menu: 50,
        prix_livraison: 0,
        statut: "Acceptée",
        nom_menu: "Menu Entreprise Classique",
      },
    ]);

    const juillet = docs.find((doc) => doc.periode === "2026-07");
    const aout = docs.find((doc) => doc.periode === "2026-08");

    assert.equal(juillet.nombre_commandes, 1);
    assert.equal(juillet.chiffre_affaires, 802);
    assert.equal(aout.nombre_commandes, 3);
    assert.equal(aout.chiffre_affaires, 120);
  });

  it("remplace un document existant faux", async () => {
    const { StatistiqueModel, docs } = createStoreMock([
      {
        menu_id: 1,
        periode: "2026-08",
        nom_menu: "Ancien nom",
        nombre_commandes: 99,
        chiffre_affaires: 9999,
      },
    ]);
    const service = createStatistiqueService({ StatistiqueModel });

    const rapport = await service.recalculerStatistiques([
      {
        menu_id: 1,
        date_commande: "2026-08-02",
        prix_menu: 472.5,
        prix_livraison: 0,
        statut: "Terminée",
        nom_menu: "Menu Entreprise Classique",
      },
    ]);

    assert.equal(rapport.documentsCrees, 0);
    assert.equal(rapport.documentsMisAJour, 1);
    assert.equal(docs[0].nombre_commandes, 1);
    assert.equal(docs[0].chiffre_affaires, 472.5);
    assert.equal(docs[0].nom_menu, "Menu Entreprise Classique");
    assert.equal(docs[0].saveCalls, 1);
  });

  it("crée un document avec CA 0 pour une commande non réglée", async () => {
    const { StatistiqueModel, docs } = createStoreMock();
    const service = createStatistiqueService({ StatistiqueModel });

    const rapport = await service.recalculerStatistiques([
      {
        menu_id: 1,
        date_commande: "2026-07-10",
        prix_menu: 787,
        prix_livraison: 15,
        statut: "Acceptée",
        nom_menu: "Menu Entreprise Classique",
      },
    ]);

    assert.equal(rapport.documentsCrees, 1);
    assert.equal(docs[0].nombre_commandes, 1);
    assert.equal(docs[0].chiffre_affaires, 0);
  });

  it("crée un document absent avec CA pour une commande Terminée", async () => {
    const { StatistiqueModel, docs } = createStoreMock();
    const service = createStatistiqueService({ StatistiqueModel });

    const rapport = await service.recalculerStatistiques([
      {
        menu_id: 1,
        date_commande: "2026-07-10",
        prix_menu: 787,
        prix_livraison: 15,
        statut: "Terminée",
        nom_menu: "Menu Entreprise Classique",
      },
    ]);

    assert.equal(rapport.documentsCrees, 1);
    assert.equal(rapport.documentsMisAJour, 0);
    assert.equal(docs.length, 1);
    assert.equal(docs[0].periode, "2026-07");
    assert.equal(docs[0].chiffre_affaires, 802);
  });

  it("remet à zéro un document orphelin sans le supprimer", async () => {
    const { StatistiqueModel, docs, deleteCalls } = createStoreMock([
      {
        menu_id: 2,
        periode: "2026-08",
        nom_menu: "Menu Végétarien Gourmand",
        nombre_commandes: 1,
        chiffre_affaires: 256,
      },
    ]);
    const service = createStatistiqueService({ StatistiqueModel });

    const rapport = await service.recalculerStatistiques(commandesActives);

    const orphelin = docs.find((doc) => doc.menu_id === 2);
    assert.ok(orphelin);
    assert.equal(orphelin.nombre_commandes, 0);
    assert.equal(orphelin.chiffre_affaires, 0);
    assert.equal(rapport.documentsRemisAZero, 1);
    assert.equal(docs.length, 3);
    assert.equal(deleteCalls.length, 0);
  });

  it("est idempotent sur une deuxième exécution", async () => {
    const { StatistiqueModel, docs } = createStoreMock([
      {
        menu_id: 2,
        periode: "2026-08",
        nom_menu: "Menu Végétarien Gourmand",
        nombre_commandes: 1,
        chiffre_affaires: 256,
      },
    ]);
    const service = createStatistiqueService({ StatistiqueModel });

    const premier = await service.recalculerStatistiques(commandesActives);
    const savesApresPremier = docs.reduce(
      (sum, doc) => sum + (doc.saveCalls || 0),
      0,
    );

    const second = await service.recalculerStatistiques(commandesActives);
    const savesApresSecond = docs.reduce(
      (sum, doc) => sum + (doc.saveCalls || 0),
      0,
    );

    assert.deepEqual(premier, {
      commandesLues: 2,
      agregatsCalcules: 2,
      documentsCrees: 2,
      documentsMisAJour: 0,
      documentsRemisAZero: 1,
    });

    assert.deepEqual(second, {
      commandesLues: 2,
      agregatsCalcules: 2,
      documentsCrees: 0,
      documentsMisAJour: 0,
      documentsRemisAZero: 0,
    });

    assert.equal(savesApresSecond, savesApresPremier);
  });

  it("n'appelle aucune suppression de document", async () => {
    const { StatistiqueModel, deleteCalls } = createStoreMock([
      {
        menu_id: 9,
        periode: "2025-01",
        nom_menu: "Orphelin",
        nombre_commandes: 3,
        chiffre_affaires: 30,
      },
    ]);
    const service = createStatistiqueService({ StatistiqueModel });

    await service.recalculerStatistiques(commandesActives);

    assert.equal(deleteCalls.length, 0);
    assert.equal(typeof StatistiqueModel.deleteMany, "function");
  });
});

describe("getChiffreAffairesFiltre", () => {
  function serviceAvecResultat(resultat) {
    let pipeline;

    const StatistiqueModel = {
      aggregate: async (etapes) => {
        pipeline = etapes;
        return resultat;
      },
    };

    return {
      service: createStatistiqueService({ StatistiqueModel }),
      lirePipeline: () => pipeline,
    };
  }

  it("interroge toutes les périodes lorsqu'aucun filtre n'est fourni", async () => {
    const { service, lirePipeline } = serviceAvecResultat([]);

    const resultat = await service.getChiffreAffairesFiltre({});

    assert.deepEqual(resultat, []);
    assert.deepEqual(lirePipeline()[0].$match, {});
  });

  it("filtre sur le menu sans restreindre la période", async () => {
    const { service, lirePipeline } = serviceAvecResultat([
      { menu: "Menu Végétarien Gourmand", chiffre_affaires: 110 },
    ]);

    await service.getChiffreAffairesFiltre({ menu_id: "2" });

    assert.deepEqual(lirePipeline()[0].$match, { menu_id: 2 });
  });

  it("applique une période inclusive, y compris sur un seul mois", async () => {
    const { service, lirePipeline } = serviceAvecResultat([]);

    await service.getChiffreAffairesFiltre({
      menu_id: "7",
      periode_debut: "2026-07",
      periode_fin: "2026-07",
    });

    assert.deepEqual(lirePipeline()[0].$match, {
      menu_id: 7,
      periode: { $gte: "2026-07", $lte: "2026-07" },
    });
  });

  it("conserve un chiffre d'affaires égal à zéro", async () => {
    const { service } = serviceAvecResultat([
      { menu: "Menu Estival", chiffre_affaires: 0 },
    ]);

    const resultat = await service.getChiffreAffairesFiltre({
      periode_debut: "2026-01",
      periode_fin: "2026-12",
    });

    assert.equal(resultat.length, 1);
    assert.equal(resultat[0].chiffre_affaires, 0);
  });

  it("refuse une période incomplète avant l'agrégation", async () => {
    let appels = 0;
    const StatistiqueModel = {
      aggregate: async () => {
        appels += 1;
        return [];
      },
    };
    const service = createStatistiqueService({ StatistiqueModel });

    await assert.rejects(
      () => service.getChiffreAffairesFiltre({ periode_fin: "2026-07" }),
      (error) => {
        assert.equal(error.statusCode, 400);
        assert.match(error.message, /début et la période de fin/);
        return true;
      },
    );
    assert.equal(appels, 0);
  });
});

describe("paramètres reçus par le parseur Express simple", () => {
  const express = require("express");
  const application = express();
  const parser = application.get("query parser fn");

  function assertQuery(requete, attendu) {
    const recu = parser(requete);

    assert.equal(Object.getPrototypeOf(recu), null);
    assert.deepEqual(Object.keys(recu), Object.keys(attendu));

    for (const cle of Object.keys(attendu)) {
      assert.deepEqual(recu[cle], attendu[cle]);
    }

    return recu;
  }

  async function refuserSansAgreger(requete) {
    let appels = 0;
    const service = createStatistiqueService({
      StatistiqueModel: {
        aggregate: async () => {
          appels += 1;
          return [{ menu: "Inattendu", chiffre_affaires: 10 }];
        },
      },
    });

    await assert.rejects(
      () => service.getChiffreAffairesFiltre(parser(requete)),
      (error) => {
        assert.equal(error.statusCode, 400);
        return true;
      },
    );
    assert.equal(appels, 0);
  }

  it("utilise le parseur simple du projet", () => {
    assert.equal(application.get("query parser"), "simple");
  });

  it("refuse un nom contenant des crochets sans lancer l'agrégation", async () => {
    assertQuery("periode_debut[]=2026-01", {
      "periode_debut[]": "2026-01",
    });
    assertQuery("menu_id[0]=4", { "menu_id[0]": "4" });

    await refuserSansAgreger("periode_debut[]=2026-01");
    await refuserSansAgreger("menu_id[0]=4");
    await refuserSansAgreger("filtre[menu_id]=1");
  });

  it("refuse un paramètre répété sans lancer l'agrégation", async () => {
    assertQuery("menu_id=1&menu_id=2", {
      menu_id: ["1", "2"],
    });
    assertQuery("periode_debut=2026-01&periode_debut=2026-02", {
      periode_debut: ["2026-01", "2026-02"],
    });

    await refuserSansAgreger("menu_id=1&menu_id=2");
    await refuserSansAgreger("periode_debut=2026-01&periode_debut=2026-02");
  });

  it("refuse les espaces autour d'une période sans lancer l'agrégation", async () => {
    assertQuery("periode_debut=%202026-07&periode_fin=2026-07%20", {
      periode_debut: " 2026-07",
      periode_fin: "2026-07 ",
    });

    await refuserSansAgreger(
      "periode_debut=%202026-07&periode_fin=2026-07%20",
    );
  });

  it("refuse un menu hors INT signé ou hors précision sans lancer l'agrégation", async () => {
    const imprecis = "9007199254740993";

    assert.notEqual(String(Number(imprecis)), imprecis);
    await refuserSansAgreger("menu_id=2147483648");
    await refuserSansAgreger(`menu_id=${imprecis}`);
  });

  it("transmet la borne INT maximale sans en changer la valeur", async () => {
    let pipeline;
    const service = createStatistiqueService({
      StatistiqueModel: {
        aggregate: async (etapes) => {
          pipeline = etapes;
          return [];
        },
      },
    });
    const identifiant = "2147483647";

    await service.getChiffreAffairesFiltre(parser(`menu_id=${identifiant}`));

    const menuId = pipeline[0].$match.menu_id;

    assert.equal(menuId, 2147483647);
    assert.equal(String(menuId), identifiant);
  });
});
