import { BlockedError, type ChatTurn, type Generate } from "./respond.ts"

// Current models as of December 2026: https://aistudio.google.com/docs/deprecations
export const CHAT_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]

const SAFETY_SETTINGS = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
]

/** Gemini wants turns that start with the user and alternate. */
export function toContents(turns: ChatTurn[]) {
  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = []
  for (const turn of turns) {
    const role = turn.role === "assistant" ? "model" : "user"
    const last = contents[contents.length - 1]
    if (last?.role === role) last.parts.push({ text: turn.content })
    else if (last || role === "user") contents.push({ role, parts: [{ text: turn.content }] })
  }
  return contents
}

export function makeGeminiGenerate(apiKey: string, fetchImpl: typeof fetch = fetch): Generate {
  return async (systemPrompt, turns) => {
    let failure = "no model tried"
    for (const model of CHAT_MODELS) {
      let response: Response
      try {
        response = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          // The key goes in a header, not in the URL, so it does not end up in logs.
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: toContents(turns),
            generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
            safetySettings: SAFETY_SETTINGS,
          }),
          signal: AbortSignal.timeout(12_000),
        })
      } catch {
        failure = `${model}: network error or timeout`
        continue
      }

      if (!response.ok) {
        failure = `${model}: HTTP ${response.status}`
        continue
      }

      const data = await response.json()
      const candidate = data.candidates?.[0]
      if (data.promptFeedback?.blockReason || candidate?.finishReason === "SAFETY") {
        throw new BlockedError("blocked by safety filters")
      }
      const parts: { text?: string; thought?: boolean }[] = candidate?.content?.parts ?? []
      return parts
        .filter((part) => !part.thought)
        .map((part) => part.text ?? "")
        .join("")
    }
    // Only the model name and status are logged, never message text.
    console.error("AI reply failed:", failure)
    throw new Error(failure)
  }
}
