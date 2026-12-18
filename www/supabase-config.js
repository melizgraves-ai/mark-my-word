// Mark My Word — Supabase client
// The anon (publishable) key is designed to be public-safe.
// Security is enforced server-side by Row Level Security policies.
//
// To rotate: update both this file and the .env, then redeploy.

(function () {
  var SUPABASE_URL = "https://ynptpibjuzmjfqfhhiud.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_GFbNEeWnj_fhe-SEOniC5g_oir0OGnb";

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.warn('Supabase JS library did not load — auth will fall back to local profiles.');
    return;
  }

  window.mmwSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  });
})();
