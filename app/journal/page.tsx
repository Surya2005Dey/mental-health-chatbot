import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { JournalEditor } from "@/components/journal/JournalEditor"
import type { JournalEntry } from "@/utils/constants"

export default async function JournalRoute() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data: journalEntries, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  // A failed query must not look like an empty journal: app/error.tsx explains and offers a retry.
  if (error) throw new Error(`Could not load the journal: ${error.message}`)

  return (
    <Sidebar user={user}>
      <JournalEditor journalEntries={(journalEntries as JournalEntry[]) || []} userId={user.id} />
    </Sidebar>
  )
}
