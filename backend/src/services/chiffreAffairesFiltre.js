const PERIODE_FORME = /^(\d{4})-(\d{2})$/;
const NOMS_AUTORISES = new Set(["menu_id", "periode_debut", "periode_fin"]);
const MENU_ID_INT_MAX = 2147483647;

class FiltreChiffreAffairesError extends Error {
  constructor(message) {
    super(message);
    this.name = "FiltreChiffreAffairesError";
    this.statusCode = 400;
  }
}

function lireChampSimple(valeur) {
  if (valeur === undefined || valeur === null || valeur === "") {
    return { present: false };
  }

  if (typeof valeur !== "string") {
    return { present: true, typeInvalide: true };
  }

  return { present: true, valeur };
}

function menuIdPourFiltre(valeur) {
  if (typeof valeur !== "string" || !/^[1-9]\d*$/.test(valeur)) {
    throw new FiltreChiffreAffairesError(
      "L'identifiant du menu doit être un entier strictement positif, sans perte de précision, compris entre 1 et 2147483647.",
    );
  }

  const nombre = Number(valeur);

  if (
    !Number.isSafeInteger(nombre) ||
    String(nombre) !== valeur ||
    nombre > MENU_ID_INT_MAX
  ) {
    throw new FiltreChiffreAffairesError(
      "L'identifiant du menu doit être un entier strictement positif, sans perte de précision, compris entre 1 et 2147483647.",
    );
  }

  return nombre;
}

function controlerPeriode(champ) {
  if (!champ.present) {
    return { presente: false };
  }

  const correspondance = PERIODE_FORME.exec(champ.valeur);

  if (!correspondance) {
    return {
      presente: true,
      message:
        "Le format de période attendu est AAAA-MM (ex. 2026-07).",
    };
  }

  const mois = Number(correspondance[2]);

  if (mois < 1 || mois > 12) {
    return {
      presente: true,
      message:
        "Le mois indiqué n'existe pas. Utilisez un mois compris entre 01 et 12.",
    };
  }

  return { presente: true, valeur: champ.valeur };
}

function validerFiltresChiffreAffaires(query = {}) {
  if (query === null || typeof query !== "object" || Array.isArray(query)) {
    throw new FiltreChiffreAffairesError(
      "Les paramètres de filtre doivent être des valeurs simples.",
    );
  }

  const nomsInattendus = Object.keys(query).filter(
    (nom) => !NOMS_AUTORISES.has(nom),
  );

  if (nomsInattendus.length > 0) {
    throw new FiltreChiffreAffairesError(
      "Le filtre contient un paramètre qui n'est pas autorisé. Les seuls paramètres acceptés sont menu_id, periode_debut et periode_fin.",
    );
  }

  const menu = lireChampSimple(query.menu_id);
  const debutBrut = lireChampSimple(query.periode_debut);
  const finBrut = lireChampSimple(query.periode_fin);

  if (menu.typeInvalide || debutBrut.typeInvalide || finBrut.typeInvalide) {
    throw new FiltreChiffreAffairesError(
      "Les paramètres de filtre doivent être des valeurs simples.",
    );
  }

  const debut = controlerPeriode(debutBrut);
  const fin = controlerPeriode(finBrut);

  if (menu.present) {
    menuIdPourFiltre(menu.valeur);
  }

  if (debut.message) {
    throw new FiltreChiffreAffairesError(debut.message);
  }

  if (fin.message) {
    throw new FiltreChiffreAffairesError(fin.message);
  }

  if (debut.presente !== fin.presente) {
    throw new FiltreChiffreAffairesError(
      "Indiquez la période de début et la période de fin, au format AAAA-MM (ex. 2026-07).",
    );
  }

  if (debut.presente && debut.valeur > fin.valeur) {
    throw new FiltreChiffreAffairesError(
      "La période de début ne peut pas être postérieure à la période de fin.",
    );
  }

  return {
    menu_id: menu.present ? menu.valeur : undefined,
    periode_debut: debut.presente ? debut.valeur : undefined,
    periode_fin: fin.presente ? fin.valeur : undefined,
  };
}

module.exports = {
  FiltreChiffreAffairesError,
  MENU_ID_INT_MAX,
  menuIdPourFiltre,
  validerFiltresChiffreAffaires,
};
