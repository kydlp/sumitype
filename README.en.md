# sumitype — Where should you live?

**"Where would you feel like the *real* you?"**

A web diagnostic that visualizes your values about *where to live* across 8 axes, and shines a light on options beyond Tokyo. It's mixed with your 16Personalities (MBTI) type, and at the end an AI writes you a personal "letter from ten years from now."

🌐 **Language**: [日本語](README.md) · English

**Live**: [sumitype.com](https://sumitype.com/) · [English](https://sumitype.com/en/) · [한국어](https://sumitype.com/ko/)

![sumitype landing screen (MBTI × where to live)](docs/screenshots/hero.png)

---

## Table of Contents

- [What This Is](#what-this-is)
- [Background and Motivation](#background-and-motivation)
- [The Pivot: Reach Over Precision](#the-pivot-reach-over-precision)
- [Design Philosophy](#design-philosophy)
- [How the Diagnosis Works](#how-the-diagnosis-works)
- [The 8 Value Axes and 8 Types](#the-8-value-axes-and-8-types)
- [AI Report Generation: Model and Full Prompt](#ai-report-generation-model-and-full-prompt)
- [Tech Stack](#tech-stack)
- [Architecture and Data Flow](#architecture-and-data-flow)
- [Multi-language Support](#multi-language-support)
- [On Cost, Honestly](#on-cost-honestly)
- [Development Process and AI Usage: What I Decided vs What I Delegated](#development-process-and-ai-usage-what-i-decided-vs-what-i-delegated)
- [What I Still Want to Improve (Known Rough Edges)](#what-i-still-want-to-improve-known-rough-edges)
- [Local Development and Deploy](#local-development-and-deploy)

---

## What This Is

Answer 35 Likert-scale questions (each with a 20-second timer), and the app scores your values around "where to live" across **8 axes**, then uses cosine similarity to determine which of 8 "sumitypes" you're closest to. Your 16Personalities (MBTI) type is folded in for extra personalization, and the result is encoded into a roughly 9–11 character share code you can post on social media.

For a fee (¥300) or by completing a survey instead, Claude reads your 8-axis balance, your hesitation patterns, and compatible cities, and generates a long-form report that **applies to no one but you** — right down to "a morning scene ten years from now" and "a letter from your future self."

## Background and Motivation

**1. Concern about Tokyo's gravitational pull.**
I'm bothered by how much of Japan's population concentrates in Tokyo. Every regional city has its own strengths, yet so many people default to Tokyo without ever really deciding to. I wanted to build something that could nudge people to look at other cities.

This app doesn't preach relocation. It carefully puts your values into words first, then quietly offers "given those values, here's a city worth considering." That philosophy is baked directly into the AI report prompt — *"write so the reader can sense, between the lines, why this city and not Tokyo (without ever criticizing Tokyo)."*

**2. Respect for CliftonStrengths.**
I've always liked assessments that describe "your balance of strengths and tendencies" rather than ranking you good or bad. I wanted a tool for self-understanding, not a fortune-telling game about hits and misses. That's why the result isn't collapsed into a single type — it's built around all 8 axis scores and the **contrast** between the highs and lows.

## The Pivot: Reach Over Precision

The original idea was a **diagnostic based on Japan's 47 prefectures** (the old version still lives in `archive/`). But after looking at competitors — love-type compatibility quizzes and the like — my thinking changed. Riding on **MBTI / 16-type personality frameworks**, a language already deeply embedded in pop culture, is far more shareable and far more fun.

That decision became the backbone of this product: **how many people actually take the diagnostic matters more than how precise it is.** A diagnostic that doesn't spread, no matter how rigorously designed, reaches no one. So I pivoted from "prefectures" to "MBTI × 16 types." I didn't just ship and move on — I watched competitors and reactions, and changed the design itself.

### The question format also went CliftonStrengths-style

This is the one UX decision I care about most. A typical 5-point Likert scale often runs into "none of these options quite fit me." So instead, I used a CliftonStrengths-style layout: **two opposing statements placed left and right, with the center reserved for "neither / doesn't apply."** Respondents only have to think "which one am I closer to, A or B" — which removes the pressure of forcing your answer into a mold that doesn't fit.

![Two-sided CliftonStrengths-style question with a 20-second timer](docs/screenshots/quiz.png)

## Design Philosophy

- **Reach beats precision.** A diagnostic too refined for anyone to bother with loses to one that's pop and spreads (see: The Pivot, above).
- **A tool for self-understanding, not fortune-telling.** Even "which question you hesitated on vs. answered instantly" becomes analysis material. Nothing gets reduced to a single label.
- **Doesn't reject Tokyo — shines light on other options.** Compatible cities are drawn from 19 real cities and presented with rent averages, cost comparisons to Tokyo, and city-specific facts.
- **Strip the AI-smell out of the report copy.** As a piece of writing, I didn't want the report to read like something obviously AI-generated. The prompt explicitly bans hedging phrases and repetitive sentence endings, pushing the output toward a human writer's rhythm (see the prompt section below). *That said, the **visual design still looks AI-generated in places**, and that's something I want to fix* (see "What I still want to improve").
- **Disclose AI use.** This portfolio doesn't hide the model or the prompts used — both are fully public. "Stripping the AI-smell from the writing" and "hiding the fact that AI was used" are two very different things.
- **Lightness is a virtue.** No bundler, no framework. Static files plus a single Cloudflare Worker. Pages open instantly.

## How the Diagnosis Works

```
Select MBTI type + optional age
   ↓
35 Likert questions (1–5, 20s timer, 4 phase breaks)
   ↓
Each answer adds/subtracts from the 8-axis scores (nature / urban / roots / quiet / social / future / stable / fluid)
   ↓
MBTI bias mixed in at 20% weight at the end
   ↓
Cosine similarity computed against each of the 8 type profiles
   ↓ (only "Harmonious Adapter" gets an SD-based dampening correction)
Closest type = result
   ↓
Result encoded as Base62 (with checksum) → share code / #r= / #compare=
```

- **Resume on interruption**: every answer is saved to `sessionStorage`, so an accidental reload picks up right where you left off.
- **Backward-compatible share codes**: the new format adds a 1-digit checksum plus a version marker (a `~` prefix), cutting single-character-typo misidentification from roughly 14% down to under 2%. Codes generated in the old format still decode exactly as before.

![Result screen — sumitype, rarity, "how you live" bullets, and the MBTI × type combo](docs/screenshots/result.png)

## The 8 Value Axes and 8 Types

**8 axes (CATS)**

| Key | Label | Meaning |
|---|---|---|
| nature | Nature Resonance 🌿 | Draws life energy from nature, seasons, and scenery |
| urban | Urban Vibes 🏙️ | Draws vitality from urban diversity, stimulation, and infrastructure |
| roots | Rooted Spirit 🌳 | Wants to build deep attachment to one place and truly belong |
| quiet | Quiet Recharge 🤫 | Recovers through stillness, space, and time alone |
| social | Community Love 👥 | Centers life around community, local ties, and connection |
| future | Future Forward 🔮 | Chooses today with a partner, children, or aging in mind |
| stable | Stability Anchor ⚓ | Grounds life in predictability, continuity, and security |
| fluid | Flow Explorer 🌊 | Stays open to change, movement, and the unknown |

![The 8-axis value balance shown in a result](docs/screenshots/axes.png)

**8 types (TYPES)**

Nomad Wanderer / Urban Pioneer / Deeply Rooted / Cost-Performance Sage / People Magnet / Mountain Hermit / Startup Soul / Harmonious Adapter

On top of that, there are 32 MBTI × type combo write-ups, plus compatibility data for 19 real cities.

## AI Report Generation: Model and Full Prompt

When `/verify` is called via the paid path or the survey path, the Cloudflare Worker sends a request to Claude and gets back a structured JSON report.

| Item | Value |
|---|---|
| Model | `claude-haiku-4-5-20251001` (Claude Haiku 4.5) |
| API | Anthropic Messages API (`anthropic-version: 2023-06-01`) |
| max_tokens | 8192 |
| Output | JSON (dna_label / top4_reports / future_scene / hesitation_reading / letter) |
| Language switching | `diagnostic.lang` (ja / en / ko) branches the prompt |

The full text of the actual English prompt in use (`generateReport` in `worker.js`; `{...}` marks where diagnostic data is spliced in):

````text
You are a counselor and writer specializing in "where to live × life design."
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
- Date: {date}
- Age: {age}
- 16 Personalities type: {mbti}
- DNA Label: {dna_label}
- 8-axis scores (0-100): {value_scores}
- Top 4 values: {top4}
- Top 3 most hesitated questions: {hesitation}     ← with seconds taken
- Top 3 fastest answered questions: {instant}       ← with seconds taken
- Best-matching cities from the diagnosis: {top_cities} (with rent level, comparison to Tokyo, and a city-specific fact)

## Analysis Notes
- Consider the balance of all 8 axes (contrast between high and low axes)
- 10 years from now = {futureYear}, age at that time = {futureAge} (use exactly)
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
  "future_scene": "A morning scene in {futureYear}. This person's life at {futureAge}. Describe a specific city, season, time of day, and slice of daily life that matches the 8-axis balance. ~600 words.",
  "hesitation_reading": "Insight into the inner conflict revealed by the most hesitated questions. ~200 words.",
  "letter": "A letter to your future self. From yourself at {futureAge} in {futureYear}, to yourself today. Write about life with the people who matter, feelings about place, and the meaning of today's choices. ~500 words."
}

Note: All in English. Return JSON only. No explanatory text before or after. No markdown formatting (no backticks). Use \n for newlines within strings.
````

> **Prompt design notes**
> - **Answer speed as a psychological signal**: the "most hesitated" and "instantly answered" questions are passed in along with the seconds each took, so the model can read the underlying conflict (`hesitation_reading`).
> - **The stance against Tokyo-concentration is baked into the prompt itself**: the model is told to pick from the compatible-cities list and let "why not Tokyo" come through between the lines, without ever criticizing Tokyo. The product's philosophy *is* the generation instruction.
> - **Stripping out the AI-smell**: hedging phrases and repeated sentence endings are explicitly banned, nudging the output toward noun endings, short sentences, and rhetorical questions — the rhythm of a human writer.

The Japanese and Korean prompts follow the exact same structure — translated and used side by side.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Plain HTML / CSS / JavaScript (ES Modules, **no bundler, no framework**) |
| Hosting | Cloudflare Pages |
| Backend | A single Cloudflare Worker (`api.sumitype.com`) |
| Storage | Cloudflare KV (diagnostic payloads / report JSON / survey responses / email status) |
| Payments | Stripe Checkout (¥300) |
| Email | Resend (`noreply@sumitype.com`) |
| AI | Anthropic Claude Haiku 4.5 |
| Rendering | Canvas (dynamically generates the result share image) |

**A deliberate trade-off**: there's no build step. `data.js` / `main.js` are loaded directly as ES Modules. Deploying is nothing more than uploading static files and running `wrangler deploy`.

## Architecture and Data Flow

```
┌─────────────┐   Diagnosis (entirely client-side)   ┌──────────────┐
│  Browser    │ ── 35 questions → 8 axes → similarity → result ──→ │  Result screen │
│ (static page)│                                       │ generates share code │
└─────────────┘                                       └──────────────┘
       │ Report request (POST diagnostic to /verify)
       ▼
┌────────────────────── Cloudflare Worker (api.sumitype.com) ──────────────────────┐
│ /create-checkout  … creates a Stripe Checkout session                            │
│ /verify           … confirms payment or promo code → generates report via Claude Haiku │
│ /report/:id       … fetches the report from KV (strips internal fields before returning) │
│ /email-status/:id … polls progress of email generation                          │
│ Protections: single-use session_id / IP rate limiting on the free path / internal endpoints hidden │
└──────────────────────────────────────────────────────────────────────────────────┘
       │                                   │
       ▼                                   ▼
   Cloudflare KV                        Resend (email delivery)
```

- **Free path**: survey response → promo code → `/verify` → generation. IP-based rate limiting discourages abuse.
- **Paid path**: `/create-checkout` → Stripe payment → `success_url` → `/verify` (with `session_id`). The `session_id` is consumed exactly once; revisiting doesn't regenerate the report, it returns the existing one (idempotent).
- **Email delivery, if requested**: generated asynchronously via `ctx.waitUntil()`, polled through `/email-status/:id`, then sent via Resend once complete.

## Multi-language Support

```
/        Japanese (root, existing URLs preserved)
/en/     English
/ko/     Korean
```

Each language folder is self-contained (`index.html` / `data.js` / `main.js`). CSS is shared, and only font variables are overridden per language (Japanese = Kaisei Decol, English = Playfair Display + Inter, Korean = Noto Sans KR). The diagnostic logic and scoring math are identical across all three languages — the only differences are translated strings and per-language tweaks to the share image.

## On Cost, Honestly

The detailed report costs **¥300**. Honestly, the original plan was to make money off this, but even 100 sales only comes to ¥30,000 — that's not even pocket money. So the real stance now is: "not trying to profit, but not letting it quietly bleed money either."

- Every report = one Claude Haiku call (up to 8192 tokens), which **carries a real cost**.
- The free path (survey / promo code) uses **IP-based rate limiting** to keep costs from running away.
- KV TTLs (1h / 90d / 365d) keep storage from growing unbounded.
- A paid `session_id` is consumed exactly once, so double-generation can't produce double the cost.

The honest summary: "running an AI product solo means costs can quietly eat you alive if you ignore them" — and this is the bare-minimum defense against that.

## Development Process and AI Usage: What I Decided vs What I Delegated

This is a solo project — no hiring, one-person operation. In the spirit of **honest disclosure that feels appropriate for 2026**, here's exactly how the work split between me (human) and AI.

- **What I decided (product direction)**: the theme of Tokyo-concentration, the pivot away from the 47-prefecture version, the "reach over precision" priority, the CliftonStrengths-style question format, and the tone and worldview of the report.
- **What I delegated (implementation)**: most of the implementation — the scoring math (cosine similarity, the harmony type's dampening correction), the share-code encoding, the rollout across 3 languages — was written largely by Claude Code. My role was direction and review. To be honest about it: I am not claiming "I personally designed all of this."
- **AI used by the product itself**: Claude Haiku 4.5 (report generation).
- Infrastructure is standardized on Cloudflare (Pages / Workers / KV).

## What I Still Want to Improve (Known Rough Edges)

- **Strip the AI-feel out of the visuals.** The report copy has had its AI-smell toned down, but honestly, the UI design still looks somewhat AI-generated. I've deprioritized it due to dev bandwidth and cost, but I want to get to it eventually.
- **Present answer-speed more gracefully.** Showing "Top 3 questions you hesitated on" as a raw list feels like a bit of a letdown — "oh, so it was tracking me" — and kills the mood. I'd rather weave that signal subtly into the ranking or into the "letter from ten years from now" instead of exposing it directly.
- Tidying up small copy inconsistencies across the 3 languages and polishing legal pages — general operational follow-up.

## Local Development and Deploy

Because this uses ES Modules, you need an HTTP server locally (it won't work over `file://`).

```bash
# Local preview (any static file server works)
npx serve .

# Deploy (stages only the public assets, then deploys the Worker)
bash deploy.sh
```

> `wrangler pages deploy .` is intentionally not used — it would publish the entire directory, including `wrangler.toml` (which contains the promo code and KV IDs) and other internal files. `deploy.sh` stages only an allowlisted set of public-facing files.

---

**Author**: [@kydlp](https://github.com/kydlp) — for inquiries, visit [sumitype.com/contact](https://sumitype.com/contact.html).
