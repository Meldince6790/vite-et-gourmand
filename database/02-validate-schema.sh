#!/usr/bin/env bash
# Valide le schéma au premier démarrage d'un volume vierge.
# Exécuté ou sourcé par l'entrypoint MariaDB lorsque le fichier n'est pas
# exécutable : le corps est un sous-shell, donc set -euo pipefail ne modifie
# ni les options, ni les variables, ni les paramètres du shell parent.
(
  set -euo pipefail

  REQUIRED_TABLES=(
    utilisateur
    menu
    plat
    commande
    avis
    allergene
    horaire
    role
    jeton_reinitialisation
  )

  echo "Validating MariaDB schema for database '${MYSQL_DATABASE}'…"

  missing=0
  for table in "${REQUIRED_TABLES[@]}"; do
    count="$(mariadb --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" -N -e \
      "SELECT COUNT(*) FROM information_schema.tables
       WHERE table_schema = '${MYSQL_DATABASE}' AND table_name = '${table}';")"
    if [[ "${count}" != "1" ]]; then
      echo "ERROR: required table '${table}' is missing in '${MYSQL_DATABASE}'."
      missing=1
    fi
  done

  version_session="$(mariadb --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" -N -e \
    "SELECT COUNT(*) FROM information_schema.columns
     WHERE table_schema = '${MYSQL_DATABASE}'
       AND table_name = 'utilisateur'
       AND column_name = 'version_session';")"
  if [[ "${version_session}" != "1" ]]; then
    echo "ERROR: column utilisateur.version_session is missing in '${MYSQL_DATABASE}'."
    missing=1
  fi

  if [[ "${missing}" -ne 0 ]]; then
    echo "Schema validation failed."
    exit 1
  fi

  echo "Schema validation OK (${#REQUIRED_TABLES[@]} required tables present, version_session present)."
)
