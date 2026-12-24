import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { DashboardOverview } from "@/components/dashboard/DashboardOverview"
import type { MoodEntry, JournalEntry, UserAlert } from "@/utils/constants"
import { calculateMoodStreak } from "@/utils/moodHelpers"

// The streak can be much longer than the 30 days shown in the charts, so it reads the whole
// history, but only the two columns it needs.
async function getStreakEntries(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>, userId: string) {
  const entries: Pick<MoodEntry, "mood_score" | "created_at">[] = []
  let total = 0

  // Supabase returns a limited number of rows per request (1000 by default), so keep asking.
  do {
    const { data, count, error } = await supabase
      .from("mood_entries")
      .select("mood_score, created_at", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(entries.length, entries.length + 999)

    if (error) throw new Error(`Could not load the mood streak: ${error.message}`)
    if (!data?.length) break

    entries.push(...data)
    total = count ?? 0
  } while (entries.length < total)

  return entries
}

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient()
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

  const [moods, journals, journalTotal, alerts, streakEntries] = await Promise.all([
    supabase
      .from("mood_entries")
      .select("*")
      .eq("user_id", user.id)
      .gte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: true }),
    // Get recent journal entries
    supabase
      .from("journal_entries")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    // Count every journal entry without downloading them
    supabase.from("journal_entries").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    // Get unread alerts
    supabase
      .from("user_alerts")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_read", false)
      .order("created_at", { ascending: false })
      .limit(5),
    getStreakEntries(supabase, user.id),
  ])

  // A failed query must not look like lost data: app/error.tsx explains and offers a retry.
  const failed = moods.error ?? journals.error ?? journalTotal.error ?? alerts.error
  if (failed) throw new Error(`Could not load the dashboard: ${failed.message}`)

  return (
    <Sidebar user={user}>
      <DashboardOverview
        moodEntries={(moods.data as MoodEntry[]) || []}
        journalEntries={(journals.data as JournalEntry[]) || []}
        journalCount={journalTotal.count ?? 0}
        streak={calculateMoodStreak(streakEntries, now)}
        alerts={(alerts.data as UserAlert[]) || []}
        displayName={user.user_metadata?.display_name || user.email?.split("@")[0] || "User"}
        now={now.toISOString()}
      />
    </Sidebar>
  )
}
