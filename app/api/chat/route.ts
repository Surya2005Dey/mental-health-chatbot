// AI helper. Only signed-in adults can use it.
// Message text is never written to server logs.

import { makeGeminiGenerate } from "@/lib/ai/gemini"
import { buildReply, type ChatTurn } from "@/lib/ai/respond"
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { SHOW_AI_HELPER } from "@/utils/constants"

export const runtime = "edge"
export const maxDuration = 30

const MAX_MESSAGE_CHARS = 2000
const HISTORY_LIMIT = 20

export async function POST(req: Request) {
  // Off means off: every call here costs money and sends text to Google.
  if (!SHOW_AI_HELPER) return new Response("The AI helper is switched off.", { status: 404 })

  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return new Response("Please log in.", { status: 401 })
    if (!user.user_metadata?.adult_confirmed_at) return new Response("Please confirm your age.", { status: 403 })

    const body = await req.json().catch(() => null)
    const message = typeof body?.message === "string" ? body.message.trim() : ""
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return new Response("Invalid message.", { status: 400 })
    }

    // History comes from the database. The browser cannot rewrite what was said.
    const { data: rows } = await supabase
      .from("chat_messages")
      .select("role, content, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT)
    // Old rows are cut to the same length as a new message, so history cannot run up the bill.
    const history = ((rows ?? []) as ChatTurn[])
      .reverse()
      .map((turn) => ({ ...turn, content: turn.content.slice(0, MAX_MESSAGE_CHARS) }))

    const { error: saveError } = await supabase
      .from("chat_messages")
      .insert({ user_id: user.id, role: "user", content: message })
    if (saveError) console.error("Could not save a chat message:", saveError.code)

    const reply = await buildReply({
      message,
      history,
      swearing: user.user_metadata?.swearing === true,
      generate: makeGeminiGenerate(process.env.GEMINI_API_KEY ?? ""),
    })

    if (reply.source !== "fallback") {
      const { error } = await supabase
        .from("chat_messages")
        .insert({ user_id: user.id, role: "assistant", content: reply.text })
      if (error) console.error("Could not save a chat reply:", error.code)
    }

    return new Response(reply.text, {
      // A failed reply with no risk is an error. With risk, the helpline text is a real answer.
      status: reply.source === "fallback" && reply.risk === 0 ? 503 : 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Risk-Level": String(reply.risk),
      },
    })
  } catch (error) {
    console.error("Chat API error:", error instanceof Error ? error.name : "unknown")
    return new Response("Internal server error", { status: 500 })
  }
}
