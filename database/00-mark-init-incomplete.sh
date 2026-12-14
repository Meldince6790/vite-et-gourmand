#!/usr/bin/env bash
# Pose le marqueur avant l'import SQL, sur un volume vierge.
# Exécuté ou sourcé : le corps est un sous-shell, les options du parent
# restent inchangées. Le fichier est retiré seulement par 04-validate-catalogue.sh.
(
  set -euo pipefail
  touch /var/lib/mysql/.vg-init-incomplete
)
