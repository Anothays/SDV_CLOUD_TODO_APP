#!/bin/sh
set -e

# Génère /usr/share/nginx/html/env.js avec les variables d'environnement
# du conteneur au moment de son démarrage.
cat > /usr/share/nginx/html/env.js <<EOF
window.__ENV__ = {
  API_BASE_URL: "${API_BASE_URL:-/api}"
};
EOF

exec nginx -g 'daemon off;'
