const form = document.getElementById('demo-form');
const submitBtn = document.getElementById('submit-btn');
const loading = document.getElementById('loading');
const results = document.getElementById('results');
const postsEl = document.getElementById('posts');
const weekThemeEl = document.getElementById('week-theme');
const errorEl = document.getElementById('form-error');
const shareBtn = document.getElementById('share-btn');

let lastData = null;

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.hidden = true;

  const data = Object.fromEntries(new FormData(form).entries());
  if (!data.businessType?.trim()) {
    showError('צריך לפחות לכתוב מה סוג העסק 🙂');
    return;
  }

  setLoading(true);
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (res.status === 429) throw new Error('יותר מדי בקשות כרגע. נסו שוב בעוד דקה.');
    if (!res.ok) throw new Error('משהו השתבש. נסו שוב בעוד רגע.');

    const json = await res.json();
    if (!json.posts?.length) throw new Error('לא הצלחנו לייצר פוסטים. נסו לנסח אחרת.');

    lastData = json;
    render(json);
  } catch (err) {
    showError(err.message || 'שגיאה לא צפויה.');
  } finally {
    setLoading(false);
  }
});

function setLoading(on) {
  loading.hidden = !on;
  submitBtn.disabled = on;
  submitBtn.textContent = on ? 'רגע...' : 'צרו לי שבוע פוסטים';
  if (on) results.hidden = true;
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
}

function render(data) {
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
