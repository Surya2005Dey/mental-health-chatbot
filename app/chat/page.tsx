import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { AgeGate } from "@/components/safety/age-gate"
import { UserChat } from "@/components/support/user-chat"
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"

// Chat with a real person.
export default async function ChatPage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  return (
    <Sidebar user={user}>
      {user.user_metadata?.adult_confirmed_at ? <UserChat userId={user.id} /> : <AgeGate />}
    </Sidebar>
  )
}
