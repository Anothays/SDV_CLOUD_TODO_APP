// Ce fichier est écrasé au démarrage du conteneur par entrypoint.sh
// Il ne doit PAS être importé par Vite — il est servi tel quel par nginx
window.__ENV__ = {
  API_BASE_URL: '/api',
};
