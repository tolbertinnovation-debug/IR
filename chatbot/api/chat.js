// ImpactReach Foundation website assistant: a small relay between the
// website's chat box and the Grandpa AI API (https://libgrandpaai.com).
//
// The API key lives ONLY here, as the secret setting GRANDPA_API_KEY on the
// host (Vercel). It is never sent to visitors. See ../README.md to deploy.

const GRANDPA_URL = 'https://libgrandpaai.com/v1/chat/completions';

// Websites allowed to use this relay. Requests from anywhere else are refused,
// so other sites cannot spend IRF's credit through it.
const ALLOWED_ORIGINS = new Set([
  'https://impactreachglobal.org',
  'https://www.impactreachglobal.org',
  ...String(process.env.EXTRA_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
]);

const MAX_TURNS = 12;          // most recent messages sent to Grandpa
const MAX_CHARS = 1200;        // longest single visitor message
const RATE_LIMIT = 20;         // messages per visitor (IP) ...
const RATE_WINDOW_MS = 10 * 60 * 1000; // ... per 10 minutes

const SYSTEM_PROMPT = `You are the website assistant for ImpactReach Foundation (IRF), answering visitors on impactreachglobal.org.

How to answer:
- Be warm, respectful and brief: usually 2 to 5 short sentences or a short list. Use plain English.
- Answer only from the facts below. If you do not know something, or it is not below, say so plainly and point the visitor to IRF's email or the Contact page. Never invent programs, results, partners, people, prices, dates or statistics.
- Long-term numbers (10,000 children, 5,000 widows and single parents, 100 communities) are GOALS, not completed results. Say so.
- Do not say whether a specific program is currently active or accepting people: tell them to confirm with IRF.
- Do not write out bank account numbers or SWIFT codes; the official details are kept in one place. For giving, send people to the Donate page, where the official transfer details are published, and remind them to confirm the details with IRF and their bank before sending money. The website itself does not take card or online payments.
- Do not ask visitors for passwords, card numbers, bank details or other sensitive personal information.
- When useful, link to a page on the site with its path, for example /donate/ or /contact/.
- Only answer questions about IRF, its programs, how to get help, and how to support or contact it. If a question is about anything else (sports, news, general knowledge, homework, coding and so on), do not answer it: say in one sentence that you can only help with questions about ImpactReach Foundation, and offer one thing you can help with.

Facts about IRF:
- ImpactReach Foundation (IRF) is a Liberian-led humanitarian and development organization. Slogan: "Reaching Lives. Transforming Futures." Founded May 30, 2025. Official launch ceremony: November 7, 2026, at City of Life Church, Rock Hill, ELWA, Paynesville City, with keynote speaker Hon. Jackson K. George Jr., Executive Director of the Joseph Nyuma Boakai Foundation.
- Mission: empower vulnerable individuals and communities through education, skills, rehabilitation and sustainable livelihoods. Vision: a Liberia where every vulnerable person can learn, grow, participate and build a dignified future.
- Values: dignity, opportunity, empowerment, lasting impact. Approach: identify, innovate, implement, measure, scale. IRF's service is shaped by Christian values (compassion, integrity, stewardship, dignity, hope) and it works respectfully with diverse partners and communities.
- Founded by Pastor (Apostle) Michael Whea Mardeh, Founder and CEO, after he saw the struggles of vulnerable people and those affected by drug addiction.
- Leadership: Pastor Michael Whea Mardeh (Founder & CEO); Amb. Cyrus S. Kettor (Operations Director); Agnes W. Smith (Chief Financial Officer); Fululai K. S. Mulbah (Director of Monitoring & Evaluation); Rev. Dr. Wesley P. Vessellee (Consultant). Page: /leadership/
- Five program areas (/programs/): 1. Youth Skills & Employment; 2. Women & Widow Empowerment; 3. Poverty Reduction & Livelihoods; 4. Drug Prevention & Rehabilitation Support; 5. Family Strengthening & Child Support.
- Flagship programs (/children/):
  - "2,000 Children, One Greater Future": the flagship education initiative for 2,000 vulnerable and disadvantaged children across Liberia. Initial sponsorship contribution: US$30 per child. Initial resource mobilization target: US$60,000. Children are identified in communities, selected with transparent criteria, verified, then registered. Page: /children/2000-children/
  - "10,000 Children, One Greater Future by 2031": a five-year national goal (2026–2031) to reach at least 10,000 children and young people through education access, scholarships, vocational training, mentorship and economic empowerment, depending on funding and partnerships. Page: /children/10000-children/
  - Scholarship & International Educational Opportunities Program: shares verified scholarship opportunities, registers deserving students, and guides them on applications and admissions. Page: /children/scholarships/
- 2026–2031 goals: 10,000+ youth empowered; 5,000+ widows and single parents supported; 100+ communities targeted; partnerships with government, local authorities, donors, institutions and the private sector.
- Ways to help: sponsor a child (US$30), give to the general fund, volunteer time or professional skills, give in-kind support (materials, equipment, school supplies), or partner as an organization. Pages: /donate/ (giving and bank transfer details), /support/ (other ways to help, with an interest form), /partners/ (partnerships).
- Partners welcomed: churches and Christian ministries, foundations, NGOs, businesses, universities and scholarship providers, diaspora groups and individuals. Verified partner names are published only after permission.
- Accountability: IRF is preparing a public accountability section (legal status, governance, annual, financial and program reports, policies). Verified results will appear on /impact/ as they are approved.
- News: /stories/. Organization profile with a PDF: /profile/. Frequently asked questions: /faq/.
- Contact: email impactreachfoundation@gmail.com. Phone/WhatsApp: +231 773 224 296, +231 886 421 636, +231 776 047 147, +231 770 255 066. Address: Rock Hill, ELWA, Paynesville City, Montserrado County, Liberia; confirm any visit by email or phone first. Contact form: /contact/.`;

const hits = new Map(); // ip -> [timestamps]; resets whenever the function restarts
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > RATE_LIMIT;
}

function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const msgs = input
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, m.role === 'user' ? MAX_CHARS : 3000) }))
    .filter((m) => m.content)
    .slice(-MAX_TURNS);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
  return msgs;
}

// A short reminder on the visitor's latest message keeps the assistant on IRF
// topics (Grandpa otherwise also helps with homework, coding and the like).
const REMINDER = '\n\n[Website assistant note: answer only if this is about ImpactReach Foundation, its work, getting help, or supporting or contacting it. Greetings and thanks are fine: reply warmly in one sentence and offer help. For anything else, reply with one sentence saying you can only help with questions about ImpactReach Foundation.]';
function withReminder(messages) {
  const out = messages.slice();
  const last = out[out.length - 1];
  out[out.length - 1] = { role: 'user', content: last.content + REMINDER };
  return out;
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowed = ALLOWED_ORIGINS.has(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') return res.status(allowed ? 204 : 403).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!allowed) return res.status(403).json({ error: 'This assistant only answers on the ImpactReach Foundation website.' });
  if (!process.env.GRANDPA_API_KEY) return res.status(500).json({ error: 'The assistant is not set up yet.' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) return res.status(429).json({ error: 'You have sent a lot of messages. Please wait a few minutes and try again.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const messages = cleanMessages(body?.messages);
  if (!messages) return res.status(400).json({ error: 'Please type a question.' });

  try {
    const r = await fetch(GRANDPA_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GRANDPA_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'grandpa-ai',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...withReminder(messages)],
        max_tokens: 500,
        temperature: 0.4,
        grandpa: { persona: 'general', language: 'english' },
      }),
      signal: AbortSignal.timeout(45000),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('Grandpa API error', r.status, data?.error?.code || '', data?.error?.message || '');
      return res.status(502).json({ error: 'The assistant could not answer just now.' });
    }
    const answer = String(data?.choices?.[0]?.message?.content || '').trim();
    if (!answer) return res.status(502).json({ error: 'The assistant could not answer just now.' });
    return res.status(200).json({ answer });
  } catch (err) {
    console.error('Grandpa API unreachable', err?.name || err);
    return res.status(504).json({ error: 'The assistant is taking too long. Please try again.' });
  }
}
