import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Only ever your own entries: the ID comes from the session, not the request.
  const userId = user.id

  // Get mood entries from the last 5 days
  const fiveDaysAgo = new Date()
  fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5)

  const { data: moodEntries } = await supabase
    .from("mood_entries")
    .select("mood_score, created_at")
    .eq("user_id", userId)
    .gte("created_at", fiveDaysAgo.toISOString())
    .order("created_at", { ascending: false })

  if (!moodEntries || moodEntries.length < 3) {
    return NextResponse.json({ alert: false })
  }

  // Check if average mood is consistently low (below 2.5)
  const avgMood = moodEntries.reduce((sum, e) => sum + e.mood_score, 0) / moodEntries.length
  const lowMoodCount = moodEntries.filter((e) => e.mood_score <= 2).length

  if (avgMood < 2.5 && lowMoodCount >= 3) {
    // Check if we've already sent an alert recently
    const oneDayAgo = new Date()
    oneDayAgo.setDate(oneDayAgo.getDate() - 1)

    const { data: recentAlerts } = await supabase
      .from("user_alerts")
      .select("id")
      .eq("user_id", userId)
      .eq("alert_type", "Mood Check-in")
      .gte("created_at", oneDayAgo.toISOString())

    if (!recentAlerts || recentAlerts.length === 0) {
      // Create a gentle alert
      await supabase.from("user_alerts").insert({
        user_id: userId,
        alert_type: "Mood Check-in",
        message:
          "We've noticed your mood has been lower lately. It's okay to not be okay. You can write to a listener in Chat, talk to someone you trust, or try a self-care idea. If it feels like too much, call Tele-MANAS on 14416 (free, 24x7).",
      })

      return NextResponse.json({ alert: true, message: "Alert created" })
    }
  }

  return NextResponse.json({ alert: false })
}
