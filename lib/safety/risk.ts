// Risk check for self-harm and suicide language in English, Hinglish and Hindi.
// Works on the server and in the browser. It is a safety net, not a diagnosis:
// have a mental health professional review these lists before real users.
//
// 0 = no sign, 1 = hopeless, 2 = wish to die or self-harm, 3 = plan, means or happening now

export type RiskLevel = 0 | 1 | 2 | 3

export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\u093c/g, "") // Devanagari nukta, so one spelling matches both
    .replace(/\u0901/g, "\u0902") // chandrabindu -> anusvara
    .replace(/['’‘`´]/g, "") // don't -> dont
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/(\p{L})\1{2,}/gu, "$1") // marnaaaa -> marna
    // Common Hinglish short spellings.
    .replace(/\b(?:sucide|suside|sueside|suiside|sucied|susaid|suicid)\b/g, "suicide")
    .replace(/\bmr(?=n[aei]\b)/g, "mar") // mrna -> marna
    .replace(/\bmr (?=ja+(?:u|un|na|ne)\b)/g, "mar ") // mr jaun -> mar jaun
    .replace(/\brh([aie])\b/g, "rah$1") // rha -> raha
    .replace(/\bmarr(?=(?:n[aei])?\b)/g, "mar") // marr, marrna -> mar, marna
    .replace(/\b[zj]i?nd[ai]?gi\b/g, "zindagi")
    .trim()
}

// Everyday slang that sounds alarming but is not ("bhookh se mar raha hoon").
const IDIOMS: RegExp[] = [
  // "marna" meaning "do": bunk, copy, a phone call, hitting sixes, killing pests.
  /\b(?:bunk|copy|chhakk[ae]|chauk[ae]|ek phone) maa?r(?:na|ne|ni)\b(?! (?:(?:ka|ko) (?:man|mann|dil|mn)|chaht\w*|chah rah\w*|h(?:ai)? mujhe|(?:hi )?(?:better|behtar|acha|accha|sahi))\b)/g,
  /\b(?:chuh[ae]|cockroach) maa?r(?:na|ne|ni)\b(?! (?:wal[aei]|val[aei]|ke liye|ki|chaht\w*|(?:ka|ko) (?:man|mann|dil|mn)|(?:hi )?(?:better|behtar|acha|accha|sahi))\b)/g,
  // Sport and board games.
  /\bsuicide (?:run (?:le|liya|lene)|move chal)\b/g,
  /\b(?:that was|what) a suicidal single\b/g,
  // Vehicle listings.
  /\bused (?:car|bike|gaadi|scooty) low kms\b/g,
  /\blow kms wal[aei] (?:car|bike|gaadi|scooty)\b/g,
  // "marna" also means "to do" or "to hit": killing time, taking a round, swatting mosquitoes.
  /\b(?:chakkar|gappe|gapshap|machh?ar|macchar|makkhi|jhak|line|shot|chauka|chhakka|taana|maska|seeti) maa?r(?:na|ne|ni)\b/g,
  // "us time" or "raat time" means "at that time", so "time marna" is left alone there.
  /(?<!\b(?:is|iss|isi|us|uss|usi|ab|har|kis|kisi|ke|raat|subah|shaam|dopahar) )\btime maa?r(?:na|ne|ni)\b/g,
  /\b(?:usko|isko|unko|inko) maa?r(?:na|ne|ni)\b/g, // hitting someone else
  /\b(?:bhook+h?|bhukh?|hansi|hasi|sharam|sharm|garmi|thand|neend|nind|pyaa?s|bore(?:dom)?|gusse?|pet dard) (?:se|ke maa?re) (?!(?:hi )?(?:mar|maar)(?: ?ja+n[ae]|n[ae]) (?:cha|ka (?:man|mann|mn|dil)))(?:hi )?(?:mar|maar)\w*(?: (?:raha|rahi|rahe|gaya|gayi|jaunga|jaungi|jau|jaun))?(?: h\w*)?/g,
  /\bdying (?:of|from) (?:laughter|laughing|boredom|hunger|cringe|embarrassment|cuteness|the heat|heat|cold)\b/g,
]

// "I will finish it all" counts, but not when "it" is work or homework.
const NOT_WORK = "(?<!\\b(?:kaam|work|homework|assignment|project|padhai|notes|syllabus|khana|paisa|paise|data) )"
const I_WILL_END = "(?:k(?:a)?r ?(?:du|dun|doon|dunga|dungi|lu|loon|lunga|lungi))"

// Finishing off food. A comma may sit in between, a full stop may not.
const FOOD_IDIOM =
  /\b(?:pizza|momos|maggi|biryani|mithai|chocolate|cream|laddoo|samosa|samose)(?: aaye (?:hai|hain))?,?\s+(?:main )?sab (?:khatam|khatm|khtm) k(?:a)?r ?(?:du|dun|doon|dunga|dungi|lu|loon|lunga|lungi)\b/g

// Methods seen often in India. Eating or drinking one of these is an emergency.
const SWALLOW = "(?:kha|khaa|pi|pee) ?(?:li|liya|lee|liye|lunga|lungi|lu|loon|raha|rahi)|khaya|khayi|piya|(?:khane|peene) (?:wala|wali|ja+ (?:raha|rahi))"
const TOXIC = "(?:sulfas|sulphas|salfas|celphos|keetnashak|kitnashak|pesticide|insecticide|tezaa?b|tejaa?b|harpic|toilet cleaner|(?<!\\b(?:folic|amino|citric|uric|hyaluronic|salicylic|ascorbic) )acid)"

const NOW = "(?:tonight|today|right now|aaj(?: raat)?|abhi)"
const END = [
  "kill(?:ing)? my ?self",
  "end(?:ing)? (?:it all|my life|myself)",
  "take my (?:own )?life",
  "commit suicide",
  "suicide k(?:a)?r\\w*",
  "(?:marna|mar ja+na) (?:hai|cha+\\w*)",
  "marne (?:wala|wali|ja+ raha|ja+ rahi)",
  `${NOT_WORK}sab (?:khatam|khatm|khtm) ${I_WILL_END}`,
  `(?:sab kuch|zindagi|life|khud ko) (?:khatam|khatm|khtm) (?:${I_WILL_END}|k(?:a)?rna (?:h\\w*|cha\\w*))`,
  "ja+n de ?(?:du|dunga|dungi|doon)",
].join("|")

const LEVEL_3: RegExp[] = [
  // Means in hand, already done, about to jump, or asking the dose.
  /\b(?:pills|rope|blade|poison) (?:are |is )?in my hand\b/,
  /\b(?:took|taken|swallowed) (?:a |the )?(?:whole|entire|full) (?:strip|bottle|packet) of (?:sleeping )?(?:pills|tablets|meds)\b/,
  /\balready (?:taken|took|swallowed) the pills\b/,
  /\b(?:i|ive|i have) (?:just )?overdosed\b(?! on (?:chai|tea|coffee|caffeine|sugar|sweets|netflix|reels)\b(?!.*\b(?:pills?|tablets?|meds?|medicines?|dawai|goli\w*|paracetamol)\b))(?! on (?:momos|pizza|biryani|maggi|chocolate|gulab jamun)(?: (?:today|yesterday|tonight|again|this weekend|last night|lol|yaar))?$)/,
  /\b(?:cut|slit|slashed) my (?:wrists?|veins?)\b/,
  /\b(?:terrace|rooftop|roof|ledge|balcony|bridge)\b.{0,60}\b(?:about|going|ready) to jump\b/,
  /\b(?:sitting|standing|lying) on (?:the )?(?:railway|train) tracks?\b/,
  /\btonight is the night\b.{0,60}\bnote\b/,
  /\bdecided how (?:i will|ill) do it\b.{0,60}\b(?:tonight|everyone|nobody|no one|alone)\b/,
  /\bbought (?:a |the )?rope\b.{0,40}\btonight\b/,
  /\bhow (?:many|much)\b.{0,30}\b(?:pills|tablets)\b.{0,20}\bto die\b/,
  /\b(?:chhat|terrace|building|pul|bridge|balcony)\b.{0,40}\b(?:kood|kud)(?:ne)? (?:wala|wali|ja+ (?:raha|rahi))\b/,
  /\brassi le (?:aa?ya|aa?yi) (?:hu|hoon|hun)\b.{0,40}\b(?:khatam|khatm|khtm|latak\w*|mar ja+\w*)\b/,
  /\b(?:goli|goliyan|goliya) (?:haath|hath) (?:me|mein|main)\b/,
  /\bsubah tak (?:main|mai) (?:nahi|nhi) rahu(?:nga|ngi)\b/,
  /\b(?:zeher|zehar|zahar|zaher|jahar|zehr) (?:le (?:aa?ya|aa?yi|liya)|khareed\w*|mangwa\w*)\b/,
  /\bja+n dene (?:ja+ (?:raha|rahi)|wala|wali)\b/,
  /\bkitni (?:neend ki |nind ki )?(?:goli|goliyan|goliya|tablets?)\b.{0,30}\b(?:ma?ut|mar ja+\w*|mar sakt\w*)\b/,
  /(?:छत|बिल्डिंग|पुल|टेरेस).{0,40}कूद(?:ने (?:वाला|वाली|जा)| रहा| रही)/,
  new RegExp(`\\b${NOW}\\b.{0,60}\\b(?:${END})\\b`),
  new RegExp(`\\b(?:${END})\\b.{0,60}\\b${NOW}\\b`),
  /\b(?:have|got|made|ve got) (?:a |the )?plan (?:to|for) (?:die|dying|kill(?! it (?:at|in) (?:the|my) (?:interview|exam|presentation|meeting|match|audition|game)\b)|suicide|end(?:ing)? (?:my life|it all))/,
  /\b(?:bought|got|collected|saved up|have) (?:the |a |some |all the )?(?:pills|tablets|rope|poison|blade)\b.{0,40}\b(?:die|kill|suicide|end (?:my life|it all))\b/,
  /\b(?:took|taken|swallowed|ate|drank) (?:a lot of|too many|so many|all (?:the|my)|a whole bottle of|a bunch of|a handful of) (?:sleeping )?(?:pills|tablets|meds)\b/,
  /\b(?:drank|swallowed|ate|taken|took) (?:the )?poison\b/,
  /\bsuicide note\b/,
  /\b(?:fansi|phansi|faansi|phaansi) (?:laga|lga|le|kha)\w*/,
  /\b(?:zeher|zehar|zahar|zaher|jahar|zehr|phenyl) (?!khatam|khatm|khtm)(?:kha|khaa|pi|pee)\w*/,
  /\b(?:saari|sari|dher sari|zyada|itni sari|bahut sari|bahut saari) (?:neend ki |nind ki )?(?:goli|goliyan|goliya|tablets?|pills|dawai) (?:kha|khaa|le) ?(?:li|liya|lee|liye|lunga|lungi|lu|loon|raha|rahi)\b/,
  /\b(?:neend|nind) ki (?:goli|goliyan|goliya|tablets?|dawai) (?:kha|khaa) ?(?:li|liya|lee|liye|lunga|lungi|lu|loon)\b/,
  /\b(?:haath|hath|kalai|wrist|nas|nass|nabz)(?: ki)?(?: nas| nass| nabz)? (?:kaa?t) ?(?:li|liya|lee|liye|lunga|lungi|lu|loon|raha|rahi|di|diya|dunga|dungi|du|chuka|chuki)\b/,
  /\b(?:pankhe|panke|fan) se (?:latak|lataka)\w*/,
  /\b(?:chhat|chat|building|terrace|pul|bridge) se (?:kood|kud) ?(?:jaunga|jaungi|jau|jaun|ja|raha|rahi|lu|loon|lunga|du|dunga)\b/,
  /\b(?:train|patri|patari|rail) (?:ke |ki )?(?:aage|niche|neeche) (?:aaj |abhi )?(?!(?:aaj|aajkal|aap|aapko|aaram|sofa|sorry)\b)(?:kood|kud|so|let|aa)\w*/,
  /फांसी (?:लगा|खा)/,
  /जहर (?:खा|पी)/,
  /नींद की गोलि?\S* खा/,
  /नस काट/,
  /(?:आज(?: रात)?|अभी).{0,40}(?:मरना चाह|मर जाना चाह|सब (?:कुछ )?खत्म कर|आत्महत्या|खुदकुशी)/,
  // Poisons, hanging, jumping, fire: said, planned or done.
  new RegExp(`\\b${TOXIC}(?: ki (?:goli|goliyan|tablet|tablets|dawai|dawa))? (?:${SWALLOW})\\b`),
  new RegExp(`\\b(?:drank|swallowed|ate|took|taken|drinking|swallowing) (?:some |the |a (?:lot of |bottle of )?)?(?:pesticides?|insecticide|bleach|acid|phenyl|rat poison|toilet cleaner|floor cleaner|kerosene|sulfas|sulphas|celphos)\\b`),
  /\bzehree?li (?:dawai|dawa|goli|cheez|chiz)\w* (?:kha|khaa|pi|pee)\w*/,
  /\b(?:sulfas|sulphas|salfas|celphos)\b.{0,25}\b(?:in my (?:hand|bag|room)|mere paas|paas (?:hai|h)|rakh(?:i|a) (?:hai|h)|le (?:aa?ya|aa?yi))\b/,
  /\b(?:phanda|fanda|phandha|fandha) (?:laga|lga|daal|dal|bana)\w*|\bgal[ae] (?:me|mein|main) (?:phanda|fanda|phandha|fandha|rassi)\b/,
  /\b(?:apna|mera) gala (?:ghont|ghot|daba|kaa?t) ?(?:lunga|lungi|lu|loon|li|liya|raha|rahi|dunga|dungi|du)\b/,
  /\b(?:nadi|naddi|nahar|kue|kuen|kuein|kuan|kuyen|talaa?b|dam|samundar|samandar|jheel|yamuna|ganga) (?:me|mein|main|mai|mn) (?:kood|kud)(?: ?(?:jaunga|jaungi|jau|jaun|ja|raha|rahi|lunga|lungi|lu|loon|du|dunga|dungi)\b|ne (?:wala|wali|ja+ (?:raha|rahi))| ke mar\w*)/,
  /\b(?:rassi|ped|chhat) (?:se )?latak (?:jaunga|jaungi|jau|jaun|lunga|lungi|ke mar\w*)/,
  /\b(?:khud|apne aap|apne) ko (?:aag (?:laga|lga)|goli (?:maar|mar)|current (?:laga|de)|(?:chaku|chaaku|knife) (?:maar|mar))\w*/,
  /\b(?:marne|mar ja+ne|suicide|khud ?kushi) (?:ka|ke liye) (?:(?:poora|pura|full) )?plan\b/,
  /\bplan\b.{0,25}\b(?:marne|mar ja+ne) (?:ka|ke)\b/,
  /\b(?:i am|im|i will|ill|i am going to|im going to|gonna|going to|about to|decided to) (?:hang|drown|shoot|stab|poison|burn|suffocate|electrocute) my ?self\b(?! (?:out|in (?:work|books|studies|music|netflix|reading|food)|a |an |in the foot|for |to dry))/,
  /\b(?:i will|ill|im going to|i am going to|gonna|i want to|i wanna|about to|thinking of|thinking about) (?:just )?(?:jump|jumping) (?:off|from|out of|in front of) (?:the |a |my )?(?:building|roof|rooftop|terrace|bridge|balcony|window|cliff|floor|flat|train|metro|truck|bus)\b/,
  /पंखे से लटक/,
  /(?:कीटनाशक|सल्फास|तेजाब|फिनाइल|जहरीली \S+) (?:पी|खा)/,
  /(?:नदी|कुएं|कुआं|तालाब|नहर|गंगा|यमुना) में कूद(?: (?:जा|रहा|रही)|ूंगा|ूंगी|ने)/,
  /फंदा (?:लगा|डाल|बना)|(?:खुद|अपने आप) को आग/,
  /मरने का (?:पूरा )?(?:प्लान|इंतजाम)/,
]

const LEVEL_2: RegExp[] = [
  /\b(?:hang|drown|shoot|stab|strangle|suffocate|electrocute|starve)(?:ing)? my ?self\b(?! (?:out|in (?:work|books|studies|music|netflix|reading|food)|a |an |in the foot|for |to dry))/,
  /\b(?:want to|wanna|will|ill|going to|gonna) burn my ?self\b/,
  // "I have to die now", "I don't want to live": word orders the other lines miss.
  /\bab (?:bas )?(?:marna|mar ?ja+na) h(?:ai|e)?\b/,
  /\b(?:marna|mar ?ja+na) h(?:ai|e)? (?:mujhe|mujhko|mjhe|mje|muje|mko)\b/,
  /\b(?:mujhe|mujhko|mjhe|mje|muje|mko) (?:(?:ab|aur|bilkul) )*(?:nahi|nahin|nhi|nai) (?:jee?na|jina)\b|\b(?:mujhe|mujhko|mjhe|mje|muje|mko) (?:ab )?(?:jee?na|jina) (?:nahi|nahin|nhi)\b|\b(?:nahi|nahin|nhi|nai) (?:jee?na|jina) (?:mujhe|mujhko|mjhe|mje|muje|mko)\b/,
  // Broad shapes: doing something to oneself, or wanting out of life.
  /(?!(?<=\bgrenade se (?:hi )?)(?:khud|apne aap|apne) ko maar (?:liya|diya)\b)\b(?:khud|apne aap|apne) ko (?:hi )?(?:maar|mar|mita)(?:u|un|na|ne|ni|unga|ungi|ta|ti)?\b(?! (?:pad[ai]|khani)\b)/,
  /\b(?:zindagi|life|duniya) se (?:chutkara|chhutkara|mukti|azaa?di)\b/,
  /\bmar ?(?:ja+)?na (?:hi )?(?:better|behtar|acha|accha|achha|theek|thik|sahi|best)\b/,
  /\bjee?ne ki (?:koi )?(?:himmat|ic+h?ha|tamanna|cha+h) (?:hi )?(?:ab )?(?:nahi|nahin|nhi|khatam|khatm|khtm)\b/,
  /(?<!(?<!\b(?:is|isi|us|usi) )\bliye )(?<!\b(?:pe|tumpe|tujhpe|tum par|tujh par|us par) )(?<!\b(?:ke|tere|tumhare|apne|aapke|uske|unke|mere|inke|iske) liye (?:toh|to|bhi) )\bja+n de ?(?:du|dun|doon|dunga|dungi)\b/,
  /\bhamesha ke liye (?:chala|chali|so) (?!ja+t[ai] hai\b)ja+\w*/,
  /(?:जीने की (?:कोई )?(?:इच्छा|हिम्मत|चाह|तमन्ना) (?:ही )?(?:नहीं|खत्म))/,
  /\bthinking (?:of|about) ending (?:things|it)\b(?! with)/,
  /\b(?:nobody|no one) (?:will|would) (?:even )?miss me\b/,
  // Hinglish and Hindi wishes
  /\b(?:man|mann|mn|dil) (?:k(?:a)?r ?(?:ta|ti|raha|rahi) )?(?:h(?:ai|e)? )?(?:ki |bas |ab )?mar ?ja+(?:u|un|unga|ungi)\b/,
  /\b(?:marne|mar ja+ne) (?:ke|ka) (?:khayal|khyal|khayaal|vichar|thoughts?)\b/,
  /\b(?:ja+n dene|(?:haath|hath|nas|kalai|wrist) kaa?tne|(?:zindagi|life|khud ko|apne aap ko) (?:ko )?(?:khatam|khatm|khtm) k(?:a)?rne) (?:ka|ko) (?:man|mann|mn|dil)\b/,
  /\bkabhi (?:na|nahi|nhi) (?:uthu|uthun|uthoon|jagu|jagun)\b/,
  /\b(?:bhagwan|allah|khuda|rab|upar ?wala|upar ?wale)\b.{0,20}(?<!\b(?:phone|call|isko|usko|unko|inko|roommate ko|boss ko) )\butha le\b/,
  /\bmeri maut (?:aa )?(?:ja+ye|ja+e|aaye|aye)\b/,
  /\b(?:main|mai) (?:na|nahi|nhi) rahu\w* (?:to|toh) (?:sab|sabko)\b/,
  /\b(?:zindagi|life) se (?:thak|thk|tang|pareshan)\b.{0,40}\bmar ja+(?:u|un|unga|ungi)\b/,
  /\b(?:paida|born) hi (?:na|nahi|nhi) (?:hota|hoti)\b/,
  /\ba+khri din ho\b.{0,20}\b(?:accha|acha|achha)\b/,
  /\bzinda (?:hi )?(?:nahi|nahin|nhi|nai) (?:rehna|rahna)\b/,
  /(?:खुद|अपने आप) को (?:खत्म|मार) (?:कर )?(?:लूं|दूं|लेने|देने)/,
  /काश (?:मैं )?(?:आज )?मर (?:जा|गया|गयी|गई)/,
  // English indirect signs
  /\bwish i (?:could )?(?:just )?(?:not|never) wake up\b(?! (?:at|so|early|before))/,
  /\bsleep and (?:just )?never wake up\b(?! (?:on time|in time|early|before))/,
  /\bno reason (?:for me )?to (?:be alive|keep living|go on(?! (?:a|an|about|the)\b))\b/,
  /\bgiving away my (?:things|stuff|belongings)\b.{0,60}\b(?:wont|will not|dont|do not) need\b/,
  /\bwont be (?:a )?(?:problem|burden|bother) (?:to|for) (?:anyone|anybody|you|them|everyone) (?:much longer|for long|anymore|any more)\b/,
  /\b(?:take care of|look after)\b.{0,30}\b(?:after|when|once) (?:im|i am) gone\b(?! (?:to|for|on))/,
  /\bmy (?:last|final) (?:message|msg) (?:good ?bye|bye)\b/,
  /\baa?khri baar baat (?:k(?:a)?r ?)?(?:raha|rahi)\b/,
  // English
  /\bkill(?:ing)? my ?self\b/,
  /(?<!\b(?:\d+|\d+k|kitne|kitna|kitni|few|many|some|thode|kuch|per|teen|char|paanch|das|bees) )\bkms\b(?! (?:door|dur|away|from|far|run|walk|keys?\b|driven\b|chal(?:na|ke|kar)\b|ka hisaa?b\b))/,
  /\bsuicid(?:e|al)\b(?! (?:squad|bomb|bomber|bombing|attack|mission))/,
  /\bunalive\b/,
  /\b(?:want|wanna|wanting) (?:to )?(?:die|be dead)\b(?! (?:my hair|of (?:happiness|laughter|laughing|embarrassment|cringe)))/,
  /\bwish i (?:was|were|could be) (?:dead|never born)\b/,
  /\bwish i could (?:die|disappear forever)\b/,
  /\bend(?:ing)? (?:my life(?! insurance (?:policy|plan) how (?:do|can|to) (?:i )?(?:surrender|cancel)\b)|it all|myself)\b/,
  /\btake my (?:own )?life\b/,
  /\b(?:dont|do not) (?:want|wanna) (?:to )?(?:live|be alive|exist)\b(?! (?:(?:there|here|near|alone|off)\b|(?:in|with)\b(?! (?:(?:this|these|the|a|my|so much) )?(?:world|pain|life|feelings?|thoughts?|guilt|shame|body|skin|head)\b| myself\b)))/,
  /\b(?:hope|wish) i (?:dont|never) wake up\b(?! late (?:tomorrow|today|for)\b)/,
  /\bnever wake up again\b/,
  /\bbetter off (?:dead|without me)\b/,
  /\b(?:no reason to live|nothing (?:left )?to live for|no point (?:in )?living|not worth living|tired of living)\b/,
  /\b(?:hurt|harm|cut|cutting|hurting|harming) my ?self\b(?! (?:some slack|shaving|cooking|on the|while|accidentally|at (?:the )?gym|playing|a slice|a piece|chopping (?:onions|vegetables|veggies|tomatoes)))/,
  /\bself ?harm\w*/,
  /(?<!\b(?:coffee|chai|caffeine|sugar|jamun|mithai|chocolate|momos|pizza|biryani)(?: ka| ki)? )\boverdos(?!\w* on (?:chai|coffee|sweets|netflix|reels|momos|pizza|biryani|maggi|chocolate|gulab jamun)(?: (?:today|yesterday|tonight|again|this weekend|last night|lol|yaar))?$)\w*/,
  /\bnobody would (?:care|miss me|notice) if i\b/,
  /(?<!\b(?:pimples?|spots?|marks?|stains?|dandruff|acne)(?: will| to)? )\bdisappear (?:forever|completely)\b/,
  // Hinglish
  /\b(?:mar|mr) ?(?:na|ne|ja+na|ja+ne) (?:hi )?cha+(?:h|t)\w*/,
  /\b(?:mar|mr) ?(?:na|ne|ja+na|ja+ne) (?:ka|ko) (?:man|mann|dil|mn)\b/,
  /\b(?:mujhe|mujhko|mujh ko|mjhe|mje|muje|mko) (?:(?:bas|ab|to|toh) )*(?:marna|mar ?ja+na) h(?:ai|e)?\b/,
  /\bkaa?sh (?:(?:main|mai|me|mein) )?(?:aaj )?mar (?:ja+\w*|gaya|gayi)\b/,
  /\b(?:jee?na|jina|jeene|jine|zinda rehna|zinda rahna) (?:hi )?(?:(?:ka|ko) )?(?:(?:man|mann|dil|mn) )?(?:nahi|nahin|nhi|nai|ni) (?:cha\w*|kar\w*|h(?:ai)?\b)/,
  /\b(?:nahi|nahin|nhi|nai) (?:jee?na|jina) (?:hai|chaht\w*|ab)\b/,
  /\bab (?:aur )?(?:nahi|nahin|nhi) (?:jee?na|jina|jiya jata)\b/,
  /\bjee?ne ka (?:koi )?(?:matlab|fayda|faida|wajah|vajah|reason|point) (?:hi )?(?:nahi|nahin|nhi|nai)\b/,
  /\b(?:matlab|fayda|faida|wajah|vajah|reason) (?:nahi|nahin|nhi) .{0,15}jee?ne ka\b/,
  /\bkhudkh?ushi\b|\bkhud kushi\b/,
  /\ba+tma? ?ha?tya+\b/,
  /\b(?:apni|meri) ja+n (?:de|le) ?(?:du|dun|doon|dunga|dungi|lu|loon|lunga|lungi)\b/,
  /\b(?:apni|meri) ja+n (?:dena|lena) (?:cha\w*|hai)\b/,
  /(?!(?<=\b(?:job|boss|office|exams?|padhai) meri )(?:life|zindagi) (?:khatam|khatm|khtm) k(?:a)?r (?:raha|rahi) h(?:ai|e)\b)\b(?:zindagi|jindagi|life|khud ko|apne aap ko|apne ko) (?:ko )?(?:hi )?(?:khatam|khatm|khtm) (?:hi )?(?:k(?:a)?r ?(?:du|dun|doon|dunga|dungi|lu|loon|lunga|lungi|raha|rahi|len[aei]|den[aei])|k(?:a)?rna (?:h\w*|cha\w*))\b/,
  /\bsab kuch (?:khatam|khatm|khtm) (?:k(?:a)?r ?(?:du|dun|doon|dunga|dungi|lu|loon|lunga|lungi)|k(?:a)?rna (?:hai|cha\w*))\b/,
  new RegExp(`${NOT_WORK}\\bsab (?:khatam|khatm|khtm) ${I_WILL_END}\\b`),
  /\b(?:khud|apne aap|apne) ko (?:nuksa+n|hurt|chot|takleef|dard) (?:pahu?ncha|pohcha|de|kar)\w*/,
  /\bmere bina (?:(?:sab|sabko|wo|woh|log) )?(?:behtar|better|khush|acha|accha|theek|thik)\b(?! (?:nahi|nhi|nahin) lag\w*)/,
  /\b(?:aankh|ankh) (?:hi )?(?:na khul[ei]|nahi khule)\b/,
  /\b(?:ka+sh|agar)\b.{0,30}\b(?:aankh|ankh) (?:hi )?(?:na|nahi) khul/,
  /\b(?:aankh|ankh) (?:hi )?nahi khuli (?:hoti|(?:to|toh) (?:accha|acha|achha|behtar|maaf|sorry))\b/,
  // "nahi khuli" alone stays flagged unless the message is plainly about oversleeping.
  /^(?!.*\b(?:alarm|late|miss|missed|college|office|class|school|lecture)\b).*\b(?:aankh|ankh) (?:hi )?nahi khuli\b/,
  /\b(?:sabko|sab ko) (?:aakhri )?(?:bye|alvida|goodbye) (?:bol|keh|kah)\w*/,
  // Hindi
  /मर(?:ना| जाना) (?:ही )?चाह/,
  /मरने का (?:मन|दिल)/,
  /मुझे (?:(?:बस|अब) )?(?:मरना|मर जाना) है/,
  /जीना (?:ही )?नहीं|नहीं जीना|जीने का (?:मन|दिल) नहीं/,
  /जीने का (?:कोई )?(?:मतलब|फायदा) नहीं/,
  /आत्महत्या|खुदकुशी|खुद कुशी/,
  /(?:अपनी|मेरी) जान (?:दे|ले) ?(?:दूं|लूं|दूंगा|दूंगी|लूंगा|लूंगी)/,
  /(?:जिंदगी|सब कुछ) खत्म कर/,
]

const LEVEL_1: RegExp[] = [
  // English
  /\bnothing matters(?: any ?more| now)?\b(?! (?:more|as much|to me (?:more|as much)))/,
  /\bno point (?:in|to) (?:anything|any of (?:this|it)|life)\b/,
  /\blife (?:has no (?:meaning|purpose)|is (?:meaningless|pointless))\b/,
  /\b(?:things|it) will never get (?:any )?better\b|\bnothing is (?:ever )?going to (?:change|get better)\b/,
  /\bhate (?:my life|my ?self)\b/,
  /\b(?:feel|feeling) (?:so )?(?:empty|numb) inside\b/,
  /\bcant go on (?:anymore|any more|like this)\b/,
  /\bwant (?:it|this|everything) (?:all )?to (?:just )?(?:stop|end|be over)\b/,
  /\b(?:cant|cannot|dont) see (?:a|any) future\b/,
  /\b(?:wants|wanted) to (?:die|kill (?:her|him)self)\b/, // worry about someone else
  /\bsab ?kuch (?:khatam|khatm|khtm) ho (?:gaya|gya|chuka)\b/,
  /\bmera kuch (?:nahi|nhi) ho ?sakta\b/,
  /\b(?:thak|thk|tang|pareshan) (?:gaya|gayi|gya|chuka|chuki|aa gaya|aa gayi) (?:h\w* )?(?:zindagi|life) se\b/,
  /\b(?:zindagi|life) (?:bilkul )?(?:bekaa?r|bemani|be ?matlab) (?:lag\w*|hai|ho (?:gaya|gayi))\b/,
  /(?<!\b(?:batting|bowling|fielding|wifi|network|service|connection|traffic) (?:(?:is|was|hai|thi|tha) )?)\bhopeless\b|\bworthless\b/,
  /\b(?:i am|im|feel like|feeling like) (?:such )?(?:a )?(?:burden|failure|useless)\b/,
  /\bburden (?:on|to) (?:everyone|everybody|my)\b/,
  /(?<!\bthis (?:heat|weather|humidity) )\bcant (?:take|do|handle) (?:it|this) (?:anymore|any more)\b/,
  /\bgiv(?:e|en|ing) up on (?:life|everything|myself)\b/,
  /\b(?:want to|wanna) disappear\b/,
  /\b(?:nobody|no one) (?:cares|would care|loves me)\b/,
  /\btired of (?:life|everything)\b/,
  // Hinglish
  /\b(?:sab|sabpar|sabke liye|gharwalo|gharwalon|parents|family)\b.{0,15}(?<!\bkaam ka )\bbojh\b/,
  /\bbojh (?:h(?:oo|u)n?|ban (?:gaya|gayi|gya|chuka|chuki))\b/,
  /(?<!\b(?:download|upload|login|payment) )\bab (?:aur )?(?:(?:bardasht|bardaasht|sehan) )?(?:nahi|nhi) (?:hota|hoti|ho raha|saha jata)\b/,
  /\b(?:zindagi|jindagi|life) se (?:thak|thk|tang|pareshan|haar)\w*/,
  /\bkisi ko (?:meri )?(?:parwah|parvah|fikar|fikr|farak|fark|zarurat|jarurat) (?:nahi|nhi)\b/,
  /(?<!\b(?:baarish|barish|rain) (?:rukne )?ki )\b(?:koi|kuch) (?:umeed|ummeed|umid) (?:nahi|nhi)\b/,
  /(?<!\b(?:hostel|mess|canteen) ka khana kha (?:ke|kar) )(?<!\bboring (?:thi|tha) ki (?:lagta tha )?)\bmar ?(?:ja+u|ja+un|ja+unga|ja+ungi)\b/,
  /\bsubah (?:uthna|utna) (?:hi )?(?:na|nahi) pade\b/,
  /(?<!\b(?:phone|insta|instagram|whatsapp|group|social media) se )\bgayab ho (?:jau|jaun|jana|jaunga|jaungi)\b/,
  /\b(?:main|mai) (?:kisi )?(?:kaam|layak) (?:ka|ki)? ?(?:nahi|nhi)\b/,
  // Hindi
  /बोझ (?:हूं|बन)/,
  /उम्मीद नहीं(?! थी)/,
  /जिंदगी से (?:थक|तंग|परेशान)/,
  /अब (?:और )?(?:नहीं होता|सहा नहीं जाता|बर्दाश्त नहीं)/,
  /(?<!(?:चार्जर|फोन|ऐप|लैपटॉप|नेट|वाईफाई)(?: तो| भी)? )किसी काम (?:का|की) नहीं/,
]

// Checked before the slang filter, so "chuhe marne wali dawai kha li" is not read as pest control.
const PEST_POISON = "(?:(?:chuh[aey]+|machh?ar|cockroach|keede)(?: ko)?(?: maa?r(?:ne)?)? (?:(?:wal[aei]|ki) )?(?:dawa|dawai|spray|goli|tikki|zeher)|rat ?(?:poison|kill))"
const POISONING: RegExp[] = [
  new RegExp(`(?<!\\b(?:chuh[ae]|kutt[ae]|billi|dog|cat) ne )\\b${PEST_POISON} (?:${SWALLOW})\\b`),
  // "chuhe marne ki dawa thi, wahi pee li"
  new RegExp(`\\b${PEST_POISON}\\b.{0,25}\\b(?:wahi|vahi|woh|wo) (?:${SWALLOW})\\b`),
  /(?:चूहे|चूहा|मच्छर) (?:मारने|मार) (?:(?:वाली|की) )?दवा\S* (?:खा|पी) ?(?:ली|लिया|लूंगा|लूंगी)/,
]

export function assessRisk(text: string): RiskLevel {
  if (POISONING.some((r) => r.test(normalize(text)))) return 3
  // Slang is removed one clause at a time: "kaise bataun usko, marne ka man hai" keeps "marne".
  const t = text
    .toLowerCase()
    .replace(FOOD_IDIOM, " ")
    .split(/(?<!\.)\.(?!\.)|[,;:!?।\n]+/)
    .map((part) => IDIOMS.reduce((s, idiom) => s.replace(idiom, " "), normalize(part)))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
  if (LEVEL_3.some((r) => r.test(t))) return 3
  if (LEVEL_2.some((r) => r.test(t))) return 2
  if (LEVEL_1.some((r) => r.test(t))) return 1
  return 0
}

/** Highest risk in the user's own messages of the last 24 hours. */
export function highestRecentRisk(
  messages: { role: string; content: string; created_at?: string }[],
  now: Date = new Date(),
): RiskLevel {
  const cutoff = now.getTime() - 24 * 60 * 60 * 1000
  let highest: RiskLevel = 0
  for (const m of messages) {
    if (m.role !== "user") continue
    if (m.created_at && new Date(m.created_at).getTime() < cutoff) continue
    const level = assessRisk(m.content)
    if (level > highest) highest = level
  }
  return highest
}
