import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { SelfCarePage } from "@/components/self-care/self-care-page"
import type { MoodEntry, SelfCareSuggestion } from "@/lib/types"

export default async function SelfCareRoute() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Get recent mood entries to determine suggestions
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const { data: moodEntries, error: moodError } = await supabase
    .from("mood_entries")
    .select("*")
    .eq("user_id", user.id)
    .gte("created_at", sevenDaysAgo.toISOString())
    .order("created_at", { ascending: false })

  // Get all self-care suggestions
  const { data: suggestions, error: suggestionError } = await supabase.from("self_care_suggestions").select("*")

  // A failed query must not look like lost data: app/error.tsx explains and offers a retry.
  const failed = moodError ?? suggestionError
  if (failed) throw new Error(`Could not load self-care ideas: ${failed.message}`)

  return (
    <Sidebar user={user}>
      <SelfCarePage
        moodEntries={(moodEntries as MoodEntry[]) || []}
        suggestions={(suggestions as SelfCareSuggestion[]) || []}
        userId={user.id}
      />
    </Sidebar>
  )
}
