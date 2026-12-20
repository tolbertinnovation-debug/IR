/* ImpactReach Foundation website assistant (chat box).
   Common questions are answered instantly from the text below. Typed
   questions go to IRF's relay (see chatbot/README.md), which holds the
   Grandpa AI key on a server. No key is ever in this file. */
(() => {
  // Address of the deployed relay, e.g. 'https://irf-assistant.vercel.app/api/chat'.
  // Leave empty until it is deployed: the box then answers the common
  // questions and points other questions to IRF's email and phone.
  const ENDPOINT = '';

  if (document.querySelector('.irf-chat')) return;

  const EMAIL = 'impactreachfoundation@gmail.com';
  const STORE = 'irf-chat-v1';
  const ROOT = new URL('./', document.querySelector('script[src*="chatbot.js"]')?.src || location.href).pathname;
  const page = (path) => ROOT + path.replace(/^\//, '');

  const QUICK = [
    { q: 'How can I donate?', a: `Thank you for wanting to help! IRF receives donations by **international bank transfer**. The official transfer details are on the [Donate page](/donate/).\n\nBefore sending, please **confirm the details with IRF and your bank**. The website does not take card or online payments.` },
    { q: 'Sponsor a child', a: `Through **2,000 Children, One Greater Future**, you can sponsor a vulnerable child's education with an initial contribution of **US$30 per child**.\n\nRead about the initiative on the [2,000 Children page](/children/2000-children/), then give through the [Donate page](/donate/) or email ${EMAIL} to arrange your sponsorship.` },
    { q: 'How can I volunteer?', a: `You can offer your time or professional skills. Share your interest, availability and experience using the form on the [Support Us page](/support/), or email ${EMAIL}.\n\nOpportunities depend on IRF's current needs, and the team will confirm with you.` },
    { q: 'What programs does IRF run?', a: `IRF works through five connected program areas:\n- Youth Skills & Employment\n- Women & Widow Empowerment\n- Poverty Reduction & Livelihoods\n- Drug Prevention & Rehabilitation Support\n- Family Strengthening & Child Support\n\nSee [Our Programs](/programs/) and the [Flagship Programs](/children/). Please confirm with IRF whether a program is accepting people right now.` },
    { q: 'Partner with IRF', a: `IRF welcomes churches, foundations, NGOs, businesses, universities, diaspora groups and individuals as partners. See [Partners](/partners/) for the ways to work together, or email ${EMAIL} to start the conversation.` },
    { q: 'Contact IRF', a: `- Email: ${EMAIL}\n- Phone / WhatsApp: +231 773 224 296 or +231 886 421 636\n- Address: Rock Hill, ELWA, Paynesville City, Liberia (please confirm a visit first)\n\nYou can also send a message from the [Contact page](/contact/).` },
  ];

  const GREETING = `Hello! I'm the ImpactReach Foundation assistant. Ask me about our programs, sponsoring a child, donating, volunteering or partnering, or pick a question below.`;
  const OFFLINE = `I can answer the common questions below right away. For anything else, please email **${EMAIL}** or call **+231 773 224 296**, and the IRF team will reply.`;

  // ---------- safe formatting of replies ----------
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SITE_PATH = /^\/(?:[a-z0-9-]+\/)*(?:#[a-z0-9-]+)?$/i;
  function inline(text) {
    let s = esc(text);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) => {
      const h = href.replace(/&amp;/g, '&');
      if (SITE_PATH.test(h)) return `<a href="${esc(page(h))}">${label}</a>`;
      if (/^https:\/\/(www\.)?impactreachglobal\.org\//i.test(h)) return `<a href="${esc(h)}">${label}</a>`;
      return label;
    });
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(>])(\/(?:[a-z0-9-]+\/)+)(?=[\s).,;:!?<]|$)/gi, (m, pre, path) => `${pre}<a href="${esc(page(path))}">${path}</a>`);
    s = s.replace(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi, (m, e, off, all) => (all.slice(Math.max(0, off - 8), off).includes('href') ? m : `<a href="mailto:${e}">${e}</a>`));
    s = s.replace(/(\+231[\d\s]{9,13}\d)/g, (m) => `<a href="tel:${m.replace(/\s/g, '')}">${m}</a>`);
    return s;
  }
  function format(text) {
    const lines = String(text).replace(/\r/g, '').split('\n');
    let html = ''; let list = false;
    for (const raw of lines) {
      const line = raw.trim();
      const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (item) { if (!list) { html += '<ul>'; list = true; } html += `<li>${inline(item[1])}</li>`; continue; }
      if (list) { html += '</ul>'; list = false; }
      if (line) html += `<p>${inline(line.replace(/^#+\s*/, ''))}</p>`;
    }
    if (list) html += '</ul>';
    return html;
  }

  // ---------- build the box ----------
  const icon = {
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.6.5-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 14.5v-9Z"/><path d="M8 8.5h8M8 11.5h5"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>',
  };
  const logo = document.querySelector('.brand__logo')?.getAttribute('src') || page('assets/irf-logo-small.jpg');

  const wrap = document.createElement('div');
  wrap.className = 'irf-chat';
  wrap.innerHTML = `
    <button class="irf-chat__launcher" type="button" aria-expanded="false" aria-controls="irf-chat-panel">
      ${icon.chat}<span>Ask IRF</span>
    </button>
    <section class="irf-chat__panel" id="irf-chat-panel" role="dialog" aria-modal="false" aria-labelledby="irf-chat-title" hidden>
      <header class="irf-chat__head">
        <img src="${esc(logo)}" alt="" width="40" height="40">
        <div><h2 id="irf-chat-title">IRF Assistant</h2><p>Questions about our work, giving and volunteering</p></div>
        <button class="irf-chat__icon-btn" type="button" data-chat-reset aria-label="Start a new conversation" title="New conversation">${icon.reset}</button>
        <button class="irf-chat__icon-btn" type="button" data-chat-close aria-label="Close chat">${icon.close}</button>
      </header>
      <div class="irf-chat__log" role="log" aria-live="polite" aria-relevant="additions" tabindex="0" aria-label="Conversation"></div>
      <div class="irf-chat__quick" aria-label="Common questions"></div>
      <form class="irf-chat__form">
        <label class="sr-only" for="irf-chat-input">Type your question</label>
        <textarea id="irf-chat-input" rows="1" maxlength="1200" placeholder="Type your question…" autocomplete="off"></textarea>
        <button type="submit" class="irf-chat__send" aria-label="Send">${icon.send}</button>
      </form>
      <p class="irf-chat__note">Answers are automated and may contain mistakes. Please don't share bank or card details here. For official information, email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
    </section>`;
  document.body.append(wrap);
  document.body.classList.add('has-irf-chat');

  const launcher = wrap.querySelector('.irf-chat__launcher');
  const panel = wrap.querySelector('.irf-chat__panel');
  const log = wrap.querySelector('.irf-chat__log');
  const quick = wrap.querySelector('.irf-chat__quick');
  const form = wrap.querySelector('.irf-chat__form');
  const input = wrap.querySelector('textarea');
  const send = wrap.querySelector('.irf-chat__send');

  // ---------- conversation state ----------
  let history = [];
  try { history = JSON.parse(sessionStorage.getItem(STORE) || '[]'); } catch { history = []; }
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-30))); } catch { /* private mode */ } };
  let busy = false;

  function bubble(role, text, extra = '') {
    const el = document.createElement('div');
    el.className = `irf-chat__msg irf-chat__msg--${role} ${extra}`.trim();
    el.innerHTML = role === 'user' ? `<p>${esc(text)}</p>` : format(text);
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function renderQuick() {
    quick.innerHTML = '';
    QUICK.forEach(({ q }) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = q;
      b.addEventListener('click', () => ask(q, true));
      quick.append(b);
    });
  }
  function renderAll() {
    log.innerHTML = '';
    bubble('assistant', GREETING);
    history.forEach((m) => bubble(m.role, m.content));
    renderQuick();
  }

  async function ask(text, fromQuick = false) {
    const question = text.trim();
    if (!question || busy) return;
    bubble('user', question);
    history.push({ role: 'user', content: question });
    save();

    const preset = QUICK.find((x) => x.q === question);
    if (preset && fromQuick) {
      bubble('assistant', preset.a);
      history.push({ role: 'assistant', content: preset.a });
      save();
      return;
    }
    if (!ENDPOINT) {
      bubble('assistant', OFFLINE);
      history.push({ role: 'assistant', content: OFFLINE });
      save();
      return;
    }

    busy = true; send.disabled = true;
    const typing = bubble('assistant', '', 'irf-chat__msg--typing');
    typing.innerHTML = '<span></span><span></span><span></span><span class="sr-only">The assistant is typing</span>';
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-12) }),
      });
      const d = await r.json().catch(() => ({}));
      typing.remove();
      if (r.ok && d.answer) {
        bubble('assistant', d.answer);
        history.push({ role: 'assistant', content: d.answer });
        save();
      } else {
        bubble('assistant', `${d.error || 'Sorry, I could not answer just now.'} You can also email **${EMAIL}**.`, 'irf-chat__msg--error');
        history.pop(); save();
      }
    } catch {
      typing.remove();
      bubble('assistant', `I could not connect just now. Please check your internet connection and try again, or email **${EMAIL}**.`, 'irf-chat__msg--error');
      history.pop(); save();
    } finally {
      busy = false; send.disabled = false;
    }
  }

  // ---------- open / close ----------
  function open() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    wrap.classList.add('is-open');
    document.body.classList.add('irf-chat-open');
    if (!log.childElementCount) renderAll();
    log.scrollTop = log.scrollHeight;
    if (window.matchMedia('(min-width: 721px)').matches) input.focus();
    else panel.querySelector('[data-chat-close]').focus();
  }
  function close() {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    wrap.classList.remove('is-open');
    document.body.classList.remove('irf-chat-open');
    launcher.focus();
  }
  launcher.addEventListener('click', () => (panel.hidden ? open() : close()));
  wrap.querySelector('[data-chat-close]').addEventListener('click', close);
  wrap.querySelector('[data-chat-reset]').addEventListener('click', () => {
    history = []; save(); renderAll(); input.focus();
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = ''; input.style.height = '';
    ask(text);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  input.addEventListener('input', () => {
    input.style.height = '';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  });
})();
