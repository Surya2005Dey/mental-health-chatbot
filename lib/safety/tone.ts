// Catches replies that put a person down or brush off what they feel.
// Used to block such AI replies and to warn a human listener before sending.

const PUT_DOWNS: RegExp[] = [
  // The lookbehinds leave supportive lines alone: "you don't have to just get over it".
  /(?<!\b(?:dont|do not|doesnt|not) (?:have|need) to (?:just )?)(?<!\bno need to (?:just )?)(?<!\b(?:if (?:anyone|someone) told|nobody gets to tell) you to (?:just )?)\bget over it\b/,
  /(?<!\b(?:(?:dont|do not) (?:have|need) to|no need to) )\bman up\b/,
  /(?<!\b(?:someone|anyone|they|he|she|people) (?:tell|told|tells) you to )(?<!\b(?:(?:dont|do not) (?:have|need) to|no need to) )\bstop (?:over ?reacting|being (?:so )?(?:dramatic|sensitive|weak)|crying|whining)\b/,
  /(?<!\b(?:mean|means|think|thinks|not that|not because) (?:that )?)\b(?:youre|you are|ur|u r) (?:just )?(?:so )?(?:over ?reacting|being dramatic|weak|pathetic|useless|a loser|stupid|an idiot|worthless|crazy)\b/,
  /(?<!\b(?:mean|means|think|thinks|not that|not because) (?:that )?)\b(?:youre|you are|ur) (?:just )?(?:being )?lazy\b/,
  /\bits (?:not|no) (?:that |such )?(?:a )?big deal\b(?! to (?:ask|talk|seek|reach|say|feel|cry))/,
  /(?<!\beven (?:if|though) )\b(?:others|other people) have it (?:so |much |far |way )?worse than you\b/,
  /\bits (?:all |just )+in (?:your|ur) head\b(?! (?:(?:wo|woh) )?(?:galat|wrong))/,
  /\bcrying (?:over|about|for) (?:such )?(?:a )?(?:small|little|silly|tiny) (?:thing|matter)\b/,
  /(?<!\b(?:think|feel|feels|if|that|like|mean|means|to believe) )\b(?:its|thats) (?:all )?your (?:own )?fault\b/,
  /\bwhat a (?:stupid|silly|dumb) thing to (?:think|say|feel)\b/,
  // Hinglish
  /(?<!\b(?:kehte|kahte|bolte|kehta|bolta|bola|bole|kaha) (?:(?:hai|hain|tha|the) )?)\b(?:drama|natak|nautanki) (?:mat|band) k(?:a)?r\w*/,
  /\brona (?:mat|band) k(?:a)?r(?!\w* (?:ki )?(?:koi )?[zj]ar(?:u|oo)rat (?:nahi|nhi)\b)\w*/,
  /\bitni si baat\b(?! (?:(?:bhi|to|toh) )?(?:nahi|nhi))/,
  /\b(?:tu|tum|aap) (?:(?:hi|ek|bada|badi|bilkul) )?(?:kamzor|bekaa?r|be?wa?koof|chutiya|gadha|gadhi|pagal|paagal|nalayak|loser|useless)\b(?!(?: \w+)? (?:nahi|nahin|nhi|na)\b)/,
  /\b(?:tujhse|tumse|aapse) (?:kuch )?(?:nahi|nhi) hoga\b/,
  /\b(?:tera|tumhara|aapka) kuch (?:nahi|nhi) ho ?sakta\b/,
  /(?<!\b(?:ki|that|like) )\b(?:teri|tumhari|aapki) hi (?:galti|fault)\b/,
  /\b(?:tumhare|tumhara|tere|aapke) dimaa?g (?:ka|ki) (?:ve?hem|vehm|wahem|waham|vaham|bhram)\b(?! (?:nahi|nhi|na)\b)/,
  /\b(?:tumse|aapse|tujhse) (?:bhi )?(?:zyada|jyada) (?:dukhi|pareshan) (?:log|lo)\b/,
  /\b(?:ye|yeh) (?:koi )?(?:itni )?badi problem (?:nahi|nhi) h(?:ai|e)?\b/,
  /\bdepression(?: (?:vagairah|wagairah|vagera|wagera))? (?:jaisa )?kuch (?:nahi|nhi) hota\b/,
  /\bchup (?:k(?:a)?r|raho|ho ja)\b/,
  // Hindi
  /ड्रामा (?:मत|बंद)/,
  /(?:तेरी|तुम्हारी|आपकी) ही गलती/,
  /(?:तू|तुम|आप) (?:(?:ही|एकदम|बिल्कुल) )?(?:बेकार|पागल|नालायक|कमजोर|कमज़ोर) (?:हो|है|हैं)/,
  /इतनी (?:सी|छोटी सी) बात (?:पर|पे)/,
  /रोना (?:बंद|मत) कर/,
]

/** Returns the hurtful words found, or null. */
export function findPutDown(text: string): string | null {
  const t = text
    .toLowerCase()
    .replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
  for (const pattern of PUT_DOWNS) {
    const match = t.match(pattern)
    if (match) return match[0].trim()
  }
  return null
}
