const Anthropic = require('@anthropic-ai/sdk');

const MAX_REQUESTS_PER_MINUTE = 10;
const rateBuckets = new Map();

// Demo guardrails — bound every free-text field so a hostile client can't
// blow up the prompt or our token bill. We re-derive the full prompt
// server-side and never trust client-sent instructions.
const MAX_FIELD_CHARS = 120;
const ALLOWED_TONES = ['חברי', 'מקצועי', 'שיווקי', 'הומוריסטי', 'יוקרתי', 'אנרגטי'];
const ALLOWED_PLATFORMS = ['אינסטגרם', 'פייסבוק', 'טיקטוק', 'וואטסאפ'];

const POST_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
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
        },
        required: ['day', 'hook', 'body', 'cta', 'hashtags', 'image_idea'],
      },
    },
  },
  required: ['week_theme', 'posts'],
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

function buildPrompt({ businessType, businessName, tone, platform, audience }) {
  return `אתה אסטרטג תוכן ישראלי שכותב לרשתות חברתיות לעסקים קטנים. כתוב תוכנית פוסטים לשבוע שלם (7 פוסטים, ראשון עד שבת) עבור העסק הבא.

פרטי העסק:
- שם העסק: ${businessName}
- סוג העסק: ${businessType}
- קהל היעד: ${audience}
- פלטפורמה: ${platform}
- טון הדיבור הרצוי: ${tone}

דרישות חובה:
- עברית טבעית וזורמת, לא תרגומית. כתוב כמו ישראלי אמיתי שמדבר אל הקהל שלו.
- התאם את התוכן להקשר הישראלי: ימים בשבוע (ראשון הוא יום עבודה, שישי-שבת סוף שבוע), חגים ועונות רלוונטיים אם מתאים, סלנג מדוד ולא מוגזם.
- כל פוסט: פתיח (hook) שעוצר את הגלילה, גוף קצר וקולע, קריאה לפעולה (cta) ברורה, 4-6 האשטגים בעברית/אנגלית רלוונטיים, ורעיון מוחשי לתמונה/וידאו.
- גוון את סוגי הפוסטים לאורך השבוע: ערך/טיפ, מאחורי הקלעים, הוכחה חברתית/המלצה, מבצע/הנעה, שאלה שמייצרת מעורבות, סיפור, השקה.
- בלי קלישאות ריקות, בלי "הצטרפו אלינו למסע", בלי אימוג'ים מוגזמים (אימוג'י אחד-שניים לפוסט לכל היותר).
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

    const input = {
      businessName: clean(body.businessName, 'העסק שלי'),
      businessType: clean(body.businessType),
      audience: clean(body.audience, 'קהל רחב מקומי'),
      tone: ALLOWED_TONES.includes(body.tone) ? body.tone : 'חברי',
      platform: ALLOWED_PLATFORMS.includes(body.platform) ? body.platform : 'אינסטגרם',
    };

    if (!input.businessType) {
      return sendJson(res, 400, { error: 'missing_business_type' });
    }

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 8000,
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: POST_SCHEMA },
      },
      messages: [{ role: 'user', content: buildPrompt(input) }],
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
