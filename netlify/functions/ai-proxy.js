// Mark My Word — Anthropic API proxy
// Hides the API key and enforces a per-session daily call limit.

const MODEL = 'claude-haiku-4-5-20251001';
const DAILY_LIMIT = 10;

// In-memory counters: { [sessionId]: { day: 'YYYY-MM-DD', count: N } }
// Resets on cold start, which is acceptable for low traffic.
const callCounts = {};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, x-session-id',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function bumpCount(sessionId) {
  const day = today();
  const rec = callCounts[sessionId];
  if (!rec || rec.day !== day) {
    callCounts[sessionId] = { day, count: 1 };
    return 1;
  }
  rec.count += 1;
  return rec.count;
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'method_not_allowed' })
    };
  }

  const sessionId = event.headers['x-session-id'] || event.headers['X-Session-Id'];
  if (!sessionId) {
    return {
      statusCode: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'missing_session_id' })
    };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'server_misconfigured' })
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'invalid_json' })
    };
  }

  const { systemPrompt, userMessage, max_tokens } = payload;
  if (!systemPrompt || !userMessage) {
    return {
      statusCode: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'missing_fields' })
    };
  }

  const count = bumpCount(sessionId);
  if (count > DAILY_LIMIT) {
    return {
      statusCode: 429,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'limit_reached' })
    };
  }

  const tokens = Math.min(Math.max(parseInt(max_tokens, 10) || 600, 1), 8000);

  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: tokens,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }]
      })
    });

    if (!resp.ok) {
      const detail = await resp.text();
      return {
        statusCode: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'upstream_error', status: resp.status, detail })
      };
    }

    const data = await resp.json();
    const text = data?.content?.[0]?.text ?? '';

    return {
      statusCode: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'fetch_failed', message: String(err) })
    };
  }
};
