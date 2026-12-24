import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { ListenerConsole } from "@/components/support/listener-console"
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { isMissingTable } from "@/lib/support/chat"

export default async function ListenerPage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // The database rules enforce this too; this only chooses what to show.
  const { data: listener, error } = await supabase
    .from("listeners")
    .select("is_active")
    .eq("user_id", user.id)
    .maybeSingle()

  return (
    <Sidebar user={user}>
      {listener?.is_active ? (
        <ListenerConsole userId={user.id} />
      ) : (
        <p className="text-muted-foreground">
          {isMissingTable(error)
            ? "Run scripts/003-human-chat.sql in the Supabase SQL editor to set up the real-person chat."
            : "This page is only for listeners."}
        </p>
      )}
    </Sidebar>
  )
}
