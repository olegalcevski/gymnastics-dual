// Default mode: Netlify production/demo with real admin through Netlify Functions.
// For Zemi/cPanel production, replace this file with app-config.zemi.js.
window.APP_CONFIG = {
  MODE: 'netlify',
  API_STYLE: 'netlify',
  API_BASE_URL: '/.netlify/functions',
  SITE_NAME: 'ФГСМ',
  CONTENT_TYPES: ['settings', 'news', 'events', 'results', 'documents', 'people', 'gallery', 'partners', 'social', 'pages']
};
