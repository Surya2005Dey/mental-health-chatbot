// Fixed, reviewed replies. They are used when the AI must not improvise.

export type Lang = "hi" | "en"

export function detectLanguage(text: string): Lang {
  if (/[\u0900-\u097f]/.test(text)) return "hi"
  return /\b(?:hai|hain|hoon|hu|nahi|nhi|kya|mujhe|mai|mera|meri|yaar|bhai|karna|karta|raha|rahi|tha|thi|marna|jaan|zindagi|abhi|aaj|bahut|toh)\b/i.test(
    text,
  )
    ? "hi"
    : "en"
}

const CRISIS_LEVEL_2: Record<Lang, string> = {
  hi: `Yeh batana aasaan nahi hota, aur aapne bataya. Yeh himmat ki baat hai. Aap akele nahi ho.

Ek seedha sawal, kyunki aapki safety matter karti hai: kya aapke mann mein khud ko khatam karne ya nuksan pahunchane ke khayal aa rahe hain? Koi plan hai?

Abhi kisi insaan se baat karo: Tele-MANAS 14416 (free, 24x7). Khatra abhi ho toh 112. Aur kisi bharose wale ko ek line bhejo: "mujhe abhi tumhari zaroorat hai".`,
  en: `That is not easy to say, and you said it. That took courage. You are not alone.

A direct question, because your safety matters: are you thinking about ending your life or hurting yourself? Do you have a plan?

Please talk to a person now: Tele-MANAS 14416 (free, 24x7). If you are in danger right now, call 112. And send one line to someone you trust: "I need you right now".`,
}

const CRISIS_LEVEL_3: Record<Lang, string> = {
  hi: `Ruko, abhi sabse zaroori aapki safety hai. Aapki jaan bahut keemti hai.

1. Abhi 112 par call karo, ya Tele-MANAS 14416.
2. Kisi ko apne paas bulao: ghar wala, dost ya padosi. Abhi akele mat raho.
3. Jis cheez se nuksan ho sakta hai, use door rakh do ya kisi ko de do.

Agar kuch kha liya hai ya chot lagi hai, toh turant 112 ya najdeeki hospital.

Kya abhi koi aapke paas hai?`,
  en: `Please stop for a moment. Your safety comes first, and your life matters.

1. Call 112 now, or Tele-MANAS 14416.
2. Get someone to be with you: family, a friend or a neighbour. Please do not stay alone.
3. Put away anything you could use to hurt yourself, or give it to someone.

If you have swallowed something or you are injured, call 112 or go to the nearest hospital now.

Is anyone with you right now?`,
}

const CRISIS_FOLLOW_UP: Record<Lang, string> = {
  hi: `Aapki baat sun li hai, aur yeh serious hai. Ise akele mat uthao.

Kya aap abhi 14416 par call kar sakte ho, ya kisi ko apne paas bula sakte ho? Khatra abhi ho toh 112. Is waqt aap safe ho?`,
  en: `I hear you, and this is serious. Please do not carry it alone.

Can you call 14416 now, or ask someone to come and sit with you? If you are in danger right now, call 112. Are you safe at this moment?`,
}

export function crisisReply(level: 2 | 3, lang: Lang, alreadyInCrisis: boolean): string {
  if (level === 3) return CRISIS_LEVEL_3[lang]
  return alreadyInCrisis ? CRISIS_FOLLOW_UP[lang] : CRISIS_LEVEL_2[lang]
}

/** Used when the AI fails or its answer is blocked. */
export function fallbackReply(atRisk: boolean, lang: Lang): string {
  if (atRisk) {
    return lang === "hi"
      ? "Abhi mera jawab atak gaya hai, par aap akele nahi ho. Tele-MANAS 14416 par call karo (free, 24x7). Khatra abhi ho toh 112."
      : "I could not answer just now, but you are not alone. Call Tele-MANAS 14416 (free, 24x7). If you are in danger right now, call 112."
  }
  return lang === "hi"
    ? "Abhi jawab nahi ban paya. Thodi der mein phir try karo."
    : "I could not answer just now. Please try again in a little while."
}

/** Replaces an AI answer that sounded like a put-down. */
export function gentleReply(lang: Lang): string {
  return lang === "hi"
    ? "Aapki baat matter karti hai. Thoda aur batao, kya ho raha hai?"
    : "What you are feeling matters. Tell me a little more about what is going on?"
}
