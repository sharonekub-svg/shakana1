const Anthropic = require('@anthropic-ai/sdk');
const dns = require('dns').promises;
const net = require('net');

const MAX_REQUESTS_PER_MINUTE = 10;
const rateBuckets = new Map();

// Demo guardrails — bound every free-text field so a hostile client can't
// blow up the prompt or our token bill. We re-derive the full prompt
// server-side and never trust client-sent instructions.
const MAX_FIELD_CHARS = 120;
const MAX_SITE_CHARS = 7000;
const ALLOWED_TONES = ['חברי', 'מקצועי', 'שיווקי', 'הומוריסטי', 'יוקרתי', 'אנרגטי'];
const ALLOWED_PLATFORMS = ['אינסטגרם', 'פייסבוק', 'טיקטוק', 'וואטסאפ'];

const POST_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    detected: {
      type: 'object',
      additionalProperties: false,
      properties: {
        business_name: { type: 'string' },
        business_type: { type: 'string' },
        audience: { type: 'string' },
      },
      required: ['business_name', 'business_type', 'audience'],
    },
    week_theme: { type: 'string' },
    posts: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          day: { type: 'string' },
          hook: { type: 'string' },
          body: { type: 'string' },
          cta: { type: 'string' },
          hashtags: { type: 'array', items: { type: 'string' } },
          image_idea: { type: 'string' },
          image_prompt: { type: 'string' },
        },
        required: ['day', 'hook', 'body', 'cta', 'hashtags', 'image_idea', 'image_prompt'],
      },
    },
  },
  required: ['detected', 'week_theme', 'posts'],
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

function clean(value, fallback = '') {
  const text = String(value ?? '').trim().slice(0, MAX_FIELD_CHARS);
  return text || fallback;
}

// --- SSRF protection ---------------------------------------------------------
// We let users paste ANY business website, so we can't allowlist hosts. Instead
// we hard-block requests that resolve to private/internal address space, and
// re-validate on every redirect hop.
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true; // link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  const v6 = ip.toLowerCase();
  if (v6 === '::1' || v6 === '::') return true;
  if (v6.startsWith('fe80') || v6.startsWith('fc') || v6.startsWith('fd')) return true;
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIp(mapped[1]);
  return false;
}

async function assertSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    const err = new Error('invalid_url');
    err.status = 400;
    throw err;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    const err = new Error('invalid_url');
    err.status = 400;
    throw err;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    const err = new Error('blocked_host');
    err.status = 400;
    throw err;
  }
  // Resolve and reject if ANY resolved address is private.
  let addrs;
  try {
    addrs = await dns.lookup(host, { all: true });
  } catch {
    const err = new Error('dns_failed');
    err.status = 400;
    throw err;
  }
  if (addrs.some((a) => isPrivateIp(a.address))) {
    const err = new Error('blocked_host');
    err.status = 400;
    throw err;
  }
  return parsed;
}

async function fetchSiteHtml(rawUrl, redirectsLeft = 3) {
  const url = await assertSafePublicUrl(rawUrl);
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8',
    },
  });
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    if (redirectsLeft <= 0) {
      const err = new Error('too_many_redirects');
      err.status = 400;
      throw err;
    }
    const location = response.headers.get('location');
    if (!location) return '';
    return fetchSiteHtml(new URL(location, url).toString(), redirectsLeft - 1);
  }
  if (!response.ok) {
    const err = new Error('site_fetch_failed');
    err.status = 422;
    throw err;
  }
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType && !contentType.includes('text/html')) {
    const err = new Error('not_a_website');
    err.status = 422;
    throw err;
  }
  return (await response.text()).slice(0, 1_500_000);
}

// Pull the meaningful text out of a page: title, meta/OG description, and the
// visible body text, with scripts/styles/markup stripped.
function htmlToText(html) {
  const grab = (re) => (html.match(re)?.[1] || '').trim();
  const title = grab(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDesc = grab(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
  const ogDesc = grab(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);

  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

  return [
    title && `כותרת האתר: ${title}`,
    metaDesc && `תיאור: ${metaDesc}`,
    ogDesc && ogDesc !== metaDesc && `תיאור נוסף: ${ogDesc}`,
    `תוכן הדף: ${body}`,
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, MAX_SITE_CHARS);
}

function buildPromptFromSite({ siteText, sourceUrl, tone, platform }) {
  return `אתה אסטרטג תוכן ישראלי שכותב לרשתות חברתיות לעסקים קטנים. נתון לך תוכן שנשלף מאתר/דף של עסק. תחילה הסק מהו העסק (שם, סוג, קהל יעד), ואז כתוב תוכנית פוסטים לשבוע שלם (7 פוסטים, ראשון עד שבת).

מקור: ${sourceUrl}
תוכן שנשלף מהאתר:
"""
${siteText}
"""

החזר באובייקט detected את מה שהסקת: business_name (אם לא ברור — נחש בהיגיון), business_type, audience.

${requirementsBlock(tone, platform)}`;
}

function buildPromptManual({ businessName, businessType, audience, tone, platform }) {
  return `אתה אסטרטג תוכן ישראלי שכותב לרשתות חברתיות לעסקים קטנים. כתוב תוכנית פוסטים לשבוע שלם (7 פוסטים, ראשון עד שבת) עבור העסק הבא.

פרטי העסק:
- שם העסק: ${businessName}
- סוג העסק: ${businessType}
- קהל היעד: ${audience}

החזר באובייקט detected את הפרטים שקיבלת (business_name, business_type, audience).

${requirementsBlock(tone, platform)}`;
}

function requirementsBlock(tone, platform) {
  return `פלטפורמה: ${platform}. טון הדיבור: ${tone}.

דרישות חובה:
- עברית טבעית וזורמת, לא תרגומית. כתוב כמו ישראלי אמיתי שמדבר אל הקהל שלו.
- התאם להקשר הישראלי: ימים בשבוע (ראשון יום עבודה, שישי-שבת סוף שבוע), חגים ועונות אם מתאים, סלנג מדוד.
- כל פוסט: פתיח (hook) שעוצר את הגלילה, גוף קצר וקולע, קריאה לפעולה (cta) ברורה, 4-6 האשטגים רלוונטיים, ורעיון מוחשי לתמונה/וידאו (image_idea בעברית).
- בנוסף, לכל פוסט הפק image_prompt **באנגלית** — פרומפט ויזואלי ומפורט למחולל תמונות (FLUX): תאר סצנה, סגנון, תאורה, צבעוניות וזווית. בלי טקסט בתוך התמונה, בלי לוגואים. תרגם את הרעיון העברי לתיאור ויזואלי שעומד בפני עצמו.
- גוון את סוגי הפוסטים: ערך/טיפ, מאחורי הקלעים, הוכחה חברתית, מבצע/הנעה, שאלה למעורבות, סיפור, השקה.
- בלי קלישאות ריקות ובלי אימוג'ים מוגזמים (אחד-שניים לפוסט לכל היותר).
- החזר גם week_theme: משפט אחד שמסכם את הקו המנחה של השבוע.`;
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true });
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' });

  try {
    checkRateLimit(req);

    if (!process.env.ANTHROPIC_API_KEY) {
      return sendJson(res, 500, { error: 'server_not_configured' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    const tone = ALLOWED_TONES.includes(body.tone) ? body.tone : 'חברי';
    const platform = ALLOWED_PLATFORMS.includes(body.platform) ? body.platform : 'אינסטגרם';
    const url = String(body.url ?? '').trim();

    let prompt;
    if (url) {
      const html = await fetchSiteHtml(url);
      const siteText = htmlToText(html);
      if (siteText.replace(/[^֐-׿a-zA-Z]/g, '').length < 40) {
        return sendJson(res, 422, { error: 'site_too_thin' });
      }
      prompt = buildPromptFromSite({ siteText, sourceUrl: url, tone, platform });
    } else {
      const businessType = clean(body.businessType);
      if (!businessType) return sendJson(res, 400, { error: 'missing_business_type' });
      prompt = buildPromptManual({
        businessName: clean(body.businessName, 'העסק שלי'),
        businessType,
        audience: clean(body.audience, 'קהל רחב מקומי'),
        tone,
        platform,
      });
    }

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 8000,
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: POST_SCHEMA },
      },
      messages: [{ role: 'user', content: prompt }],
    });

    if (response.stop_reason === 'refusal') {
      return sendJson(res, 422, { error: 'content_refused' });
    }

    const textBlock = response.content.find((b) => b.type === 'text');
    if (!textBlock) return sendJson(res, 502, { error: 'empty_response' });

    let data;
    try {
      data = JSON.parse(textBlock.text);
    } catch {
      return sendJson(res, 502, { error: 'bad_model_output' });
    }

    return sendJson(res, 200, data);
  } catch (err) {
    const status = err.status || 500;
    return sendJson(res, status, {
      error: status >= 500 ? 'internal' : err.message || 'request_failed',
    });
  }
};
