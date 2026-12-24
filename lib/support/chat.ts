// Shared types and helpers for the real-person chat (see scripts/003-human-chat.sql).

export interface SupportChat {
  id: string
  user_id: string
  listener_id: string | null
  listener_name: string | null
  status: "waiting" | "active" | "closed"
  created_at: string
  closed_at: string | null
}

export interface SupportMessage {
  id: string
  chat_id: string
  sender_id: string | null
  sender_role: "user" | "listener"
  content: string
  created_at: string
}

/** A request that hangs must not freeze the screen. Works on older phones too. */
export function timeoutSignal(milliseconds = 10_000): AbortSignal {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), milliseconds)
  return controller.signal
}

/** True when the SQL script has not been run yet. */
export function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01"
}

/** An id made here, so sending the same message again cannot create a second copy. */
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  // Plain-http addresses on a local network have no randomUUID.
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16),
  )
}

/** Old and new messages together, oldest first, each one once. */
export function mergeMessages(current: SupportMessage[], incoming: SupportMessage[]): SupportMessage[] {
  if (incoming.length === 0) return current
  const byId = new Map(current.map((m) => [m.id, m]))
  let added = false
  for (const message of incoming) {
    if (!byId.has(message.id)) {
      byId.set(message.id, message)
      added = true
    }
  }
  if (!added) return current
  return [...byId.values()].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
}

/** When the person started waiting for the answer they have not had yet, or null. */
export function unansweredSince(messages: SupportMessage[]): string | null {
  let since: string | null = null
  for (let i = messages.length - 1; i >= 0 && messages[i].sender_role === "user"; i--) since = messages[i].created_at
  return since
}

/** The shape the risk check expects. */
export function asRiskInput(messages: SupportMessage[]) {
  return messages.map((m) => ({
    role: m.sender_role === "user" ? "user" : "assistant",
    content: m.content,
    created_at: m.created_at,
  }))
}
