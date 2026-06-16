const { createHiggsfieldClient } = require('@higgsfield/client/v2');

const MAX_REQUESTS_PER_MINUTE = 8;
const MAX_PROMPT_CHARS = 1500;
const rateBuckets = new Map();

// Map a social platform to the aspect ratio Higgsfield expects.
const ASPECT_BY_PLATFORM = {
  אינסטגרם: '4:5',
  פייסבוק: '1:1',
  טיקטוק: '9:16',
  וואטסאפ: '1:1',
};

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.end(JSON.stringify(body));
}

function checkRateLimit(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowStart = now - 60_000;
  const bucket = (rateBuckets.get(ip) || []).filter((ts) => ts > windowStart);
  if (bucket.length >= MAX_REQUESTS_PER_MINUTE) {
    const err = new Error('rate_limited');
    err.status = 429;
    throw err;
  }
  bucket.push(now);
  rateBuckets.set(ip, bucket);
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' });

  try {
    checkRateLimit(req);

    if (!process.env.HIGGSFIELD_API_KEY) {
      return sendJson(res, 500, { error: 'image_not_configured' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const prompt = String(body.prompt ?? '').trim().slice(0, MAX_PROMPT_CHARS);
    if (!prompt) return sendJson(res, 400, { error: 'missing_prompt' });

    const aspect = ASPECT_BY_PLATFORM[body.platform] || '1:1';

    // HIGGSFIELD_API_KEY is expected as "KEY_ID:KEY_SECRET".
    const client = createHiggsfieldClient({ credentials: process.env.HIGGSFIELD_API_KEY });

    const jobSet = await client.subscribe('flux-pro/kontext/max/text-to-image', {
      input: {
        prompt,
        aspect_ratio: aspect,
        safety_tolerance: 2,
      },
      withPolling: true,
    });

    if (!jobSet.isCompleted) {
      return sendJson(res, 502, { error: 'image_generation_failed' });
    }

    const url = jobSet.jobs?.[0]?.results?.raw?.url;
    if (!url) return sendJson(res, 502, { error: 'no_image_returned' });

    return sendJson(res, 200, { url });
  } catch (err) {
    const status = err.status || 500;
    return sendJson(res, status, {
      error: status >= 500 ? 'internal' : err.message || 'request_failed',
    });
  }
};
