export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    const url = new URL(request.url);

    try {
      if (url.pathname === '/create-checkout') {
        return await handleCreateCheckout(request, env, corsHeaders);
      }
      if (url.pathname === '/verify') {
        return await handleVerify(request, env, ctx, corsHeaders);
      }
      if (url.pathname.startsWith('/email-status/')) {
        return await handleEmailStatus(url, env, corsHeaders);
      }
      if (url.pathname.startsWith('/report/')) {
        return await handleGetReport(url, env, corsHeaders);
      }
      if (url.pathname === '/resend') {
        return await handleResend(request, env, corsHeaders);
      }
      if (url.pathname === '/contact') {
        return await handleContact(request, env, corsHeaders);
      }
      if (url.pathname.startsWith('/checkout-data/')) {
        return await handleGetCheckoutData(url, env, corsHeaders);
      }
      if (url.pathname === '/surveys') {
        return await handleSurveys(url, env, corsHeaders);
      }
      return new Response('Not Found', { status: 404 });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: corsHeaders });
    }
  },
};

async function handleCreateCheckout(request, env, headers) {
  const { origin, diagnostic } = await request.json();

  // Save diagnostic to KV so we can retrieve it after payment (localStorage may be gone)
  const checkoutId = generateId();
  if (diagnostic && env.REPORTS) {
    await env.REPORTS.put('checkout_' + checkoutId, JSON.stringify(diagnostic), { expirationTtl: 60 * 60 }); // 1h TTL
  }

  const params = new URLSearchParams({
    'payment_method_types[]': 'card',
    'line_items[0][price_data][currency]': 'jpy',
    'line_items[0][price_data][product_data][name]': 'すみタイプ詳細レポート',
    'line_items[0][price_data][product_data][description]': 'あなたの住む場所DNAの詳細AI分析レポート',
    'line_items[0][price_data][unit_amount]': '300',
    'line_items[0][quantity]': '1',
    mode: 'payment',
    locale: 'ja',
    allow_promotion_codes: 'true',
    success_url: `${origin}?session_id={CHECKOUT_SESSION_ID}&cid=${checkoutId}`,
    cancel_url: origin,
  });

  const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const session = await resp.json();
  if (!resp.ok) {
    const msg = session.error?.message || JSON.stringify(session);
    return new Response(JSON.stringify({ error: 'stripe: ' + msg }), { status: 400, headers });
  }

  return new Response(JSON.stringify({ url: session.url }), { headers });
}

async function handleVerify(request, env, ctx, headers) {
  const body = await request.json();
  const reportTtl = 90 * 24 * 60 * 60;
  let authorized = false;

  if (body.promo_code) {
    const valid = (env.PROMO_CODES || 'PREVIEW,TESTUSER,STAFF2024')
      .split(',').map(s => s.trim().toUpperCase());
    if (!valid.includes(body.promo_code.toUpperCase().trim())) {
      return new Response(JSON.stringify({ error: 'invalid_promo' }), { status: 400, headers });
    }
    authorized = true;
  } else if (body.session_id) {
    // Idempotent replay: a consumed session returns its existing report, never re-generates
    const usedKey = 'used_session_' + body.session_id;
    const priorReportId = await env.REPORTS.get(usedKey);
    if (priorReportId) {
      const stored = await env.REPORTS.get(priorReportId);
      if (stored) {
        const parsed = JSON.parse(stored);
        return new Response(JSON.stringify(parsed.report
          ? { report: parsed.report, report_id: priorReportId }
          : { queued: true, report_id: priorReportId }), { headers });
      }
    }
    const resp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${body.session_id}`, {
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    });
    const session = await resp.json();
    if (!resp.ok || session.payment_status !== 'paid') {
      return new Response(JSON.stringify({ error: 'payment_not_confirmed' }), { status: 400, headers });
    }
    authorized = true;
  }

  if (!authorized || !body.diagnostic) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers });
  }

  // Rate-limit only the free promo path (abuse via client-embedded code); paid sessions are
  // protected by single-use consumption above and must never be blocked for a legitimate purchase.
  if (body.promo_code) {
    const rl = await checkRateLimit(request, env);
    if (!rl.ok) {
      return new Response(JSON.stringify({ error: 'rate_limited', message: 'Daily report limit reached. Please try again tomorrow.' }), { status: 429, headers });
    }
  }

  const consumeSessionId = body.promo_code ? null : body.session_id;

  // If email provided: pre-allocate report_id, respond immediately, generate+email in background
  if (body.email) {
    const reportId = generateId();
    await env.REPORTS.put(reportId, JSON.stringify({
      email_status: 'pending',
      email: body.email,
      diagnostic: body.diagnostic,
      survey: body.survey || null,
      createdAt: new Date().toISOString(),
    }), { expirationTtl: reportTtl });
    if (consumeSessionId) {
      await env.REPORTS.put('used_session_' + consumeSessionId, reportId, { expirationTtl: reportTtl });
    }
    if (body.survey) {
      ctx.waitUntil(env.REPORTS.put('survey_' + reportId, JSON.stringify({ ...body.survey, mbti: body.diagnostic?.mbti, age: body.diagnostic?.age, ts: Date.now() }), { expirationTtl: 365 * 24 * 60 * 60 }));
    }
    ctx.waitUntil(generateAndEmail(body, reportId, env));
    return new Response(JSON.stringify({ queued: true, report_id: reportId }), { headers });
  }

  // No email: generate synchronously and return report
  const report = await generateReport(body.diagnostic, env.CLAUDE_API_KEY);
  const reportId = generateId();
  const reportData = { report, diagnostic: body.diagnostic, survey: body.survey || null, createdAt: new Date().toISOString() };
  await env.REPORTS.put(reportId, JSON.stringify(reportData), { expirationTtl: reportTtl });
  if (consumeSessionId) {
    await env.REPORTS.put('used_session_' + consumeSessionId, reportId, { expirationTtl: reportTtl });
  }
  if (body.survey) {
    ctx.waitUntil(env.REPORTS.put('survey_' + reportId, JSON.stringify({ ...body.survey, mbti: body.diagnostic?.mbti, age: body.diagnostic?.age, ts: Date.now() }), { expirationTtl: 365 * 24 * 60 * 60 }));
  }
  return new Response(JSON.stringify({ report, report_id: reportId }), { headers });
}

async function checkRateLimit(request, env) {
  if (!env.REPORTS) return { ok: true };
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const limit = parseInt(env.RATE_LIMIT, 10) || 10;
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const key = 'rl_' + ip + '_' + day;
  const current = parseInt(await env.REPORTS.get(key), 10) || 0;
  if (current >= limit) return { ok: false };
  await env.REPORTS.put(key, String(current + 1), { expirationTtl: 24 * 60 * 60 });
  return { ok: true };
}

async function generateAndEmail(body, reportId, env) {
  const ttl = 90 * 24 * 60 * 60;
  try {
    const report = await generateReport(body.diagnostic, env.CLAUDE_API_KEY);
    const reportData = {
      report,
      diagnostic: body.diagnostic,
      survey: body.survey || null,
      optin: !!body.optin,
      email: body.email,
      email_status: 'sending',
      createdAt: new Date().toISOString(),
    };
    await env.REPORTS.put(reportId, JSON.stringify(reportData), { expirationTtl: ttl });
    try {
      await sendReportEmail(body.email, reportId, report, env.RESEND_API_KEY);
      reportData.email_status = 'sent';
      reportData.email_sent_at = new Date().toISOString();
    } catch (mailErr) {
      reportData.email_status = 'failed';
      reportData.email_error = String(mailErr && mailErr.message || mailErr).slice(0, 300);
      console.error('sendReportEmail failed:', mailErr);
    }
    await env.REPORTS.put(reportId, JSON.stringify(reportData), { expirationTtl: ttl });
  } catch (e) {
    console.error('generateAndEmail failed:', e);
    try {
      const existing = await env.REPORTS.get(reportId);
      const parsed = existing ? JSON.parse(existing) : {};
      parsed.email_status = 'failed';
      parsed.email_error = String(e && e.message || e).slice(0, 300);
      await env.REPORTS.put(reportId, JSON.stringify(parsed), { expirationTtl: ttl });
    } catch {}
  }
}

async function handleSurveys(url, env, headers) {
  const adminKey = url.searchParams.get('key');
  if (!env.ADMIN_KEY || adminKey !== env.ADMIN_KEY) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers });
  }
  const list = await env.REPORTS.list({ prefix: 'survey_', limit: 1000 });
  const surveys = [];
  const counts = { source: {}, willingness: {} };
  for (const k of list.keys) {
    const v = await env.REPORTS.get(k.name);
    if (!v) continue;
    const parsed = JSON.parse(v);
    surveys.push(parsed);
    if (parsed.source) counts.source[parsed.source] = (counts.source[parsed.source] || 0) + 1;
    if (parsed.willingness) counts.willingness[parsed.willingness] = (counts.willingness[parsed.willingness] || 0) + 1;
  }
  return new Response(JSON.stringify({ total: surveys.length, counts, surveys }, null, 2), { headers });
}

async function handleEmailStatus(url, env, headers) {
  const reportId = url.pathname.replace('/email-status/', '');
  const data = await env.REPORTS.get(reportId);
  if (!data) {
    return new Response(JSON.stringify({ status: 'not_found' }), { status: 404, headers });
  }
  const parsed = JSON.parse(data);
  return new Response(JSON.stringify({
    status: parsed.email_status || 'unknown',
    error: parsed.email_error || null,
    has_report: !!parsed.report,
    report: parsed.email_status === 'failed' ? parsed.report : null,
  }), { headers });
}

async function handleContact(request, env, headers) {
  const { name, email, category, message } = await request.json();
  if (!email || !message) {
    return new Response(JSON.stringify({ error: 'email and message are required' }), { status: 400, headers });
  }

  if (!env.RESEND_API_KEY) {
    return new Response(JSON.stringify({ error: 'contact_unavailable' }), { status: 503, headers });
  }

  // Forward to site owner via Resend
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'すみタイプ診断 <noreply@sumitype.com>',
      to: ['hello@sumitype.com'],
      reply_to: email,
      subject: `[お問い合わせ] ${escapeHtml(category || '一般')}`,
      html: `<p><strong>名前:</strong> ${escapeHtml(name || '未記入')}</p>
<p><strong>メール:</strong> ${escapeHtml(email)}</p>
<p><strong>種別:</strong> ${escapeHtml(category || '未選択')}</p>
<hr>
<p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
    }),
  });
  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Resend failed: ${err}`);
  }

  return new Response(JSON.stringify({ ok: true }), { headers });
}

async function handleResend(request, env, headers) {
  const { report_id, email } = await request.json();
  if (!report_id || !email) {
    return new Response(JSON.stringify({ error: 'report_id and email are required' }), { status: 400, headers });
  }

  const data = await env.REPORTS.get(report_id);
  if (!data) {
    return new Response(JSON.stringify({ error: 'report_not_found' }), { status: 404, headers });
  }

  const parsed = JSON.parse(data);
  if (!parsed.report) {
    return new Response(JSON.stringify({ error: 'no_report' }), { status: 404, headers });
  }

  await sendReportEmail(email, report_id, parsed.report, env.RESEND_API_KEY);
  return new Response(JSON.stringify({ ok: true }), { headers });
}

async function handleGetCheckoutData(url, env, headers) {
  const checkoutId = url.pathname.replace('/checkout-data/', '');
  const data = await env.REPORTS.get('checkout_' + checkoutId);
  if (!data) {
    return new Response(JSON.stringify({ error: 'not_found' }), { status: 404, headers });
  }
  return new Response(JSON.stringify({ diagnostic: JSON.parse(data) }), { headers });
}

async function handleGetReport(url, env, headers) {
  const reportId = url.pathname.replace('/report/', '');
  const data = await env.REPORTS.get(reportId);
  if (!data) {
    return new Response(JSON.stringify({ error: 'report_not_found' }), { status: 404, headers });
  }
  const parsed = JSON.parse(data);
  delete parsed.email;
  delete parsed.email_status;
  delete parsed.email_error;
  delete parsed.email_sent_at;
  return new Response(JSON.stringify(parsed), { headers });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 12; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

async function sendReportEmail(to, reportId, report, apiKey) {
  const reportUrl = `https://sumitype.com/#report=${reportId}`;
  const dnaLabel = report.dna_label || 'あなたのタイプ';

  const html = `
<!DOCTYPE html>
<html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f4f0;font-family:'Helvetica Neue',Arial,'Hiragino Sans',sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:48px 20px;">
    <div style="background:#fff;border-radius:20px;padding:40px 32px;box-shadow:0 4px 20px rgba(0,0,0,0.06);">
      <div style="text-align:center;margin-bottom:32px;">
        <div style="font-size:36px;margin-bottom:12px;">🗾</div>
        <div style="font-size:18px;font-weight:700;color:#1a1a2e;letter-spacing:0.5px;">すみタイプ診断 16Personalities版</div>
      </div>
      <div style="text-align:center;margin-bottom:36px;">
        <div style="font-size:13px;color:#8888aa;margin-bottom:12px;">あなたの詳細レポートができました</div>
        <div style="font-size:24px;font-weight:700;color:#1a1a2e;line-height:1.4;">${dnaLabel}</div>
      </div>
      <div style="text-align:center;margin-bottom:36px;">
        <a href="${reportUrl}" style="display:inline-block;padding:16px 48px;background:linear-gradient(135deg,#7c6bff,#43b9ff);color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:50px;box-shadow:0 4px 14px rgba(124,107,255,0.3);">レポートを見る</a>
      </div>
      <div style="text-align:center;font-size:12px;color:#8888aa;line-height:2;">
        このリンクは90日間有効です。<br>
        ブックマークしておくといつでも見返せます。
      </div>
    </div>
    <div style="text-align:center;margin-top:32px;font-size:11px;color:#bbb;">
      &copy; 2026 すみタイプ診断
    </div>
  </div>
</body></html>`;

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'すみタイプ診断 <noreply@sumitype.com>',
      to: [to],
      subject: `あなたの詳細レポート「${dnaLabel}」ができました`,
      html,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Resend API failed (${resp.status}): ${err}`);
  }
}

async function generateReport(d, apiKey) {
  const currentYear = new Date().getFullYear();
  const futureYear = currentYear + 10;
  const lang = d.lang || 'ja';

  let prompt;
  if (lang === 'en') {
    const futureAge = d.age ? (d.age + 10) + ' years old' : 'unknown age';
    prompt = `You are a counselor and writer specializing in "where to live × life design."
Warm but not coddling. Your strength is sharp insight that cuts to the core, told in a way that makes readers want to share it with someone they care about.
Whether the person is single, in a relationship, or has a family, use "people who matter" broadly — friends, family, future partners.

## The 8 Value Axes
- nature: Drawing life energy from nature, seasons, and scenery
- urban: Drawing vitality from urban diversity, stimulation, and infrastructure
- roots: Wanting to build deep attachment to one place and truly belong
- quiet: Recovering through stillness, space, and time alone
- social: Centering life around community, local ties, and human connection
- future: Choosing today with a partner, children, or aging in mind
- stable: Grounding life in predictability, continuity, and security
- fluid: Openness to change, movement, and unknown environments

## Diagnostic Data
- Date: ${d.date || new Date().toISOString().slice(0, 10)}
- Age: ${d.age ? d.age + ' years old' : 'not answered'}
- 16 Personalities type: ${d.mbti || 'not answered'}
- DNA Label: ${d.dna_label}
- 8-axis scores (0-100): ${JSON.stringify(d.value_scores)}
- Top 4 values: ${d.top4.map(t => `${t.label}(${t.val}%)`).join(', ')}
- Top 3 most hesitated questions: ${d.hesitation.slice(0,3).map(h => `"${h.left} / ${h.right}" (${(h.ms/1000).toFixed(1)}s)`).join(', ')}
- Top 3 fastest answered questions: ${d.instant.slice(0,3).map(h => `"${h.left} / ${h.right}" (${(h.ms/1000).toFixed(1)}s)`).join(', ')}
${d.top_cities && d.top_cities.length ? `- Best-matching cities from the diagnosis: ${d.top_cities.map(c => `${c.name} (${c.vibe} / rent ~${c.rent}, ${c.rent_vs_tokyo} vs Tokyo / ${c.fact})`).join('; ')}` : ''}

## Analysis Notes
- Consider the balance of all 8 axes (contrast between high and low axes)
- 10 years from now = ${futureYear}, age at that time = ${futureAge} (use exactly)
- In future_scene and letter, pick one of the best-matching cities above and use its real name and concrete local details. Use Tokyo only if it is among the matches
- Style: no hedging filler ("perhaps you might..."), vary sentence endings, write like a sharp human writer, not a chatbot

Return ONLY the following JSON format:
{
  "dna_label": "A name representing this person, inspired by the diagnostic DNA label",
  "dna_description": "2-3 sentences. Sharply capture this person's essence based on the 8-axis balance.",
  "top4_reports": [
    {
      "value": "Value category name (English label)",
      "rank": 1,
      "headline": "A one-line catchphrase for this value",
      "insight": "Why this value is high and the deeper meaning revealed by contrast with lower axes. ~200 words.",
      "important_person": "How this value intersects with the people who matter (friends, family, partner, future connections). ~200 words.",
      "shadow": "The pitfall when this value becomes too strong. ~80 words.",
      "question_for_you": "A question that makes the reader want to discuss it with someone they care about. 1 sentence."
    }
  ],
  "future_scene": "A morning scene in ${futureYear}. This person's life at ${futureAge}. Describe a specific city, season, time of day, and slice of daily life that matches the 8-axis balance. ~600 words.",
  "hesitation_reading": "Insight into the inner conflict revealed by the most hesitated questions. ~200 words.",
  "letter": "A letter to your future self. From yourself at ${futureAge} in ${futureYear}, to yourself today. Write about life with the people who matter, feelings about place, and the meaning of today's choices. ~500 words."
}

Note: All in English. Return JSON only. No explanatory text before or after. No markdown formatting (no backticks). Use \\n for newlines within strings.`;
  } else if (lang === 'ko') {
    const futureAge = d.age ? (d.age + 10) + '세' : '미상';
    prompt = `당신은 「사는 곳×인생 설계」에 특화된 카운슬러 겸 라이터입니다.
따뜻하지만 봐주지 않는다. 핵심을 찌르는 통찰과, 읽은 사람이 누군가에게 이야기하고 싶어지는 문체가 특기입니다.
상대가 싱글이든 커플이든 가족이 있든, 「소중한 사람」은 친구·가족·앞으로 만날 사람을 포함한 넓은 의미로 사용해 주세요.

## 8가지 가치관 축의 정의
- nature（자연 감응）: 자연·계절·경치에서 살아가는 힘을 얻는다
- urban（도시 공명）: 도시의 다양성·자극·인프라에서 활력을 얻는다
- roots（뿌리 내림 지향）: 한 장소에 애착을 키우며 깊이 속하고 싶다
- quiet（고요 충전）: 고요함·여백·혼자만의 시간으로 회복한다
- social（공동체 사랑）: 지역·커뮤니티·사람과의 연결을 중심에 둔다
- future（미래 지향）: 파트너·자녀·노후를 상정하며 지금을 선택한다
- stable（안정 기반）: 예측 가능성·지속성·안심을 토대로 삼는다
- fluid（탐구 유동）: 변화·이동·미지의 환경에 대한 개방성

## 진단 데이터
- 진단일: ${d.date || new Date().toISOString().slice(0, 10)}
- 나이: ${d.age ? d.age + '세' : '미답변'}
- 16타입（퍼스널리티）: ${d.mbti || '미답변'}
- DNA 라벨: ${d.dna_label}
- 8축 스코어（0-100）: ${JSON.stringify(d.value_scores)}
- 상위 4 가치관: ${d.top4.map(t => `${t.label}(${t.val}%)`).join('、')}
- 가장 망설인 질문 TOP3: ${d.hesitation.slice(0,3).map(h => `「${h.left}／${h.right}」(${(h.ms/1000).toFixed(1)}초)`).join('、')}
- 즉답한 질문 TOP3: ${d.instant.slice(0,3).map(h => `「${h.left}／${h.right}」(${(h.ms/1000).toFixed(1)}초)`).join('、')}
${d.top_cities && d.top_cities.length ? `- 진단 기준 상성 상위 도시: ${d.top_cities.map(c => `${c.name} (${c.vibe} / 월세 ~${c.rent}, 도쿄 대비 ${c.rent_vs_tokyo} / ${c.fact})`).join('; ')}` : ''}

## 분석 주의사항
- 8축 모두의 스코어 밸런스（높은 축과 낮은 축의 대비）를 고려하여 통찰할 것
- 10년 후 = ${futureYear}년, 그때의 나이 = ${futureAge}（정확히 사용할 것）
- future_scene과 letter에서는 위 상성 상위 도시 중 하나를 골라 실제 지명과 그 도시 고유의 디테일을 구체적으로 사용할 것. 도쿄는 상위에 포함된 경우에만 사용
- 문체: AI식 완곡 표현 금지, 같은 문말 3연속 금지, 사람 라이터의 리듬으로 쓸 것

아래 JSON 형식만으로 반환해 주세요:
{
  "dna_label": "진단 데이터의 dna_label을 참고한, 이 사람을 나타내는 이름",
  "dna_description": "2-3문장. 이 사람의 본질을 날카롭게 꿰뚫는다. 8축 밸런스에 기반한다.",
  "top4_reports": [
    {
      "value": "가치관 카테고리명（한국어 라벨）",
      "rank": 1,
      "headline": "이 가치관을 한마디로 표현하는 캐치프레이즈",
      "insight": "이 가치관이 높은 이유와, 낮은 축과의 대비에서 보이는 심층. 200자.",
      "important_person": "소중한 사람（친구·가족·파트너·앞으로 만날 사람）과 이 가치관이 어떻게 교차하는가. 200자.",
      "shadow": "이 가치관이 너무 강해질 때의 함정. 80자.",
      "question_for_you": "읽은 사람이 소중한 사람과 이야기하고 싶어지는 질문. 1문장."
    }
  ],
  "future_scene": "${futureYear}년의 어느 아침 정경 묘사. ${futureAge}가 된 이 사람의 삶. 8축 밸런스에 맞는 구체적인 도시명·계절·시간대·생활의 한 장면을 그린다. 600자.",
  "hesitation_reading": "가장 망설인 질문에서 읽어낼 수 있는 갈등의 통찰. 200자.",
  "letter": "10년 후의 자신에게 보내는 편지. ${futureYear}년의 ${futureAge}의 자신에서 지금의 자신에게. 소중한 사람과의 삶·장소에 대한 마음·지금 선택의 의미를 적는다. 500자."
}

주의: 모두 한국어. JSON만 반환. 앞뒤에 설명문 일절 불요. markdown 기법（백틱 등）은 일절 사용하지 않는다. 문자열 중 개행은 \\n을 사용한다.`;
  } else {
    const futureAge = d.age ? (d.age + 10) + '歳' : '不明';
    prompt = `あなたは「住む場所×人生設計」に特化したカウンセラー兼ライターです。
温かく、でも甘やかさない。核心をつく洞察と、読んだ人が誰かに話したくなる語り口が持ち味です。
相手が独身でもカップルでも家族持ちでも、「大切な人」は友人・家族・将来出会う人を含む広い意味で使ってください。

## 8つの価値観軸の定義
- nature（自然感応）: 自然・季節・景色から生きる力を得る
- urban（都市共振）: 都市の多様性・刺激・インフラから活力を得る
- roots（根付き志向）: 一つの場所に愛着を育て、深く属したい
- quiet（静寂充電）: 静けさ・余白・一人の時間で回復する
- social（共同体愛）: 地域・コミュニティ・人との繋がりを中心に置く
- future（未来志向）: パートナー・子ども・老後を想定して今を選ぶ
- stable（安定基盤）: 予測可能性・継続性・安心を土台にする
- fluid（探求流動）: 変化・移動・未知の環境への開放性

## 診断データ
- 診断日: ${d.date || new Date().toISOString().slice(0, 10)}
- 年齢: ${d.age ? d.age + '歳' : '未回答'}
- 16タイプ（パーソナリティ）: ${d.mbti || '未回答'}
- DNAラベル: ${d.dna_label}
- 8軸スコア（0-100）: ${JSON.stringify(d.value_scores)}
- 上位4価値観: ${d.top4.map(t => `${t.label}(${t.val}%)`).join('、')}
- 最も迷った質問TOP3: ${d.hesitation.slice(0,3).map(h => `「${h.left}／${h.right}」(${(h.ms/1000).toFixed(1)}秒)`).join('、')}
- 即答した質問TOP3: ${d.instant.slice(0,3).map(h => `「${h.left}／${h.right}」(${(h.ms/1000).toFixed(1)}秒)`).join('、')}
${d.top_cities && d.top_cities.length ? `- 診断による相性上位の都市: ${d.top_cities.map(c => `${c.name}（${c.vibe}／家賃相場${c.rent}・東京比${c.rent_vs_tokyo}／${c.fact}）`).join('、')}` : ''}

## 分析の注意点
- 8軸すべてのスコアバランス（高い軸と低い軸の対比）を考慮して洞察すること
- 10年後 = ${futureYear}年、その時の年齢 = ${futureAge}（正確に使うこと）
- future_scene と letter では、上記「相性上位の都市」から1つを選び、実在の地名・その街固有のディテール（家賃感・名物・風景）を具体的に使って描くこと。東京は相性上位に入っている場合のみ使ってよい
- なぜ東京ではなくその街なのか、が行間から伝わるように書くこと（東京批判はしない）

## 文体ルール（厳守）
- 禁止: 「〜ではないでしょうか」「いかがでしょうか」「〜と言えるでしょう」「〜かもしれませんね」などのAI的な婉曲表現
- 禁止: 同じ文末（〜ます。〜ます。〜ます。）の3連続
- 体言止め・短文・問いかけを織り交ぜ、人間のライターが書いたリズムにすること
- 一般論ではなく、この人のスコアと迷いにしか当てはまらない固有の言葉を選ぶこと

以下のJSON形式のみで返してください:
{
  "dna_label": "診断データのdna_labelを参考にした、その人を表す名前",
  "dna_description": "2-3文。その人の本質を鋭く言い当てる。8軸のバランスに基づく。",
  "top4_reports": [
    {
      "value": "価値観カテゴリ名（日本語ラベル）",
      "rank": 1,
      "headline": "この価値観を一言で表すキャッチフレーズ",
      "insight": "この価値観が高い理由と、低い軸との対比から見える深層。200字。",
      "important_person": "大切な人（友人・家族・パートナー・将来出会う人）とこの価値観がどう交差するか。200字。",
      "shadow": "この価値観が強すぎるときの落とし穴。80字。",
      "question_for_you": "読んだ人が大切な人と話したくなる問いかけ。1文。"
    }
  ],
  "future_scene": "${futureYear}年のある朝の情景描写。${futureAge}になったこの人の暮らし。8軸のバランスに合った具体的な都市名・季節・時間帯・生活の一場面を描く。600字。",
  "hesitation_reading": "最も迷った質問から読み取れる葛藤の洞察。200字。",
  "letter": "10年後の自分への手紙。${futureYear}年の${futureAge}の自分から今の自分へ。大切な人との暮らし・場所への想い・今の選択の意味を綴る。500字。"
}

注意: すべて日本語。JSONのみ返す。前後に説明文は一切不要。markdown記法(バッククォートなど)は一切使わない。文字列中の改行は\\nを使う。`;
  }

  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 8192,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error?.message || 'Claude API error');

  let text = data.content[0].text;
  // Strip markdown code fences if present
  text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '');
  // Extract from first { to last }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Invalid LLM response format');
  let jsonStr = text.slice(start, end + 1);
  // Fix common LLM JSON issues: trailing commas before } or ]
  jsonStr = jsonStr.replace(/,\s*([}\]])/g, '$1');
  // Fix unescaped newlines inside strings
  jsonStr = jsonStr.replace(/(?<=":[ ]*"(?:[^"\\]|\\.)*)(\n)(?=[^"]*")/g, '\\n');
  return JSON.parse(jsonStr);
}
