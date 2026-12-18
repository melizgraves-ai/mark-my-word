// Mark My Word — Supabase keep-alive
// Free-tier Supabase projects auto-pause after ~7 days with no API activity,
// which silently breaks magic-link login. This scheduled function pings the
// project once a day so the inactivity timer never trips.
//
// Scheduled via netlify.toml: [functions."keep-supabase-alive"] schedule = "@daily"
// Cost: one tiny HTTPS request per day — well within Netlify's free tier.

// Public project values (anon key is public-safe by design). Env vars override
// if set in Netlify, so rotating keys doesn't require a code change.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ynptpibjuzmjfqfhhiud.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_GFbNEeWnj_fhe-SEOniC5g_oir0OGnb';

exports.handler = async () => {
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };
  const results = {};

  // A request to the REST root counts as project activity and resets the pause timer.
  // Auth health is a cheap second touch in case REST is unavailable.
  for (const [name, path] of [['rest', '/rest/v1/'], ['auth', '/auth/v1/health']]) {
    try {
      const resp = await fetch(`${SUPABASE_URL}${path}`, { headers });
      results[name] = resp.status;
    } catch (err) {
      results[name] = `error: ${String(err)}`;
    }
  }

  const ok = Object.values(results).some((v) => typeof v === 'number' && v < 500);
  // Scheduled functions ignore the response body — the log is the record of each run.
  console.log('keep-supabase-alive', SUPABASE_URL, JSON.stringify(results), ok ? 'ok' : 'FAILED');

  return { statusCode: ok ? 200 : 502 };
};
