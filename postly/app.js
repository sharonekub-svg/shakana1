const form = document.getElementById('demo-form');
const submitBtn = document.getElementById('submit-btn');
const loading = document.getElementById('loading');
const results = document.getElementById('results');
const postsEl = document.getElementById('posts');
const weekThemeEl = document.getElementById('week-theme');
const detectedEl = document.getElementById('detected');
const errorEl = document.getElementById('form-error');
const shareBtn = document.getElementById('share-btn');
const toggleManual = document.getElementById('toggle-manual');
const manualFields = document.getElementById('manual-fields');

let lastData = null;

toggleManual.addEventListener('click', (e) => {
  e.preventDefault();
  manualFields.hidden = !manualFields.hidden;
  toggleManual.textContent = manualFields.hidden ? 'אין לי אתר? תארו ידנית' : 'יש לי אתר? הדביקו קישור למעלה';
});

const ERRORS = {
  rate_limited: 'יותר מדי בקשות כרגע. נסו שוב בעוד דקה.',
  invalid_url: 'הקישור לא נראה תקין. בדקו ונסו שוב.',
  blocked_host: 'אי אפשר לגשת לכתובת הזו.',
  site_fetch_failed: 'לא הצלחנו לטעון את האתר. בדקו את הקישור או תארו את העסק ידנית.',
  not_a_website: 'הקישור לא מוביל לעמוד אתר רגיל. נסו קישור אחר.',
  site_too_thin: 'לא מצאנו מספיק מידע באתר. נסו דף אחר או תארו את העסק ידנית.',
  missing_business_type: 'הדביקו קישור לאתר, או תארו מה סוג העסק.',
};

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.hidden = true;

  const data = Object.fromEntries(new FormData(form).entries());
  if (!data.url?.trim() && !data.businessType?.trim()) {
    showError('הדביקו קישור לאתר העסק, או לחצו "אין לי אתר" ותארו אותו.');
    return;
  }

  setLoading(true, !!data.url?.trim());
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(ERRORS[json.error] || 'משהו השתבש. נסו שוב בעוד רגע.');
    if (!json.posts?.length) throw new Error('לא הצלחנו לייצר פוסטים. נסו לנסח אחרת.');

    lastData = json;
    render(json);
  } catch (err) {
    showError(err.message || 'שגיאה לא צפויה.');
  } finally {
    setLoading(false);
  }
});

function setLoading(on, fromUrl) {
  loading.hidden = !on;
  submitBtn.disabled = on;
  submitBtn.textContent = on ? 'רגע...' : 'צרו לי שבוע פוסטים';
  if (on) {
    results.hidden = true;
    loading.querySelector('p').textContent = fromUrl
      ? 'קוראים את האתר שלכם וכותבים... רגע אחד ✍️'
      : 'פוסטלי כותב לכם... רגע אחד ✍️';
  }
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
}

function render(data) {
  const d = data.detected;
  if (d && (d.business_name || d.business_type)) {
    const name = d.business_name && d.business_name !== 'העסק שלי' ? d.business_name : '';
    detectedEl.textContent = `זיהינו: ${[name, d.business_type].filter(Boolean).join(' · ')}`;
    detectedEl.hidden = false;
  } else {
    detectedEl.hidden = true;
  }
  weekThemeEl.textContent = data.week_theme ? `הקו של השבוע: ${data.week_theme}` : '';
  postsEl.innerHTML = '';

  data.posts.forEach((p) => {
    const card = document.createElement('div');
    card.className = 'post';
    card.innerHTML = `
      <span class="day">${esc(p.day)}</span>
      <div class="hook">${esc(p.hook)}</div>
      <div class="body">${esc(p.body)}</div>
      <div class="cta">${esc(p.cta)}</div>
      <div class="tags">${(p.hashtags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      <div class="img-idea"><b>רעיון לתמונה:</b> ${esc(p.image_idea)}</div>
      <button class="copy-post" type="button">העתקת הפוסט</button>
    `;
    card.querySelector('.copy-post').addEventListener('click', (e) => copyPost(p, e.target));
    postsEl.appendChild(card);
  });

  results.hidden = false;
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function postToText(p) {
  const tags = (p.hashtags || []).join(' ');
  return `${p.hook}\n\n${p.body}\n\n${p.cta}\n\n${tags}`.trim();
}

async function copyPost(p, btn) {
  try {
    await navigator.clipboard.writeText(postToText(p));
    const original = btn.textContent;
    btn.textContent = 'הועתק ✓';
    setTimeout(() => (btn.textContent = original), 1500);
  } catch {
    /* clipboard blocked — ignore */
  }
}

shareBtn.addEventListener('click', async () => {
  const shareData = {
    title: 'פוסטלי',
    text: 'יצרתי שבוע שלם של פוסטים לעסק שלי בשניות עם פוסטלי 🤖✍️',
    url: location.origin,
  };
  try {
    if (navigator.share) await navigator.share(shareData);
    else {
      await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      shareBtn.textContent = 'הקישור הועתק ✓';
      setTimeout(() => (shareBtn.textContent = 'שיתוף ✦'), 1600);
    }
  } catch {
    /* user cancelled — ignore */
  }
});

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
