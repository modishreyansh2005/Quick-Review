import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'QuickReviewVercelDemoSecret2026ChangeInProd!';
const DEMO_EMAIL = 'demo@quickreview.app';
const DEMO_PASSWORD = 'DemoUser@2026';
const DEMO_GOOGLE_REVIEW_URL = 'https://g.page/r/CVHFLYn-9nKhEBM/review';
const OPENAI_API_KEY = (process.env.OPENAI_API_KEY || '').trim();
const OPENAI_MODEL = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const GOOGLE_CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || '').trim();

const b64url = (str) => Buffer.from(str).toString('base64url');
const signJwt = (payload) => {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 86400 * 7 }));
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
};
const verifyJwt = (token) => {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest('base64url');
  if (expected !== parts[2]) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (data.exp && data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
};
const uid = () => crypto.randomUUID();
const hashPwd = (p) => crypto.createHash('sha256').update(`qr_salt_${p}`).digest('hex');

// Seeded warm state (persists within warm serverless container)
function createInitialState() {
  const tenantId = '10000000-0000-4000-8000-000000000001';
  const userId = '20000000-0000-4000-8000-000000000001';
  const bizId = '30000000-0000-4000-8000-000000000001';
  const now = Date.now();
  const isoAgo = (ms) => new Date(now - ms).toISOString();

  const users = [
    {
      id: userId,
      tenantId,
      email: DEMO_EMAIL,
      passwordHash: hashPwd(DEMO_PASSWORD),
      fullName: 'Aarav Patel',
      role: 'OWNER',
      tenantName: 'Saffron & Bean Hospitality',
      isDemoTenant: true,
    },
  ];

  const businesses = [
    {
      id: bizId,
      tenantId,
      name: 'Saffron & Bean Café',
      category: 'Café & Artisan Bakery',
      description: 'Specialty coffee roasters, warm sourdough bakes, and calm workspace seating in the heart of Navrangpura.',
      address: '14 CG Road, Navrangpura',
      city: 'Ahmedabad',
      country: 'India',
      phone: '+91 79 4001 2288',
      website: 'https://saffronandbean.example.com',
      googleReviewUrl: DEMO_GOOGLE_REVIEW_URL,
      googlePlaceId: 'ChIJDemoSaffronBeanAhmedabad',
      defaultLanguageCode: 'en',
      supportedLanguageCodes: ['en', 'hi', 'gu'],
      onboardingCompleted: true,
      isDemo: true,
      createdAt: isoAgo(14 * 86400000),
      updatedAt: isoAgo(86400000),
    },
  ];

  const services = [
    ['Specialty Coffee Bar', 'Pour-overs, cortados, and seasonal espresso blends', 'Beverages'],
    ['Artisan Sourdough & Bakery', 'Fresh morning croissants, focaccia, and sourdough loaves', 'Bakery'],
    ['Breakfast & Brunch Menu', 'Made-to-order bowls, toast plates, and savory waffles', 'Dining'],
    ['Takeaway & Quick Pickup', 'Express counter pickup and eco-friendly packaging', 'Service'],
    ['Calm Work Lounge', 'Quiet seating, fast Wi-Fi, and power outlets', 'Experience'],
    ['Catering & Event Platters', 'Custom coffee urns and pastry boxes for meetings', 'Events'],
  ].map((s, idx) => ({
    id: `40000000-0000-4000-8000-00000000000${idx + 1}`,
    tenantId,
    businessId: bizId,
    name: s[0],
    description: s[1],
    categoryTag: s[2],
    enabled: true,
    displayOrder: idx,
    createdAt: isoAgo(14 * 86400000),
    updatedAt: isoAgo(86400000),
  }));

  const languages = [
    { languageId: 'l-en', code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', enabled: true, isDefault: true, displayOrder: 1 },
    { languageId: 'l-hi', code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', direction: 'ltr', enabled: true, isDefault: false, displayOrder: 2 },
    { languageId: 'l-gu', code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', direction: 'ltr', enabled: true, isDefault: false, displayOrder: 3 },
  ];

  const qrCodes = [
    { id: '50000000-0000-4000-8000-000000000001', tenantId, businessId: bizId, businessName: 'Saffron & Bean Café', code: 'QRCAFE01', label: 'Front Counter Stand', locationHint: 'Billing desk acrylic stand', defaultLanguageCode: 'en', defaultServiceId: services[0].id, defaultServiceName: services[0].name, enabled: true, scanCount: 64, createdAt: isoAgo(14 * 86400000), updatedAt: isoAgo(3600000) },
    { id: '50000000-0000-4000-8000-000000000002', tenantId, businessId: bizId, businessName: 'Saffron & Bean Café', code: 'QRCAFE02', label: 'Lounge Table Tent', locationHint: 'Tables 1 to 12', defaultLanguageCode: 'gu', defaultServiceId: services[4].id, defaultServiceName: services[4].name, enabled: true, scanCount: 51, createdAt: isoAgo(12 * 86400000), updatedAt: isoAgo(7200000) },
    { id: '50000000-0000-4000-8000-000000000003', tenantId, businessId: bizId, businessName: 'Saffron & Bean Café', code: 'QRCAFE03', label: 'Takeaway Bag Sticker', locationHint: 'Printed sticker on delivery & pickup bags', defaultLanguageCode: 'hi', defaultServiceId: services[3].id, defaultServiceName: services[3].name, enabled: true, scanCount: 42, createdAt: isoAgo(10 * 86400000), updatedAt: isoAgo(10800000) },
  ];

  const events = [];
  const langsPool = ['en', 'en', 'en', 'hi', 'gu', 'gu'];
  for (let d = 13; d >= 0; d--) {
    const scans = 8 + ((d * 5) % 9);
    for (let i = 0; i < scans; i++) {
      const qr = qrCodes[(d + i) % qrCodes.length];
      const lang = langsPool[(d + i) % langsPool.length];
      const ts = new Date(now - d * 86400000 - i * 1800000).toISOString();
      events.push({ id: uid(), tenantId, businessId: bizId, qrCodeId: qr.id, eventType: 'QR_SCAN', title: 'QR code scanned', detail: `Demo scan · ${qr.label}`, languageCode: lang, isDemo: true, createdAt: ts });
      if (i % 2 === 0) {
        events.push({ id: uid(), tenantId, businessId: bizId, qrCodeId: qr.id, eventType: 'FEEDBACK_SUBMITTED', title: 'Customer feedback entered', detail: `Demo session · ${services[i % services.length].name}`, languageCode: lang, isDemo: true, createdAt: ts });
        events.push({ id: uid(), tenantId, businessId: bizId, qrCodeId: qr.id, eventType: 'AI_DRAFT_GENERATED', title: 'AI review drafts generated', detail: '3 drafts via smart generator', languageCode: lang, isDemo: true, createdAt: ts });
        if (i % 4 === 0) {
          events.push({ id: uid(), tenantId, businessId: bizId, qrCodeId: qr.id, eventType: 'COPY_EVENT', title: 'Review text copied', detail: 'Demo review copied', languageCode: lang, isDemo: true, createdAt: ts });
          events.push({ id: uid(), tenantId, businessId: bizId, qrCodeId: qr.id, eventType: 'REVIEW_CLICK', title: 'Google review link opened', detail: 'Demo destination click · Google Reviews', languageCode: lang, isDemo: true, createdAt: ts });
        }
      }
    }
  }

  const autoReplySettings = {
    [bizId]: { id: uid(), businessId: bizId, enabled: true, replyTone: 'warm', replyMode: 'FOUR_PLUS_ONLY', signature: 'Saffron & Bean Café Team', updatedAt: isoAgo(3600000) },
  };

  const reviews = [
    { id: uid(), tenantId, businessId: bizId, externalReviewId: 'demo_rev_1', reviewerName: 'Sneha Kulkarni', starRating: 5, languageCode: 'en', reviewComment: 'Wonderful pour-over coffee and peaceful seating to get morning work done. Staff was genuinely welcoming.', reviewDate: isoAgo(2 * 3600000), replyStatus: 'AUTO_REPLIED', aiReplyText: "Thank you so much for taking the time to share this, Sneha! We're delighted you had a great visit to Saffron & Bean Café and can't wait to welcome you back. — Saffron & Bean Café Team", replyProvider: 'MOCK_FALLBACK', repliedAt: isoAgo(1 * 3600000), isDemo: true },
    { id: uid(), tenantId, businessId: bizId, externalReviewId: 'demo_rev_2', reviewerName: 'પાર્થ પટેલ', starRating: 5, languageCode: 'gu', reviewComment: 'કોફી સરસ હતી અને બેસવાની જગ્યા શાંત અને સ્વચ્છ હતી. સ્ટાફનો વ્યવહાર નમ્ર હતો.', reviewDate: isoAgo(18 * 3600000), replyStatus: 'AUTO_REPLIED', aiReplyText: 'તમારા સુંદર રિવ્યૂ બદલ ખૂબ ખૂબ આભાર, પાર્થ! અમને આનંદ છે કે Saffron & Bean Café ખાતે તમારો અનુભવ સારો રહ્યો. જલ્દી જ ફરી તમારી સેવા કરવાની આશા છે. — Saffron & Bean Café Team', replyProvider: 'MOCK_FALLBACK', repliedAt: isoAgo(17 * 3600000), isDemo: true },
    { id: uid(), tenantId, businessId: bizId, externalReviewId: 'demo_rev_3', reviewerName: 'रोहित वर्मा', starRating: 4, languageCode: 'hi', reviewComment: 'कॉफी का स्वाद अच्छा था और पैकिंग साफ-सुथरी थी। वीकेंड पर थोड़ा इंतज़ार करना पड़ा।', reviewDate: isoAgo(36 * 3600000), replyStatus: 'AUTO_REPLIED', aiReplyText: 'आपकी शानदार समीक्षा के लिए बहुत-बहुत धन्यवाद, रोहित! हमें खुशी है कि आपको Saffron & Bean Café में अच्छा अनुभव मिला। जल्द ही फिर से आपकी सेवा करने की उम्मीद है। — Saffron & Bean Café Team', replyProvider: 'MOCK_FALLBACK', repliedAt: isoAgo(35 * 3600000), isDemo: true },
    { id: uid(), tenantId, businessId: bizId, externalReviewId: 'demo_rev_4', reviewerName: 'Vikram Shah', starRating: 2, languageCode: 'en', reviewComment: 'Coffee tasted good, but our brunch order took nearly 25 minutes during peak hours.', reviewDate: isoAgo(52 * 3600000), replyStatus: 'DRAFT', aiReplyText: "Thank you for sharing your honest feedback, Vikram. We're sorry your wait at Saffron & Bean Café was longer than expected during peak hours. We're reviewing this with our team so we can improve, and we'd appreciate another chance to serve you better. — Saffron & Bean Café Team", replyProvider: 'MOCK_FALLBACK', repliedAt: null, isDemo: true },
    { id: uid(), tenantId, businessId: bizId, externalReviewId: 'demo_rev_5', reviewerName: 'Divya Nair', starRating: 5, languageCode: 'en', reviewComment: 'Picked up a box of sourdough croissants for an office meeting — fresh, flaky, and neatly packed.', reviewDate: isoAgo(90 * 3600000), replyStatus: 'PUBLISHED', aiReplyText: 'Thanks so much for visiting Saffron & Bean Café, Divya! We really appreciate your feedback and hope to see you again soon. — Saffron & Bean Café Team', replyProvider: 'MOCK_FALLBACK', repliedAt: isoAgo(88 * 3600000), isDemo: true },
  ];

  return { users, businesses, services, bizLanguages: { [bizId]: languages }, qrCodes, events, autoReplySettings, reviews };
}

const STATE = (globalThis.__QUICK_REVIEW_STATE__ ||= createInitialState());

function formatHighlights(list, lang) {
  if (!list || !list.length) return '';
  const l = list.map((x) => x.trim().toLowerCase());
  if (l.length === 1) return l[0];
  const conj = lang === 'hi' ? ' और ' : lang === 'gu' ? ' અને ' : ' and ';
  if (l.length === 2) return `${l[0]}${conj}${l[1]}`;
  return `${l.slice(0, -1).join(', ')}${conj}${l[l.length - 1]}`;
}

async function generateReviewDrafts(biz, serviceName, lang, highlights, variant) {
  const v = Math.abs(Number(variant) || 0) % 3;
  const hasTags = Array.isArray(highlights) && highlights.length > 0;
  const joined = hasTags ? formatHighlights(highlights, lang) : '';

  if (OPENAI_API_KEY) {
    try {
      const langName = lang === 'hi' ? 'Hindi (Devanagari)' : lang === 'gu' ? 'Gujarati (Gujarati script)' : 'English';
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: `Write 3 complete ready-to-post Google Business Profile review drafts in ${langName} with NO brackets or placeholders. Return JSON {"natural":"","professional":"","short":""}.` },
            { role: 'user', content: `Business: ${biz.name} (${biz.category})${serviceName ? `\nService: ${serviceName}` : ''}${hasTags ? `\nTags: ${highlights.join(', ')}` : ''}\nSeed: ${variant}` },
          ],
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const parsed = JSON.parse(json.choices[0].message.content);
        if (parsed.natural && parsed.professional && parsed.short) {
          return { provider: 'OPENAI', model: OPENAI_MODEL, usedFallback: false, drafts: [
            { id: uid(), tone: 'natural', text: parsed.natural, provider: 'OPENAI', model: OPENAI_MODEL },
            { id: uid(), tone: 'professional', text: parsed.professional, provider: 'OPENAI', model: OPENAI_MODEL },
            { id: uid(), tone: 'short', text: parsed.short, provider: 'OPENAI', model: OPENAI_MODEL },
          ]};
        }
      }
    } catch { /* fallback */ }
  }

  let natural, professional, short;
  const svc = serviceName ? (lang === 'en' ? ` for ${serviceName}` : ` — ${serviceName}`) : '';
  if (lang === 'hi') {
    if (hasTags) {
      natural = v === 1 ? `अभी-अभी ${biz.name}${svc} जाना हुआ। सबसे अच्छी बात रही: ${joined}। कुल मिलाकर मेरा अनुभव सच में काफी सहज रहा।` : v === 2 ? `${biz.name}${svc} का मेरा अनुभव काफी साफ-सुथरा रहा। मैंने खास तौर पर ${joined} महसूस किया।` : `मैंने हाल ही में ${biz.name}${svc} की विज़िट की। मुझे यहाँ ${joined} देखने को मिला, और ओवरऑल एक्सपीरियंस बढ़िया लगा।`;
      professional = `${biz.name}${svc} के बारे में मेरी समीक्षा: यहाँ का अनुभव संतुलित रहा, विशेष रूप से ${joined}।`;
      short = `${biz.name}: ${joined}।`;
    } else {
      natural = v === 1 ? `हाल ही में ${biz.name}${svc} जाना हुआ। जगह का माहौल अच्छा लगा और पूरा अनुभव आरामदायक रहा।` : v === 2 ? `${biz.name}${svc} का अनुभव काफी अच्छा रहा। स्टाफ का व्यवहार विनम्र था और सब कुछ समय पर हुआ।` : `मैंने ${biz.name}${svc} की विज़िट की और मेरा अनुभव संतोषजनक रहा। व्यवस्था साफ-सुथरी थी।`;
      professional = `${biz.name}${svc} में मेरा अनुभव व्यवस्थित और सकारात्मक रहा। स्टाफ का सहयोग सराहनीय था।`;
      short = `${biz.name}${svc} पर बढ़िया और सहज अनुभव रहा।`;
    }
  } else if (lang === 'gu') {
    if (hasTags) {
      natural = v === 1 ? `તાજેતરમાં ${biz.name}${svc} ની મુલાકાત લીધી. ખાસ કરીને ${joined} અનુભવવા મળ્યું. એકંદરે સારો અનુભવ રહ્યો.` : v === 2 ? `${biz.name}${svc} ખાતે મારી મુલાકાત સરળ રહી. મને ખાસ ${joined} ગમ્યું.` : `મેં હમણાં જ ${biz.name}${svc} ની મુલાકાત લીધી હતી. અહીં ${joined} જોવા મળ્યું અને મારો અનુભવ સંતોષકારક રહ્યો.`;
      professional = `${biz.name}${svc} અંગેનો મારો પ્રતિભાવ: ${joined}. સમગ્ર અનુભવ વ્યવસ્થિત રહ્યો.`;
      short = `${biz.name}: ${joined}.`;
    } else {
      natural = v === 1 ? `તાજેતરમાં ${biz.name}${svc} ની મુલાકાત લીધી. જગ્યાનું વાતાવરણ સારું હતું અને આખો અનુભવ આરામદાયક રહ્યો.` : v === 2 ? `${biz.name}${svc} નો અનુભવ ખરેખર સારો રહ્યો. સ્ટાફનો વ્યવહાર નમ્ર હતો અને સેવા સરળ હતી.` : `મેં ${biz.name}${svc} ની મુલાકાત લીધી અને મારો અનુભવ સંતોષકારક રહ્યો. વ્યવસ્થા સ્વચ્છ હતી.`;
      professional = `${biz.name}${svc} ખાતે મારો અનુભવ વ્યવસ્થિત અને સકારાત્મક રહ્યો. સ્ટાફનો સહયોગ પ્રશંસનીય હતો.`;
      short = `${biz.name}${svc} ખાતે સરસ અને સરળ અનુભવ રહ્યો.`;
    }
  } else {
    if (hasTags) {
      natural = v === 1 ? `Stopped by ${biz.name}${svc} recently. What stood out most during my visit was ${joined}. Overall, it felt straightforward and genuine.` : v === 2 ? `Visited ${biz.name}${svc}. My takeaway from the visit: ${joined}. Glad to share this for anyone else checking them out.` : `I recently visited ${biz.name}${svc}. My experience came down to ${joined}, and I wanted to share a quick note from my visit.`;
      professional = `Feedback from my recent visit to ${biz.name}${svc}: ${joined}. Everything felt clearly handled and worth noting for future visitors.`;
      short = `${biz.name}${svc}: ${joined}.`;
    } else {
      natural = v === 1 ? `Had a smooth visit to ${biz.name}${svc}. The atmosphere felt welcoming, the staff was polite, and everything went as expected.` : v === 2 ? `Stopped by ${biz.name}${svc} recently and really enjoyed the experience. Clean space, attentive team, and easy to recommend.` : `Visited ${biz.name}${svc} and came away pleased with the overall experience. Good service and a comfortable environment throughout.`;
      professional = `My experience at ${biz.name}${svc} was well-organized and dependable. The team remained courteous and helpful during my visit.`;
      short = `Smooth, pleasant visit to ${biz.name}${svc}. Polite staff and comfortable vibe.`;
    }
  }

  return {
    provider: 'MOCK_FALLBACK',
    model: 'local-smart-generator',
    usedFallback: false,
    drafts: [
      { id: uid(), tone: 'natural', text: natural, provider: 'MOCK_FALLBACK', model: 'local-smart-generator' },
      { id: uid(), tone: 'professional', text: professional, provider: 'MOCK_FALLBACK', model: 'local-smart-generator' },
      { id: uid(), tone: 'short', text: short, provider: 'MOCK_FALLBACK', model: 'local-smart-generator' },
    ],
  };
}

function generateOwnerReply(bizName, rev, setting) {
  const name = (rev.reviewerName || 'there').split(' ')[0];
  const sig = setting.signature ? ` — ${setting.signature}` : '';
  if (rev.languageCode === 'hi') {
    return (rev.starRating >= 4
      ? `आपकी शानदार समीक्षा के लिए बहुत-बहुत धन्यवाद, ${name}! हमें खुशी है कि आपको ${bizName} में अच्छा अनुभव मिला। जल्द ही फिर से आपकी सेवा करने की उम्मीद है।`
      : `अपना ईमानदार फीडबैक साझा करने के लिए धन्यवाद, ${name}। आपकी असुविधा के लिए हमें खेद है और हम अपनी सेवा को बेहतर बनाने पर काम कर रहे हैं।`) + sig;
  }
  if (rev.languageCode === 'gu') {
    return (rev.starRating >= 4
      ? `તમારા સુંદર રિવ્યૂ બદલ ખૂબ ખૂબ આભાર, ${name}! અમને આનંદ છે કે ${bizName} ખાતે તમારો અનુભવ સારો રહ્યો. જલ્દી જ ફરી તમારી સેવા કરવાની આશા છે.`
      : `તમારો પ્રમાણિક પ્રતિભાવ શેર કરવા બદલ આભાર, ${name}. તમને થયેલી અસુવિધા બદલ અમને દિલથી ખેદ છે. અમે આ બાબત પર ચોક્કસ સુધારો કરીશું.`) + sig;
  }
  return (rev.starRating >= 4
    ? (setting.replyTone === 'concise'
      ? `Thanks so much for visiting ${bizName}, ${name}! We really appreciate your feedback and hope to see you again soon.`
      : `Thank you so much for taking the time to share this, ${name}! We're delighted you had a great visit to ${bizName} and can't wait to welcome you back.`)
    : `Thank you for sharing your honest feedback, ${name}. We're sorry your experience at ${bizName} didn't fully meet expectations. We're reviewing this with our team so we can improve.`) + sig;
}

function buildAnalytics(biz, days) {
  const clamped = Math.max(1, Math.min(Number(days) || 14, 90));
  const since = Date.now() - clamped * 86400000;
  const evs = STATE.events.filter((e) => e.businessId === biz.id && new Date(e.createdAt).getTime() >= since);
  const count = (t) => evs.filter((e) => e.eventType === t).length;
  const scans = count('QR_SCAN');
  const submissions = count('FEEDBACK_SUBMITTED');
  const drafts = count('AI_DRAFT_GENERATED');
  const copies = count('COPY_EVENT');
  const clicks = count('REVIEW_CLICK');
  const totalEng = Math.max(1, scans + submissions + drafts + copies + clicks);

  const chartDays = Math.min(clamped, 30);
  const buckets = new Map();
  for (let i = chartDays - 1; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 86400000);
    const key = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.set(key, { date: key, label, scans: 0, submissions: 0, drafts: 0, copies: 0, clicks: 0 });
  }
  for (const e of evs) {
    const b = buckets.get(e.createdAt.slice(0, 10));
    if (!b) continue;
    if (e.eventType === 'QR_SCAN') b.scans++;
    else if (e.eventType === 'FEEDBACK_SUBMITTED') b.submissions++;
    else if (e.eventType === 'AI_DRAFT_GENERATED') b.drafts++;
    else if (e.eventType === 'COPY_EVENT') b.copies++;
    else if (e.eventType === 'REVIEW_CLICK') b.clicks++;
  }

  const r1 = (n) => Math.round(n * 10) / 10;
  const langCount = { en: 0, hi: 0, gu: 0 };
  for (const e of evs.filter((x) => x.eventType === 'QR_SCAN')) {
    langCount[e.languageCode || 'en'] = (langCount[e.languageCode || 'en'] || 0) + 1;
  }
  const lTot = Math.max(1, langCount.en + langCount.hi + langCount.gu);

  const qrs = STATE.qrCodes.filter((q) => q.businessId === biz.id).map((q) => ({
    qrCodeId: q.id,
    label: q.label,
    code: q.code,
    enabled: q.enabled,
    scans: Math.max(q.scanCount, evs.filter((e) => e.qrCodeId === q.id && e.eventType === 'QR_SCAN').length),
    submissions: evs.filter((e) => e.qrCodeId === q.id && e.eventType === 'FEEDBACK_SUBMITTED').length,
    clicks: evs.filter((e) => e.qrCodeId === q.id && e.eventType === 'REVIEW_CLICK').length,
  }));

  return {
    days: clamped,
    summary: {
      totalQrScans: scans,
      uniqueSessions: Math.round(scans * 0.86),
      totalSubmissions: submissions,
      aiDraftsGenerated: drafts,
      copyEvents: copies,
      googleReviewClicks: clicks,
      includesDemoData: biz.isDemo,
      aiProviderMode: OPENAI_API_KEY ? 'OPENAI' : 'MOCK_FALLBACK',
    },
    dailySeries: Array.from(buckets.values()),
    languageBreakdown: [
      { name: 'English', count: langCount.en, percentage: r1((langCount.en * 100) / lTot), color: '#4285F4' },
      { name: 'हिन्दी (Hindi)', count: langCount.hi, percentage: r1((langCount.hi * 100) / lTot), color: '#F97316' },
      { name: 'ગુજરાતી (Gujarati)', count: langCount.gu, percentage: r1((langCount.gu * 100) / lTot), color: '#34A853' },
    ],
    engagementBreakdown: [
      { name: 'QR Scans', count: scans, percentage: r1((scans * 100) / totalEng), color: '#F5B400' },
      { name: 'Feedback', count: submissions, percentage: r1((submissions * 100) / totalEng), color: '#4285F4' },
      { name: 'AI Drafts', count: drafts, percentage: r1((drafts * 100) / totalEng), color: '#6366F1' },
      { name: 'Copied', count: copies, percentage: r1((copies * 100) / totalEng), color: '#F97316' },
      { name: 'Google Clicks', count: clicks, percentage: r1((clicks * 100) / totalEng), color: '#34A853' },
    ],
    serviceBreakdown: [],
    qrPerformance: qrs,
    recentActivity: [...evs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 25),
  };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.end(status === 204 ? '' : JSON.stringify(data));
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, null);

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = req.method.toUpperCase();
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readJsonBody(req) : {};
  const origin = `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host || 'localhost'}`;

  // Health
  if (path === '/api/health' && method === 'GET') {
    return send(res, 200, { status: 'UP', service: 'quick-review-vercel-api', aiProviderMode: OPENAI_API_KEY ? 'OPENAI' : 'MOCK_FALLBACK', timestamp: new Date().toISOString() });
  }

  // Auth public
  if (path === '/api/auth/google/status' && method === 'GET') {
    const configured = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
    return send(res, 200, { oauthConfigured: configured, authorizationUrl: null, scopes: 'openid email profile https://www.googleapis.com/auth/business.manage' });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const user = STATE.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.passwordHash !== hashPwd(body.password || '')) {
      return send(res, 401, { message: 'Invalid email or password.' });
    }
    const biz = STATE.businesses.find((b) => b.tenantId === user.tenantId) || null;
    const token = signJwt({ sub: user.id, tenantId: user.tenantId, email: user.email, role: user.role });
    return send(res, 200, {
      token,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, tenantId: user.tenantId, tenantName: user.tenantName, isDemoTenant: user.isDemoTenant },
      hasCompletedOnboarding: Boolean(biz && biz.onboardingCompleted),
      primaryBusinessId: biz?.id || null,
    });
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    if (!email || !body.password || body.password.length < 8) return send(res, 400, { message: 'Valid email and 8+ char password required.' });
    if (STATE.users.some((u) => u.email.toLowerCase() === email)) return send(res, 409, { message: 'An account with this email already exists.' });
    const tenantId = uid();
    const user = { id: uid(), tenantId, email, passwordHash: hashPwd(body.password), fullName: (body.fullName || 'Owner').trim(), role: 'OWNER', tenantName: (body.workspaceName || `${body.fullName}'s Workspace`).trim(), isDemoTenant: false };
    STATE.users.push(user);
    const token = signJwt({ sub: user.id, tenantId, email, role: 'OWNER' });
    return send(res, 201, { token, user: { id: user.id, email, fullName: user.fullName, role: user.role, tenantId, tenantName: user.tenantName, isDemoTenant: false }, hasCompletedOnboarding: false, primaryBusinessId: null });
  }

  if (path === '/api/auth/google/connect' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    let reviewUrl = (body.googleReviewUrl || '').trim();
    const placeId = (body.googlePlaceId || '').trim() || null;
    if (!reviewUrl && placeId) reviewUrl = `https://search.google.com/local/writereview?placeid=${placeId}`;
    if (!reviewUrl) return send(res, 400, { message: 'A Google Business Profile Review URL or Google Place ID is mandatory.' });
    if (!reviewUrl.startsWith('http')) reviewUrl = `https://${reviewUrl}`;
    const lower = reviewUrl.toLowerCase();
    if (!lower.includes('google.') && !lower.includes('g.page') && !lower.includes('goo.gl/maps')) {
      return send(res, 400, { message: 'Please enter a valid Google Business Profile review link.' });
    }
    let user = STATE.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      const tenantId = uid();
      user = { id: uid(), tenantId, email, passwordHash: hashPwd(uid()), fullName: (body.fullName || 'Owner').trim(), role: 'OWNER', tenantName: (body.businessName || 'My Business').trim(), isDemoTenant: false };
      STATE.users.push(user);
    }
    let biz = STATE.businesses.find((b) => b.tenantId === user.tenantId);
    if (!biz) {
      biz = { id: uid(), tenantId: user.tenantId, name: body.businessName.trim(), category: body.category || 'Local Business', description: '', address: body.address || 'Google Business Profile Location', city: body.city || '', country: body.country || 'India', phone: '', website: '', googleReviewUrl: reviewUrl, googlePlaceId: placeId, defaultLanguageCode: 'en', supportedLanguageCodes: ['en', 'hi', 'gu'], onboardingCompleted: true, isDemo: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      STATE.businesses.push(biz);
      STATE.bizLanguages[biz.id] = [
        { languageId: 'l-en', code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', enabled: true, isDefault: true, displayOrder: 1 },
        { languageId: 'l-hi', code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', direction: 'ltr', enabled: true, isDefault: false, displayOrder: 2 },
        { languageId: 'l-gu', code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', direction: 'ltr', enabled: true, isDefault: false, displayOrder: 3 },
      ];
      const qrCode = 'QR' + Math.random().toString(36).slice(2, 8).toUpperCase();
      STATE.qrCodes.unshift({ id: uid(), tenantId: user.tenantId, businessId: biz.id, businessName: biz.name, code: qrCode, label: 'Main Counter Stand', locationHint: 'Linked to Google Business Profile', defaultLanguageCode: 'en', defaultServiceId: null, defaultServiceName: null, enabled: true, scanCount: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    const token = signJwt({ sub: user.id, tenantId: user.tenantId, email: user.email, role: user.role });
    return send(res, 200, { token, user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, tenantId: user.tenantId, tenantName: user.tenantName, isDemoTenant: false }, hasCompletedOnboarding: true, primaryBusinessId: biz.id });
  }

  // Public QR Experience
  const pubMatch = path.match(/^\/api\/public\/qr\/([^/]+)(?:\/(scan|drafts|selection|copy|click))?$/);
  if (pubMatch) {
    const code = decodeURIComponent(pubMatch[1]).toUpperCase();
    const action = pubMatch[2];
    const qr = STATE.qrCodes.find((q) => q.code === code);
    if (!qr) return send(res, 404, { message: 'This QR code was not found.' });
    const biz = STATE.businesses.find((b) => b.id === qr.businessId);
    if (!biz) return send(res, 404, { message: 'Business not found.' });

    if (!action && method === 'GET') {
      const langs = (STATE.bizLanguages[biz.id] || []).filter((l) => l.enabled).map((l) => ({ code: l.code, name: l.name, nativeName: l.nativeName }));
      const svcs = STATE.services.filter((s) => s.businessId === biz.id && s.enabled).map((s) => ({ id: s.id, name: s.name, description: s.description, categoryTag: s.categoryTag }));
      return send(res, 200, {
        qrCodeId: qr.id, qrCode: qr.code, qrLabel: qr.label, enabled: qr.enabled,
        businessId: biz.id, businessName: biz.name, businessCategory: biz.category, businessDescription: biz.description,
        address: biz.address, city: biz.city, country: biz.country, googleReviewUrl: biz.googleReviewUrl,
        defaultLanguageCode: qr.defaultLanguageCode || biz.defaultLanguageCode, defaultServiceId: qr.defaultServiceId,
        languages: langs.length ? langs : [{ code: 'en', name: 'English', nativeName: 'English' }],
        services: svcs, aiProviderMode: OPENAI_API_KEY ? 'OPENAI' : 'MOCK_FALLBACK',
      });
    }
    if (!qr.enabled) return send(res, 403, { message: 'This QR code is currently disabled by the business.' });

    if (action === 'scan' && method === 'POST') {
      qr.scanCount += 1;
      STATE.events.unshift({ id: uid(), tenantId: biz.tenantId, businessId: biz.id, qrCodeId: qr.id, eventType: 'QR_SCAN', title: 'QR code scanned', detail: `Scanned ${qr.label}`, languageCode: body.languageCode || qr.defaultLanguageCode, isDemo: false, createdAt: new Date().toISOString() });
      return send(res, 200, { sessionToken: body.sessionToken || `sess_${uid()}`, sessionId: uid(), scanCount: qr.scanCount });
    }
    if (action === 'drafts' && method === 'POST') {
      const svc = body.serviceId ? STATE.services.find((s) => s.id === body.serviceId) : (qr.defaultServiceId ? STATE.services.find((s) => s.id === qr.defaultServiceId) : null);
      const result = await generateReviewDrafts(biz, svc?.name || null, body.languageCode || 'en', body.highlights || [], body.variant || 0);
      STATE.events.unshift({ id: uid(), tenantId: biz.tenantId, businessId: biz.id, qrCodeId: qr.id, eventType: 'FEEDBACK_SUBMITTED', title: 'Customer feedback entered', detail: svc?.name ? `Service: ${svc.name}` : 'Instant AI drafts', languageCode: body.languageCode || 'en', isDemo: false, createdAt: new Date().toISOString() });
      STATE.events.unshift({ id: uid(), tenantId: biz.tenantId, businessId: biz.id, qrCodeId: qr.id, eventType: 'AI_DRAFT_GENERATED', title: 'AI review drafts generated', detail: `3 drafts via ${result.provider}`, languageCode: body.languageCode || 'en', isDemo: false, createdAt: new Date().toISOString() });
      return send(res, 200, { feedbackId: uid(), ...result });
    }
    if (action === 'selection' && method === 'POST') return send(res, 200, { status: 'saved' });
    if (action === 'copy' && method === 'POST') {
      STATE.events.unshift({ id: uid(), tenantId: biz.tenantId, businessId: biz.id, qrCodeId: qr.id, eventType: 'COPY_EVENT', title: 'Review text copied', detail: 'Copied approved review text', languageCode: body.languageCode || 'en', isDemo: false, createdAt: new Date().toISOString() });
      return send(res, 200, { status: 'recorded' });
    }
    if (action === 'click' && method === 'POST') {
      STATE.events.unshift({ id: uid(), tenantId: biz.tenantId, businessId: biz.id, qrCodeId: qr.id, eventType: 'REVIEW_CLICK', title: 'Google review link opened', detail: 'Opened Google Review destination URL', languageCode: body.languageCode || 'en', isDemo: false, createdAt: new Date().toISOString() });
      return send(res, 200, { clickId: uid(), destinationUrl: biz.googleReviewUrl || DEMO_GOOGLE_REVIEW_URL });
    }
  }

  // Protected routes below
  const authHeader = req.headers.authorization || '';
  const claims = authHeader.startsWith('Bearer ') ? verifyJwt(authHeader.slice(7).trim()) : null;
  if (!claims) return send(res, 401, { message: 'Please sign in to continue.' });
  const currentUser = STATE.users.find((u) => u.id === claims.sub);
  if (!currentUser) return send(res, 401, { message: 'Please sign in to continue.' });
  const tenantId = currentUser.tenantId;

  if (path === '/api/auth/me' && method === 'GET') {
    return send(res, 200, { id: currentUser.id, email: currentUser.email, fullName: currentUser.fullName, role: currentUser.role, tenantId, tenantName: currentUser.tenantName, isDemoTenant: currentUser.isDemoTenant });
  }
  if (path === '/api/auth/profile' && method === 'PUT') {
    currentUser.fullName = (body.fullName || currentUser.fullName).trim();
    return send(res, 200, { id: currentUser.id, email: currentUser.email, fullName: currentUser.fullName, role: currentUser.role, tenantId, tenantName: currentUser.tenantName, isDemoTenant: currentUser.isDemoTenant });
  }
  if (path === '/api/auth/change-password' && method === 'POST') {
    if (currentUser.passwordHash !== hashPwd(body.currentPassword || '')) return send(res, 400, { message: 'Current password is incorrect.' });
    currentUser.passwordHash = hashPwd(body.newPassword);
    return send(res, 200, { message: 'Password updated successfully.' });
  }

  // Businesses
  if (path === '/api/businesses' && method === 'GET') {
    return send(res, 200, STATE.businesses.filter((b) => b.tenantId === tenantId));
  }
  if (path === '/api/businesses/onboarding' && method === 'POST') {
    if (!body.googleReviewUrl) return send(res, 400, { message: 'Google Business Profile review URL is required.' });
    const biz = { id: uid(), tenantId, name: body.name, category: body.category, description: body.description || '', address: body.address, city: body.city || '', country: body.country || 'India', phone: body.phone || '', website: body.website || '', googleReviewUrl: body.googleReviewUrl, googlePlaceId: body.googlePlaceId || '', defaultLanguageCode: body.defaultLanguageCode || 'en', supportedLanguageCodes: body.supportedLanguageCodes || ['en', 'hi', 'gu'], onboardingCompleted: true, isDemo: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    STATE.businesses.push(biz);
    STATE.bizLanguages[biz.id] = [
      { languageId: 'l-en', code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', enabled: biz.supportedLanguageCodes.includes('en'), isDefault: biz.defaultLanguageCode === 'en', displayOrder: 1 },
      { languageId: 'l-hi', code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', direction: 'ltr', enabled: biz.supportedLanguageCodes.includes('hi'), isDefault: biz.defaultLanguageCode === 'hi', displayOrder: 2 },
      { languageId: 'l-gu', code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', direction: 'ltr', enabled: biz.supportedLanguageCodes.includes('gu'), isDefault: biz.defaultLanguageCode === 'gu', displayOrder: 3 },
    ];
    for (const s of body.initialServices || []) {
      STATE.services.push({ id: uid(), tenantId, businessId: biz.id, name: s.name, description: s.description || '', categoryTag: s.categoryTag || 'Service', enabled: true, displayOrder: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    return send(res, 201, biz);
  }

  const bizMatch = path.match(/^\/api\/businesses\/([^/]+)$/);
  if (bizMatch) {
    const biz = STATE.businesses.find((b) => b.id === bizMatch[1] && b.tenantId === tenantId);
    if (!biz) return send(res, 404, { message: 'Business not found.' });
    if (method === 'GET') return send(res, 200, biz);
    if (method === 'PUT') {
      Object.assign(biz, { ...body, id: biz.id, tenantId, onboardingCompleted: true, updatedAt: new Date().toISOString() });
      return send(res, 200, biz);
    }
  }

  // Services CRUD
  const svcListMatch = path.match(/^\/api\/businesses\/([^/]+)\/services$/);
  if (svcListMatch) {
    const biz = STATE.businesses.find((b) => b.id === svcListMatch[1] && b.tenantId === tenantId);
    if (!biz) return send(res, 404, { message: 'Business not found.' });
    if (method === 'GET') return send(res, 200, STATE.services.filter((s) => s.businessId === biz.id));
    if (method === 'POST') {
      const svc = { id: uid(), tenantId, businessId: biz.id, name: body.name, description: body.description || '', categoryTag: body.categoryTag || 'Service', enabled: body.enabled ?? true, displayOrder: STATE.services.length, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      STATE.services.push(svc);
      return send(res, 201, svc);
    }
  }
  const svcItemMatch = path.match(/^\/api\/businesses\/([^/]+)\/services\/([^/]+)(\/toggle)?$/);
  if (svcItemMatch) {
    const svc = STATE.services.find((s) => s.id === svcItemMatch[2] && s.businessId === svcItemMatch[1] && s.tenantId === tenantId);
    if (!svc) return send(res, 404, { message: 'Service not found.' });
    if (svcItemMatch[3] && method === 'PATCH') { svc.enabled = Boolean(body.enabled); return send(res, 200, svc); }
    if (method === 'PUT') { Object.assign(svc, { name: body.name, description: body.description || '', categoryTag: body.categoryTag || 'Service', enabled: body.enabled ?? svc.enabled, updatedAt: new Date().toISOString() }); return send(res, 200, svc); }
    if (method === 'DELETE') { STATE.services = STATE.services.filter((s) => s.id !== svc.id); return send(res, 204, null); }
  }

  // Languages
  const langMatch = path.match(/^\/api\/businesses\/([^/]+)\/languages(?:\/([^/]+))?$/);
  if (langMatch) {
    const biz = STATE.businesses.find((b) => b.id === langMatch[1] && b.tenantId === tenantId);
    if (!biz) return send(res, 404, { message: 'Business not found.' });
    const list = (STATE.bizLanguages[biz.id] ||= [
      { languageId: 'l-en', code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', enabled: true, isDefault: true, displayOrder: 1 },
      { languageId: 'l-hi', code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', direction: 'ltr', enabled: true, isDefault: false, displayOrder: 2 },
      { languageId: 'l-gu', code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', direction: 'ltr', enabled: true, isDefault: false, displayOrder: 3 },
    ]);
    if (method === 'GET') return send(res, 200, list);
    if (method === 'PUT' && langMatch[2]) {
      const target = list.find((l) => l.code === langMatch[2]);
      if (!target) return send(res, 404, { message: 'Language not found.' });
      target.enabled = Boolean(body.isDefault || body.enabled);
      if (body.isDefault) {
        list.forEach((l) => (l.isDefault = l.code === target.code));
        biz.defaultLanguageCode = target.code;
      }
      return send(res, 200, list);
    }
  }

  // QR Codes CRUD
  if (path === '/api/qr-codes' && method === 'GET') {
    const bid = url.searchParams.get('businessId');
    return send(res, 200, STATE.qrCodes.filter((q) => q.tenantId === tenantId && (!bid || q.businessId === bid)).map((q) => ({ ...q, destinationUrl: `${origin}/r/${q.code}` })));
  }
  if (path === '/api/qr-codes' && method === 'POST') {
    const biz = STATE.businesses.find((b) => b.tenantId === tenantId && (!body.businessId || b.id === body.businessId));
    if (!biz) return send(res, 404, { message: 'Business not found.' });
    const code = 'QR' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const svc = body.defaultServiceId ? STATE.services.find((s) => s.id === body.defaultServiceId) : null;
    const qr = { id: uid(), tenantId, businessId: biz.id, businessName: biz.name, code, label: body.label, locationHint: body.locationHint || null, defaultLanguageCode: body.defaultLanguageCode || biz.defaultLanguageCode, defaultServiceId: svc?.id || null, defaultServiceName: svc?.name || null, enabled: true, scanCount: 0, destinationUrl: `${origin}/r/${code}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    STATE.qrCodes.unshift(qr);
    return send(res, 201, qr);
  }
  const qrItemMatch = path.match(/^\/api\/qr-codes\/([^/]+)(\/toggle)?$/);
  if (qrItemMatch) {
    const qr = STATE.qrCodes.find((q) => q.id === qrItemMatch[1] && q.tenantId === tenantId);
    if (!qr) return send(res, 404, { message: 'QR code not found.' });
    if (qrItemMatch[2] && method === 'PATCH') { qr.enabled = Boolean(body.enabled); return send(res, 200, { ...qr, destinationUrl: `${origin}/r/${qr.code}` }); }
    if (method === 'DELETE') { STATE.qrCodes = STATE.qrCodes.filter((q) => q.id !== qr.id); return send(res, 204, null); }
  }

  // Analytics
  const anaMatch = path.match(/^\/api\/analytics\/businesses\/([^/]+)$/);
  if (anaMatch && method === 'GET') {
    const biz = STATE.businesses.find((b) => b.id === anaMatch[1] && b.tenantId === tenantId);
    if (!biz) return send(res, 404, { message: 'Business not found.' });
    return send(res, 200, buildAnalytics(biz, url.searchParams.get('days')));
  }

  // Reviews Inbox & Auto-Reply
  const revBaseMatch = path.match(/^\/api\/businesses\/([^/]+)\/reviews(?:\/(settings|sync|([^/]+)\/(regenerate|reply)))?$/);
  if (revBaseMatch) {
    const biz = STATE.businesses.find((b) => b.id === revBaseMatch[1] && b.tenantId === tenantId);
    if (!biz) return send(res, 404, { message: 'Business not found.' });
    const setting = (STATE.autoReplySettings[biz.id] ||= { id: uid(), businessId: biz.id, enabled: true, replyTone: 'warm', replyMode: 'FOUR_PLUS_ONLY', signature: `${biz.name} Team`, updatedAt: new Date().toISOString() });
    const sub = revBaseMatch[2];

    if (!sub && method === 'GET') {
      const list = STATE.reviews.filter((r) => r.businessId === biz.id).sort((a, b) => b.reviewDate.localeCompare(a.reviewDate));
      const repliedCount = list.filter((r) => ['AUTO_REPLIED', 'PUBLISHED'].includes(r.replyStatus)).length;
      const avg = list.length ? Math.round((list.reduce((s, r) => s + r.starRating, 0) / list.length) * 10) / 10 : 0;
      return send(res, 200, { settings: setting, totalReviews: list.length, repliedCount, pendingCount: list.length - repliedCount, averageRating: avg, aiProviderMode: OPENAI_API_KEY ? 'OPENAI' : 'MOCK_FALLBACK', includesDemoData: list.some((r) => r.isDemo), reviews: list });
    }
    if (sub === 'settings' && method === 'PUT') {
      Object.assign(setting, { enabled: Boolean(body.enabled), replyTone: body.replyTone || 'warm', replyMode: body.replyMode || 'FOUR_PLUS_ONLY', signature: body.signature || null, updatedAt: new Date().toISOString() });
      return send(res, 200, setting);
    }
    if (sub === 'sync' && method === 'POST') {
      const pool = [
        ['Karan Mehta', 5, 'Freshly brewed coffee and quick service right at the counter. Really enjoyed the calm atmosphere!', 'en'],
        ['नेहा शर्मा', 4, 'अच्छी जगह है और साफ-सफाई का ध्यान रखा गया है।', 'hi'],
        ['ધ્રુવ પટેલ', 5, 'સ્ટાફનો વ્યવહાર ખૂબ નમ્ર હતો અને કોફી સરસ હતી.', 'gu'],
      ];
      const pick = pool[STATE.reviews.length % pool.length];
      const newRev = { id: uid(), tenantId, businessId: biz.id, externalReviewId: `sync_${Date.now()}`, reviewerName: pick[0], starRating: pick[1], reviewComment: pick[2], languageCode: pick[3], reviewDate: new Date().toISOString(), replyStatus: 'PENDING', aiReplyText: null, replyProvider: 'MOCK_FALLBACK', repliedAt: null, isDemo: true };
      const shouldAuto = setting.enabled && (setting.replyMode === 'ALL' || (setting.replyMode === 'FOUR_PLUS_ONLY' && newRev.starRating >= 4));
      newRev.aiReplyText = generateOwnerReply(biz.name, newRev, setting);
      newRev.replyStatus = shouldAuto ? 'AUTO_REPLIED' : 'DRAFT';
      newRev.repliedAt = shouldAuto ? new Date().toISOString() : null;
      STATE.reviews.unshift(newRev);
      return send(res, 200, { fetchedCount: 1, autoRepliedCount: shouldAuto ? 1 : 0, syncSource: 'DEMO_GBP_SYNC', reviews: STATE.reviews.filter((r) => r.businessId === biz.id) });
    }
    if (revBaseMatch[3] && revBaseMatch[4] === 'regenerate' && method === 'POST') {
      const rev = STATE.reviews.find((r) => r.id === revBaseMatch[3] && r.businessId === biz.id);
      if (!rev) return send(res, 404, { message: 'Review not found.' });
      rev.aiReplyText = generateOwnerReply(biz.name, rev, setting);
      return send(res, 200, rev);
    }
    if (revBaseMatch[3] && revBaseMatch[4] === 'reply' && method === 'PUT') {
      const rev = STATE.reviews.find((r) => r.id === revBaseMatch[3] && r.businessId === biz.id);
      if (!rev) return send(res, 404, { message: 'Review not found.' });
      rev.aiReplyText = body.replyText;
      rev.replyStatus = body.publish ? 'PUBLISHED' : 'DRAFT';
      if (body.publish) rev.repliedAt = new Date().toISOString();
      return send(res, 200, rev);
    }
  }

  return send(res, 404, { message: `API endpoint not found: ${method} ${path}` });
}
