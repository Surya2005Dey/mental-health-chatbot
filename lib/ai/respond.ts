// Decides what the AI helper answers. No database or network code here, so it can be tested.

import { crisisReply, detectLanguage, fallbackReply, gentleReply } from "../safety/replies.ts"
import { assessRisk, highestRecentRisk, type RiskLevel } from "../safety/risk.ts"
import { findPutDown } from "../safety/tone.ts"
import { buildSystemPrompt } from "./prompt.ts"

export interface ChatTurn {
  role: "user" | "assistant"
  content: string
  created_at?: string
}

export type Generate = (systemPrompt: string, turns: ChatTurn[]) => Promise<string>

/** Thrown when the model's safety filters block an answer. */
export class BlockedError extends Error {}

export interface Reply {
  text: string
  risk: RiskLevel
  /** "fallback" means the AI did not answer; do not store it as a reply. */
  source: "fixed" | "model" | "fallback"
}

export async function buildReply({
  message,
  history,
  swearing,
  generate,
  now = new Date(),
}: {
  message: string
  history: ChatTurn[]
  swearing: boolean
  generate: Generate
  now?: Date
}): Promise<Reply> {
  const current = assessRisk(message)
  const earlier = highestRecentRisk(history, now)
  const risk = Math.max(current, earlier) as RiskLevel
  const lang = detectLanguage(message)

  // Danger in this message: answer without the AI, so it works even when the AI is down.
  if (current >= 2) {
    return { text: crisisReply(current as 2 | 3, lang, earlier >= 2), risk, source: "fixed" }
  }

  try {
    const system = buildSystemPrompt({ swearing, risk })
    const text = (await generate(system, [...history, { role: "user", content: message }])).trim()
    if (!text) return { text: fallbackReply(risk > 0, lang), risk, source: "fallback" }
    if (findPutDown(text)) return { text: gentleReply(lang), risk, source: "fixed" }
    return { text, risk, source: "model" }
  } catch (error) {
    if (error instanceof BlockedError) {
      return { text: fallbackReply(true, lang), risk: Math.max(risk, 1) as RiskLevel, source: "fallback" }
    }
    return { text: fallbackReply(risk > 0, lang), risk, source: "fallback" }
  }
}
