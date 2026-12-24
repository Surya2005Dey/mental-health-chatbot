import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { MoodTracker } from "@/components/mood/mood-tracker"
import type { MoodEntry } from "@/lib/types"

export default async function MoodPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const now = new Date()

  // Get mood entries from the last 30 days
  const thirtyDaysAgo = new Date(now)
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const { data: moodEntries, error } = await supabase
    .from("mood_entries")
    .select("*")
    .eq("user_id", user.id)
    .gte("created_at", thirtyDaysAgo.toISOString())
    .order("created_at", { ascending: false })

  // A failed query must not look like lost data: app/error.tsx explains and offers a retry.
  if (error) throw new Error(`Could not load mood entries: ${error.message}`)

  return (
    <Sidebar user={user}>
      <MoodTracker moodEntries={(moodEntries as MoodEntry[]) || []} userId={user.id} now={now.toISOString()} />
    </Sidebar>
  )
}
