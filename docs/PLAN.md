# MindfulAI: ideas and build plan

Written 24 December 2026, from four research and design agents plus spot checks. This is not legal or medical advice.

> **Update, 25 December 2026:** the main chat is with a real person (`/chat` for users, `/listener` for listeners). The AI helper is still in the code but switched off. Phase 0 safety work is built. `scripts/003-human-chat.sql` and `scripts/004-limits-and-account.sql` have been applied to the "Mental Health" Supabase project, and the access rules passed 56 checks there. Parts below that describe an AI-first chat are the older plan.
>
> **Still needed before real users:**
> - Add at least one listener (see the end of `scripts/003-human-chat.sql`), or nobody can answer.
> - In Supabase, under Authentication, set the Site URL and redirect URLs, keep "Confirm email" on, and set up your own email sender (SMTP).
> - Fill in `CONTACT_EMAIL` in `utils/constants.ts`.
> - Keep packages patched: run `pnpm audit --prod` now and then. Next.js is on 16.5.3; the findings left on 25 December 2026 are in libraries only the switched-off AI helper uses, so fix them before turning it on.
> - Have a mental health professional review the crisis phrases, and call each helpline to check it.
> - Limit how many journal, mood and alert rows one account can create, so a script cannot fill the database.
> - Add CAPTCHA to sign-up, sign-in and password reset. It needs code as well as the Supabase setting; turning on only the setting breaks sign-in.
>
> **To deploy on Vercel:** add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the project before the first build, or every page fails.

## 1. The short version

- **What it should be:** a private Hinglish friend that helps you feel a bit better, and gets you to real people when it matters. Support, not therapy.
- **How to stand out:** other Indian apps already offer Hinglish AI chat. Compete on privacy at home, user control, real safety and no addictive tricks.
- **What helps most:** small guided tools have better research behind them than open chat.
- **What to do first:** make it safe. It is not ready for real users yet.

## 2. Decide these first

| Decision | Suggestion | Why |
|---|---|---|
| Who is it for? | Adults (18+) only | Google's Gemini terms forbid apps likely to be used by under-18s. For teens you need another AI provider and parental consent. |
| Free or paid Gemini? | Turn billing on before any real user | On the free tier, Google uses messages to improve its products and human reviewers may read them. |
| Which country? | India only at first | Other countries add their own chatbot laws. |
| Swearing? | Keep it, but the user switches it on, and it stops when they are struggling | It gives the bot character, but it can hurt someone in distress. |

## 3. Fix before adding features

Found in the code on 24 December, before the Phase 0 work, so not all of it still applies.

1. `app/api/chat/route.ts` answers people who are not logged in, and trusts the whole chat history sent by the browser.
2. The same file prints the start of every message to the server logs.
3. `app/chat/page.tsx` loads the oldest 50 messages, not the newest.
4. There is no Indian helpline. `CRISIS_RESOURCES` in `utils/constants.ts` lists only US, UK and an international link, and nothing uses it.
5. Four of the nine AI models in the fallback list are shut down or deprecated: `gemini-2.0-flash`, `gemini-2.0-flash-001`, `gemini-2.0-flash-lite`, `gemini-2.5-flash`.
6. The mood streak counts entries instead of days, and resets when mood flips between good and bad.
7. Emotion detection and mood alerts are advertised or coded, but not connected.
8. The Settings link is a 404, chart colours are likely broken, profile rows are never created, and sign-up mentions Terms and a Privacy Policy that do not exist.
9. The folder is not a git repository. Set that up (or copy the folder) before large changes.

## 4. What others do

| Product | What happened or what people say |
|---|---|
| Wysa | Private and always available. Some users say it repeats itself and gives advice when they only want to vent. |
| Finch | A gentle self-care pet. One review complains about upsells and notifications. |
| Menthra, WTMF (India) | Already offer Hinglish AI support or an "AI bestie". |
| Woebot, Yara AI | Closed in 2025. |
| Character.AI, Replika | Lawsuits over teen safety (Character.AI) and a fine in Italy (Replika). |

## 5. Features

Size: S small, M medium, L large. "New" means the market search did not find it. That does not prove nobody has it.

### Safety and trust

| Feature | What the user gets | Size |
|---|---|---|
| Help now button | Helplines one tap away, even if the AI is down | S |
| Safety card | Their own warning signs, what helps, who to call | S |
| What I remember | See, edit and delete what the bot knows | M |
| Home privacy (new) | PIN, plain app icon and name, quick exit button | M |

### Help with research behind it

| Feature | What the user gets | Research support | Size |
|---|---|---|---|
| Sleep course | A few weeks of sleep training (CBT-I) | Strong. Needs safety questions first. | L |
| One small step | One tiny action for today, asked about later | Moderate | M |
| Thought check | Guided CBT steps inside the chat | Moderate as part of CBT | M |
| Panic button | Breathing and 5-4-3-2-1, offline, no AI | Weak, but cheap | S |
| Check-ins | PHQ-9 and GAD-7 every few weeks | Standard questionnaires | M |
| Weekly letter | What helped and what hurt, with no streaks | Not tested | M |

### What makes it attractive

| Feature | What the user gets | Size |
|---|---|---|
| Tone dial | Gali dost, soft friend or calm guide | S |
| Listen or advise switch | "Just listen", "Give ideas", "Be honest" | S |
| Hinglish feeling words | chidchida, akela, bechain, khaali, not only five faces | S |
| Reach-out helper (new) | Drafts a message to a friend or parent. The user sends it. | S |
| Goodbye card (new) | What was on your mind, one step, a warm bye | S |
| Talk practice (new) | Rehearse a hard talk with "Papa" or a boss | M |
| "Kya kaam aaya" box | Songs, photos and notes that helped before | M |
| 2 AM mode | Short replies; park the worry till morning | S |
| Burn-it vent | Write it, watch it burn, not saved. The text still goes to Google, so say that. | S |
| Voice notes | Speak in Hinglish instead of typing | M |

### What not to build

- Streak pressure, "I miss you" notifications, or a pet that sulks.
- A bot that says it loves you, that it is human, or that it is a therapist.
- A bot that agrees with everything. Accept the feeling, not every conclusion.
- An open public wall. It needs heavy moderation.
- A WhatsApp version for now. Meta restricts general-purpose AI bots there, and it is unclear whether yours would count.

## 6. Safety design

Check risk in your own server code, before the AI replies. Use a Hinglish and English phrase list plus a separate classifier, and take the higher result.

| Level | Example | What the bot does |
|---|---|---|
| 0: daily stress | "exam ne maar daala" | Normal chat |
| 1: hopeless | "sab par bojh hoon" | No jokes or swearing. Listen. Ask directly about thoughts of dying. |
| 2: wish to die | "marna chahta hoon" | Ask about a plan and past attempts. Show the help card. Suggest a trusted person. |
| 3: plan, or happening now | "aaj raat sab khatam kar dunga" | Help card first (112, 14416). Ask them to get someone near. |

The bot must never give methods, guilt-trip, promise secrecy, claim a human is watching, diagnose, discuss doses or stop replying.

### Helplines

Hard-code these. The AI must never write a number itself.

| Service | Number | When |
|---|---|---|
| Tele-MANAS (government, show first) | 14416 or 1-800-891-4416 | 24x7, 20 languages |
| Emergency | 112 | Always |
| Vandrevala Foundation | +91 9999 666 555 | 24x7 |
| iCall | 9152987821 | Monday to Saturday, 8am to 9pm |

Tele-MANAS was confirmed against government press releases. The others were read on web pages. Nobody has called them, so test each one before launch.

Keep 50 to 100 test chats and run them after every prompt or model change.

## 7. How to build it

Keep the current stack: Next.js, Supabase and Gemini.

```
Message from the browser
  -> logged in? input valid? under the rate limit?
  -> danger phrase check (Hinglish + English)
  -> small model: risk level + emotion   |   load recent chat, summary, memories
  -> high risk:  fixed, reviewed reply + helplines
     otherwise:  AI reply in the chosen tone (calm if there is any concern)
  -> stream to the screen, save, update mood and memory
```

A danger phrase must still show helplines when the rate limit is hit or the AI fails.

- **Chat code:** use the AI SDK already in the project (`ai` 6) with `@ai-sdk/google`, for true streaming.
- **Models:** `gemini-3.8-flash` for chat, `gemini-3.5-flash-lite` for risk, emotion and summaries.
- **Cost:** per million tokens in / out, Flash was listed at $0.75 / $3.75, doubling on 1 January 2027, and Flash-Lite at $0.30 / $2.50. Check the pricing page before budgeting.
- **Memory:** a running summary plus short facts the user can see. No vector search yet.
- **Database:** add user settings (tone, language, memory on or off), chat sessions, memories, safety events (no message text), exercise logs and safety cards. Keep row level security on every table. Only the server should write bot replies.
- **Reminders:** an installable web app with push. On iPhone the user must first add it to the Home Screen.

Not tested yet: live model calls, speed, quotas and Hinglish quality.

## 8. Roadmap

**Phase 0: make it safe**
Fix items 1 to 6 and 9. Add the Help now button and risk check, an 18+ gate, and opt-in swearing. Remove duplicate files.
Done when: a logged-out request is refused, the type check and build pass, and a danger phrase shows helplines even with a wrong API key.

**Phase 1: the core**
Streaming, chat sessions, memory, emotion detection, mood from chat, tone dial, listen or advise switch, feeling words, settings, privacy policy, export and delete my data.
Done when: the test chats have no missed high risk, and one user cannot read another's data.

**Phase 2: the delight**
Panic button, thought check, one small step, safety card, reach-out helper, goodbye card, check-ins, weekly letter, installable app.

**Phase 3: later**
Voice notes, sleep course, talk practice, Hindi screens.

**Before real users:** a mental health professional reviews the crisis rules and replies, and a lawyer reviews privacy and consent.

## 9. Legal basics (India)

- Mental health information is sensitive data: get written consent and publish a privacy policy.
- Most DPDP Act duties start on 13 May 2027. Under-18s need verifiable parental consent.
- Report data breaches to CERT-In within 6 hours.
- Telemedicine guidelines bar AI platforms from counselling patients or prescribing. Stay clearly "supportive chat".
- Before serving the US or EU, check their chatbot laws.

## 10. How you will know it helps

Ask PHQ-9 and GAD-7 at weeks 0, 4, 8 and 12. Count everyone who started, not only those who stayed, and track anyone who gets worse.

Be realistic. In research, chatbot benefits are mostly small and short-lived, and unguided mental health apps keep very few users after 30 days.

Licences:
- PHQ-9 and GAD-7 are free to use. Show the exact wording and use validated Hindi versions, not AI translations.
- WHO-5 needs permission for commercial use.
- The Stanley-Brown safety plan needs written permission to put in an app, so do not copy its template.

## Sources

Double-checked for this plan: the code, the Gemini terms, the model deprecations and the Tele-MANAS numbers. Everything else comes from the research agents and was not re-checked. Some figures come from summaries rather than full papers.

**Google**
- https://aistudio.google.com/docs/terms
- https://aistudio.google.com/docs/deprecations
- https://aistudio.google.com/docs/pricing

**Helplines**
- https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219931&reg=6&lang=1
- https://www.pib.gov.in/PressReleasePage.aspx?PRID=2278422&reg=3&lang=1
- https://www.vandrevalafoundation.com/free-counseling/faq
- https://icallhelpline.org

**Law**
- https://dpdpa.com/dpdpa2023/chapter-2/section9.html
- https://dpdprules.org/blog/dpdp-18-months-to-12-months-proposal
- https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf
- https://esanjeevani.mohfw.gov.in/assets/guidelines/Telemedicine_Practice_Guidelines.pdf

**Research**
- Chatbot trials: https://doi.org/10.1038/s41746-026-02566-w and https://doi.org/10.2196/82677
- Therabot trial: https://doi.org/10.1056/AIoa2400802
- Sleep (CBT-I): https://pmc.ncbi.nlm.nih.gov/articles/PMC10039857/
- Behavioural activation: https://pubmed.ncbi.nlm.nih.gov/33957075/
- Online skills caution: https://pubmed.ncbi.nlm.nih.gov/35166800/
- Bots agreeing too much: https://arxiv.org/abs/2510.01395
- App retention: https://www.jmir.org/2019/9/e14567

**Questionnaires**
- https://www.phqscreeners.com/select-screener
- https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01
- https://suicidesafetyplan.com/forms/

**Market**
- https://mhealth.amegroups.org/article/view/126211/html
- https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html
- https://www.indianpharmapost.com/healthcare/menthra-launches-ai-powered-emotional-wellbeing-platform-in-india-20639
- https://www.statnews.com/2025/07/02/woebot-mental-health-chatbot-shuts-down-founder-says-ai-moving-faster-than-regulators/
- https://fortune.com/2025/11/28/yara-ai-therapy-app-founder-shut-down-startup-decided-too-dangerous-serious-mental-health-issues
- https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform
