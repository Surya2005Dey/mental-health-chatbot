import { redirect } from "next/navigation"
import { ChatInterface } from "@/components/chat/ChatInterface"
import { Sidebar } from "@/components/layout/Sidebar"
import { AgeGate } from "@/components/safety/age-gate"
import { highestRecentRisk } from "@/lib/safety/risk"
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { SHOW_AI_HELPER } from "@/utils/constants"

// The AI helper. It is switched off unless SHOW_AI_HELPER is true in utils/constants.ts.
export default async function AiChatPage() {
  if (!SHOW_AI_HELPER) redirect("/chat")

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  if (!user.user_metadata?.adult_confirmed_at) {
    return (
      <Sidebar user={user}>
        <AgeGate />
      </Sidebar>
    )
  }

  // The newest 50 messages, shown oldest first.
  const { data } = await supabase
    .from("chat_messages")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50)
  const history = (data ?? []).reverse()

  return (
    <Sidebar user={user}>
      <ChatInterface
        initialMessages={history}
        initialRisk={highestRecentRisk(history)}
        initialSwearing={user.user_metadata?.swearing === true}
      />
    </Sidebar>
  )
}
