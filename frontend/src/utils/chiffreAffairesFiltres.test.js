import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MESSAGE_SANS_RESULTAT,
  afficherAbsenceDeResultat,
  afficherResultats,
  demarrerRequete,
  etatInitialRecherche,
  reduireRecherche,
  reponseEstActuelle,
  validerFiltresChiffreAffaires,
} from "./chiffreAffairesFiltres.js";

const VIDES = {
  menu_id: "",
  periode_debut: "",
  periode_fin: "",
};

describe("validation des filtres de chiffre d'affaires", () => {
  it("autorise une recherche sans période et sans menu", () => {
    assert.deepEqual(validerFiltresChiffreAffaires(VIDES), {
      valide: true,
      erreurs: {},
    });
  });

  it("autorise un menu sans période", () => {
    assert.equal(
      validerFiltresChiffreAffaires({
        ...VIDES,
        menu_id: "3",
      }).valide,
      true,
    );
  });

  it("autorise une période complète", () => {
    assert.equal(
      validerFiltresChiffreAffaires({
        ...VIDES,
        periode_debut: "2026-01",
        periode_fin: "2026-07",
      }).valide,
      true,
    );
  });

  it("autorise un menu et deux mois identiques", () => {
    assert.equal(
      validerFiltresChiffreAffaires({
        menu_id: "8",
        periode_debut: "2026-07",
        periode_fin: "2026-07",
      }).valide,
      true,
    );
  });

  it("refuse une date de début seule", () => {
    const resultat = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_debut: "2026-07",
    });

    assert.equal(resultat.valide, false);
    assert.match(resultat.erreurs.periode_fin, /période de fin/);
  });

  it("refuse une date de fin seule", () => {
    const resultat = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_fin: "2026-07",
    });

    assert.equal(resultat.valide, false);
    assert.match(resultat.erreurs.periode_debut, /période de début/);
  });

  it("refuse une période inversée", () => {
    const resultat = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_debut: "2026-09",
      periode_fin: "2026-02",
    });

    assert.equal(resultat.valide, false);
    assert.match(resultat.erreurs.periode_fin, /postérieure/);
  });

  it("refuse un format incorrect", () => {
    const resultat = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_debut: "07-2026",
      periode_fin: "2026-08",
    });

    assert.equal(resultat.valide, false);
    assert.match(resultat.erreurs.periode_debut, /AAAA-MM/);
  });

  it("refuse les mois 00 et 13", () => {
    const moisZero = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_debut: "2026-00",
      periode_fin: "2026-01",
    });
    const moisTreize = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_debut: "2026-01",
      periode_fin: "2026-13",
    });

    assert.match(moisZero.erreurs.periode_debut, /n'existe pas/);
    assert.match(moisTreize.erreurs.periode_fin, /n'existe pas/);
  });

  it("refuse une période entourée d'espaces", () => {
    const resultat = validerFiltresChiffreAffaires({
      ...VIDES,
      periode_debut: " 2026-07",
      periode_fin: "2026-07 ",
    });

    assert.equal(resultat.valide, false);
    assert.match(resultat.erreurs.periode_debut, /AAAA-MM/);
    assert.match(resultat.erreurs.periode_fin, /AAAA-MM/);
  });
});

describe("résultats et état des filtres", () => {
  it("n'annonce pas l'absence de résultat avant la première recherche", () => {
    const etat = etatInitialRecherche();

    assert.equal(afficherAbsenceDeResultat(etat.rechercheTerminee, etat.resultats), false);
    assert.equal(MESSAGE_SANS_RESULTAT.includes("Aucune donnée disponible"), true);
  });

  it("distingue une recherche vide d'un chiffre d'affaires nul", () => {
    const vide = reduireRecherche(etatInitialRecherche(), {
      type: "resultats",
      resultats: [],
    });
    const nul = reduireRecherche(etatInitialRecherche(), {
      type: "resultats",
      resultats: [{ menu: "Menu Brunch Festif", chiffre_affaires: 0 }],
    });

    assert.equal(afficherAbsenceDeResultat(vide.rechercheTerminee, vide.resultats), true);
    assert.equal(afficherResultats(vide.resultats), false);
    assert.equal(afficherAbsenceDeResultat(nul.rechercheTerminee, nul.resultats), false);
    assert.equal(afficherResultats(nul.resultats), true);
    assert.equal(nul.resultats[0].chiffre_affaires, 0);
  });

  it("efface les anciennes erreurs et les résultats quand les critères changent", () => {
    const avecErreur = reduireRecherche(etatInitialRecherche(), {
      type: "erreur-saisie",
      erreurs: { periode_fin: "Indiquez aussi la période de fin." },
    });
    const avecMessage = reduireRecherche(
      {
        ...avecErreur,
        resultats: [{ menu: "Ancien", chiffre_affaires: 40 }],
        rechercheTerminee: true,
        messageServeur: "Erreur précédente",
      },
      {
        type: "modifier",
        nom: "periode_debut",
        valeur: "2026-04",
      },
    );

    assert.deepEqual(avecMessage.erreurs, {});
    assert.equal(avecMessage.messageServeur, "");
    assert.deepEqual(avecMessage.resultats, []);
    assert.equal(avecMessage.rechercheTerminee, false);
    assert.equal(avecMessage.filtres.periode_debut, "2026-04");
  });

  it("efface l'erreur précédente lorsqu'une recherche aboutit", () => {
    const enErreur = {
      ...etatInitialRecherche(),
      messageServeur: "Le format de période attendu est AAAA-MM (ex. 2026-07).",
      erreurs: { periode_debut: "Ancienne erreur" },
    };
    const suivant = reduireRecherche(enErreur, {
      type: "resultats",
      resultats: [{ menu: "Menu Estival", chiffre_affaires: 12 }],
    });

    assert.equal(suivant.messageServeur, "");
    assert.deepEqual(suivant.erreurs, {});
    assert.equal(suivant.resultats[0].menu, "Menu Estival");
  });

  it("remet les filtres et les résultats à l'état initial", () => {
    const modifie = reduireRecherche(etatInitialRecherche(), {
      type: "modifier",
      nom: "menu_id",
      valeur: "5",
    });
    const avecResultat = reduireRecherche(modifie, {
      type: "resultats",
      resultats: [{ menu: "Menu", chiffre_affaires: 20 }],
    });
    const remis = reduireRecherche(avecResultat, { type: "reinitialiser" });

    assert.deepEqual(remis, etatInitialRecherche());
  });

  it("ignore une réponse qui ne correspond plus aux critères en cours", () => {
    const premiere = demarrerRequete(0);
    const seconde = demarrerRequete(premiere.courant);

    assert.equal(reponseEstActuelle(premiere.identifiant, seconde.courant), false);
    assert.equal(reponseEstActuelle(seconde.identifiant, seconde.courant), true);
  });

  it("retire les résultats affichés dès qu'une nouvelle recherche démarre", () => {
    const affiche = reduireRecherche(etatInitialRecherche(), {
      type: "resultats",
      resultats: [{ menu: "Ancien", chiffre_affaires: 80 }],
    });
    const enCours = reduireRecherche(affiche, { type: "debut-recherche" });

    assert.deepEqual(enCours.resultats, []);
    assert.equal(enCours.rechercheTerminee, false);
    assert.equal(
      afficherAbsenceDeResultat(enCours.rechercheTerminee, enCours.resultats),
      false,
    );
  });
});
