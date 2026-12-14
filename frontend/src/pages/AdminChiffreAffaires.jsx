import { useEffect, useReducer, useRef, useState } from "react";

import statistiqueService from "../services/statistique.service.js";
import menuService from "../services/menu.service.js";

import ChiffreAffairesPeriodeChart from "../components/ChiffreAffairesPeriodeChart.jsx";
import ChiffreAffairesMenuChart from "../components/ChiffreAffairesMenuChart.jsx";

import {
  MESSAGE_SANS_RESULTAT,
  afficherAbsenceDeResultat,
  afficherResultats,
  demarrerRequete,
  etatInitialRecherche,
  reduireRecherche,
  reponseEstActuelle,
  validerFiltresChiffreAffaires,
} from "../utils/chiffreAffairesFiltres.js";

import "../styles/pages.css";

function AdminChiffreAffaires() {
  const [chiffreAffaires, setChiffreAffaires] = useState(null);
  const [chiffreAffairesPeriode, setChiffreAffairesPeriode] = useState([]);
  const [chiffreAffairesMenu, setChiffreAffairesMenu] = useState([]);
  const [menus, setMenus] = useState([]);
  const [erreurPage, setErreurPage] = useState("");
  const [chargement, setChargement] = useState(false);
  const [recherche, dispatch] = useReducer(
    reduireRecherche,
    null,
    etatInitialRecherche,
  );
  const requeteCourante = useRef(0);

  useEffect(() => {
    async function fetchChiffreAffaires() {
      try {
        const annuel = await statistiqueService.getChiffreAffairesAnnuel();
        const periode = await statistiqueService.getChiffreAffairesParPeriode();
        const menu = await statistiqueService.getChiffreAffairesParMenu();
        const menusDisponibles = await menuService.getMenus();

        setChiffreAffaires(annuel);
        setChiffreAffairesPeriode(periode);
        setChiffreAffairesMenu(menu);
        setMenus(menusDisponibles);
      } catch (error) {
        setErreurPage(error.message);
      }
    }

    fetchChiffreAffaires();
  }, []);

  function invaliderRequeteEnCours() {
    requeteCourante.current = demarrerRequete(requeteCourante.current).courant;
  }

  function handleChange(event) {
    invaliderRequeteEnCours();
    setChargement(false);
    dispatch({
      type: "modifier",
      nom: event.target.name,
      valeur: event.target.value,
    });
  }

  function reinitialiser() {
    invaliderRequeteEnCours();
    setChargement(false);
    dispatch({ type: "reinitialiser" });
  }

  async function rechercherChiffreAffaires(event) {
    event.preventDefault();

    const validation = validerFiltresChiffreAffaires(recherche.filtres);

    if (!validation.valide) {
      invaliderRequeteEnCours();
      setChargement(false);
      dispatch({ type: "erreur-saisie", erreurs: validation.erreurs });
      return;
    }

    const suivi = demarrerRequete(requeteCourante.current);
    requeteCourante.current = suivi.courant;
    dispatch({ type: "debut-recherche" });
    setChargement(true);

    try {
      const resultat = await statistiqueService.getChiffreAffairesFiltre(
        recherche.filtres,
      );

      if (!reponseEstActuelle(suivi.identifiant, requeteCourante.current)) {
        return;
      }

      dispatch({ type: "resultats", resultats: resultat });
    } catch (error) {
      if (!reponseEstActuelle(suivi.identifiant, requeteCourante.current)) {
        return;
      }

      dispatch({
        type: "erreur-serveur",
        message:
          error.message ||
          "Le calcul du chiffre d'affaires n'a pas pu être effectué.",
      });
    } finally {
      if (reponseEstActuelle(suivi.identifiant, requeteCourante.current)) {
        setChargement(false);
      }
    }
  }

  const erreurDebut = recherche.erreurs.periode_debut;
  const erreurFin = recherche.erreurs.periode_fin;
  const descriptionDebut = [
    erreurDebut ? "erreur-periode-debut" : null,
    "format-periode",
  ]
    .filter(Boolean)
    .join(" ");
  const descriptionFin = [
    erreurFin ? "erreur-periode-fin" : null,
    "format-periode",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className="section">
      <h1>Chiffre d'affaires</h1>

      <p>Consultez le chiffre d'affaires généré par les menus proposés.</p>

      {erreurPage && (
        <p className="ca-filtre-erreur" role="alert">
          {erreurPage}
        </p>
      )}

      {chiffreAffaires && (
        <div className="cards">
          <div className="card">
            <h2>Chiffre d'affaires {chiffreAffaires.annee}</h2>

            <p>
              Total généré :{" "}
              <strong>
                {Number(chiffreAffaires.chiffre_affaires_total).toFixed(2)} €
              </strong>
            </p>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Calcul du chiffre d'affaires</h2>

        <p>
          Ce calcul suit les filtres ci-dessous. Il est distinct du total
          annuel et des graphiques, qui restent globaux.
        </p>

        <form
          className="ca-filtre"
          onSubmit={rechercherChiffreAffaires}
          aria-busy={chargement}
        >
          <div className="ca-filtre-champ">
            <label htmlFor="menu_id">Menu</label>

            <select
              id="menu_id"
              name="menu_id"
              value={recherche.filtres.menu_id}
              onChange={handleChange}
            >
              <option value="">Tous les menus</option>

              {menus.map((menu) => (
                <option key={menu.menu_id} value={menu.menu_id}>
                  {menu.titre}
                </option>
              ))}
            </select>
          </div>

          <div className="ca-filtre-champ">
            <label htmlFor="periode_debut">Période de début</label>

            <input
              id="periode_debut"
              type="month"
              name="periode_debut"
              value={recherche.filtres.periode_debut}
              onChange={handleChange}
              aria-invalid={Boolean(erreurDebut)}
              aria-describedby={descriptionDebut}
            />

            {erreurDebut && (
              <p id="erreur-periode-debut" className="ca-filtre-erreur" role="alert">
                {erreurDebut}
              </p>
            )}
          </div>

          <div className="ca-filtre-champ">
            <label htmlFor="periode_fin">Période de fin</label>

            <input
              id="periode_fin"
              type="month"
              name="periode_fin"
              value={recherche.filtres.periode_fin}
              onChange={handleChange}
              aria-invalid={Boolean(erreurFin)}
              aria-describedby={descriptionFin}
            />

            {erreurFin && (
              <p id="erreur-periode-fin" className="ca-filtre-erreur" role="alert">
                {erreurFin}
              </p>
            )}
          </div>

          <p id="format-periode" className="ca-filtre-aide">
            Format attendu : AAAA-MM (ex. 2026-07). Les deux périodes sont
            nécessaires ensemble. Un sélecteur de mois, lorsqu'il est proposé
            par le navigateur, peut afficher le mois dans la langue de
            l'ordinateur.
          </p>

          {recherche.messageServeur && (
            <p className="ca-filtre-erreur" role="alert">
              {recherche.messageServeur}
            </p>
          )}

          <div className="ca-filtre-actions">
            <button className="button" type="submit" disabled={chargement}>
              {chargement ? "Calcul en cours…" : "Calculer"}
            </button>

            <button
              className="button-secondary"
              type="button"
              onClick={reinitialiser}
            >
              Réinitialiser
            </button>
          </div>

          {chargement && (
            <p className="ca-filtre-statut" role="status" aria-live="polite">
              Calcul en cours…
            </p>
          )}

          {afficherResultats(recherche.resultats) && (
            <div className="cards">
              {recherche.resultats.map((statistique) => (
                <div className="card" key={statistique.menu}>
                  <h3>{statistique.menu}</h3>

                  <p>
                    CA généré :{" "}
                    <strong>
                      {Number(statistique.chiffre_affaires).toFixed(2)} €
                    </strong>
                  </p>
                </div>
              ))}
            </div>
          )}

          {afficherAbsenceDeResultat(
            recherche.rechercheTerminee,
            recherche.resultats,
          ) && (
            <p className="ca-filtre-statut" role="status">
              {MESSAGE_SANS_RESULTAT}
            </p>
          )}
        </form>
      </div>

      <div className="charts-container">
        {chiffreAffairesPeriode.length > 0 && (
          <div className="chart-wrapper">
            <ChiffreAffairesPeriodeChart
              chiffreAffaires={chiffreAffairesPeriode}
            />
          </div>
        )}

        {chiffreAffairesMenu.length > 0 && (
          <div className="chart-wrapper">
            <ChiffreAffairesMenuChart chiffreAffaires={chiffreAffairesMenu} />
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminChiffreAffaires;
