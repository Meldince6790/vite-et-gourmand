export const FILTRES_INITIAUX = {
  menu_id: "",
  periode_debut: "",
  periode_fin: "",
};

const PERIODE_FORME = /^(\d{4})-(\d{2})$/;

function controlerPeriode(valeur) {
  if (!valeur) {
    return { presente: false };
  }

  const correspondance = PERIODE_FORME.exec(valeur);

  if (!correspondance) {
    return {
      presente: true,
      message: "Le format attendu est AAAA-MM (ex. 2026-07).",
    };
  }

  const mois = Number(correspondance[2]);

  if (mois < 1 || mois > 12) {
    return {
      presente: true,
      message: "Ce mois n'existe pas. Indiquez un mois de 01 à 12.",
    };
  }

  return { presente: true, valeur };
}

export function validerFiltresChiffreAffaires(filtres) {
  const erreurs = {};
  const debut = controlerPeriode(filtres.periode_debut);
  const fin = controlerPeriode(filtres.periode_fin);

  if (debut.message) {
    erreurs.periode_debut = debut.message;
  }

  if (fin.message) {
    erreurs.periode_fin = fin.message;
  }

  if (!debut.message && !fin.message && debut.presente !== fin.presente) {
    if (!debut.presente) {
      erreurs.periode_debut =
        "Indiquez aussi la période de début au format AAAA-MM (ex. 2026-07).";
    }

    if (!fin.presente) {
      erreurs.periode_fin =
        "Indiquez aussi la période de fin au format AAAA-MM (ex. 2026-07).";
    }
  }

  if (
    !debut.message &&
    !fin.message &&
    debut.presente &&
    fin.presente &&
    debut.valeur > fin.valeur
  ) {
    erreurs.periode_fin =
      "La période de début ne peut pas être postérieure à la période de fin.";
  }

  return {
    valide: Object.keys(erreurs).length === 0,
    erreurs,
  };
}

export function etatInitialRecherche() {
  return {
    filtres: { ...FILTRES_INITIAUX },
    erreurs: {},
    resultats: [],
    rechercheTerminee: false,
    messageServeur: "",
  };
}

export function reduireRecherche(etat, action) {
  switch (action.type) {
    case "modifier":
      return {
        ...etat,
        filtres: {
          ...etat.filtres,
          [action.nom]: action.valeur,
        },
        erreurs: {},
        resultats: [],
        rechercheTerminee: false,
        messageServeur: "",
      };
    case "reinitialiser":
      return etatInitialRecherche();
    case "erreur-saisie":
      return {
        ...etat,
        erreurs: action.erreurs,
        resultats: [],
        rechercheTerminee: false,
        messageServeur: "",
      };
    case "debut-recherche":
      return {
        ...etat,
        erreurs: {},
        resultats: [],
        rechercheTerminee: false,
        messageServeur: "",
      };
    case "resultats":
      return {
        ...etat,
        erreurs: {},
        messageServeur: "",
        resultats: action.resultats,
        rechercheTerminee: true,
      };
    case "erreur-serveur":
      return {
        ...etat,
        erreurs: {},
        resultats: [],
        rechercheTerminee: false,
        messageServeur: action.message,
      };
    default:
      return etat;
  }
}

export function demarrerRequete(courant) {
  const identifiant = courant + 1;

  return { courant: identifiant, identifiant };
}

export function reponseEstActuelle(identifiant, courant) {
  return identifiant === courant;
}

export function afficherResultats(resultats) {
  return Array.isArray(resultats) && resultats.length > 0;
}

export function afficherAbsenceDeResultat(rechercheTerminee, resultats) {
  return (
    rechercheTerminee === true &&
    Array.isArray(resultats) &&
    resultats.length === 0
  );
}

export const MESSAGE_SANS_RESULTAT =
  "Aucune donnée disponible pour les critères sélectionnés.";
