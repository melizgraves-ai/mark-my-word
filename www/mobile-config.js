// Mark My Word — mobile runtime config
// Loaded BEFORE the main app script. Detects the Capacitor environment and
// overrides the AI proxy URL to the deployed Netlify endpoint.
//
// IMPORTANT: Update AI_PROXY_PRODUCTION_URL after you deploy the Netlify site.
// Find the URL in your Netlify dashboard (e.g. https://mark-my-word.netlify.app)
// and replace the placeholder below.

(function () {
  var AI_PROXY_PRODUCTION_URL = "https://mark-my-word.netlify.app/.netlify/functions/ai-proxy";

  var isCapacitor =
    !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) ||
    location.protocol === "capacitor:" ||
    location.protocol === "file:";

  if (isCapacitor) {
    window.AI_PROXY_URL_OVERRIDE = AI_PROXY_PRODUCTION_URL;
  }
})();
