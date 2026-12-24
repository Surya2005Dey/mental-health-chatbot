"use client"

import type React from "react"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import type { MoodEntry, MoodLabel } from "@/lib/types"
import { MOOD_CONFIG } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MoodChart } from "@/components/dashboard/MoodChart"
import { Loader2, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDate, isToday } from "@/utils/formatDate"

interface MoodTrackerProps {
  moodEntries: MoodEntry[]
  userId: string
  // The server's time, so "today" is the same on the server and in the browser.
  now: string
}

export function MoodTracker({ moodEntries, userId, now }: MoodTrackerProps) {
  const [selectedMood, setSelectedMood] = useState<MoodLabel | null>(null)
  const [notes, setNotes] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMood) return

    setIsLoading(true)
    setSaveFailed(false)
    setSuccess(false)

    try {
      const supabase = createClient()
      const { error } = await supabase.from("mood_entries").insert({
        user_id: userId,
        mood_score: MOOD_CONFIG[selectedMood].score,
        mood_label: selectedMood,
        detected_emotions: [],
        notes: notes || null,
        source: "manual",
      })

      if (error) throw error

      // After a run of hard days this leaves a kind note on the dashboard. The mood is
      // already saved, so a failure here is not worth telling the person about.
      fetch("/api/check-mood-alerts", { method: "POST" }).catch(() => {})

      setSuccess(true)
      setSelectedMood(null)
      setNotes("")
      router.refresh()

      setTimeout(() => setSuccess(false), 3000)
    } catch (error) {
      console.error("Error logging mood:", error)
      setSaveFailed(true)
    } finally {
      setIsLoading(false)
    }
  }

  // Get today's entries
  const todayEntries = moodEntries.filter((e) => isToday(e.created_at, now))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Mood Tracker</h1>
        <p className="text-muted-foreground mt-1">Track and understand your emotional patterns</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Log Mood */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>How are you feeling?</CardTitle>
            <CardDescription>Select your current mood and add optional notes</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex justify-center gap-3 flex-wrap">
                {(Object.entries(MOOD_CONFIG) as [MoodLabel, (typeof MOOD_CONFIG)[MoodLabel]][]).map(
                  ([key, config]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedMood(key)}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                        selectedMood === key
                          ? "border-primary bg-primary/10"
                          : "border-transparent bg-accent/50 hover:bg-accent",
                      )}
                    >
                      <span className="text-3xl">{config.emoji}</span>
                      <span className="text-xs font-medium text-foreground">{config.label}</span>
                    </button>
                  ),
                )}
              </div>

              <div>
                <Textarea
                  placeholder="Add notes about how you're feeling (optional)..."
                  value={notes}
                  maxLength={5000}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[100px] bg-background"
                />
              </div>

              {saveFailed && (
                <p role="alert" className="text-sm text-destructive">
                  We couldn&apos;t save your mood just now. Your choice and note are still here, so you can try again.
                </p>
              )}

              <Button type="submit" className="w-full" disabled={!selectedMood || isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging...
                  </>
                ) : success ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Mood Logged!
                  </>
                ) : (
                  "Log Mood"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Today's Entries */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Today&apos;s Entries</CardTitle>
            <CardDescription>Your mood logs from today</CardDescription>
          </CardHeader>
          <CardContent>
            {todayEntries.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground text-sm">No mood entries logged today yet.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {todayEntries.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg bg-accent/50">
                    <span className="text-2xl">{MOOD_CONFIG[entry.mood_label].emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-sm text-foreground">{MOOD_CONFIG[entry.mood_label].label}</p>
                        <span className="text-xs text-muted-foreground">{formatDate(entry.created_at, "time")}</span>
                      </div>
                      {entry.notes && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{entry.notes}</p>}
                      {entry.source === "chat" && (
                        <span className="inline-block mt-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                          From chat
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mood Chart */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>30-Day Mood Trends</CardTitle>
          <CardDescription>Visualize your emotional patterns over time</CardDescription>
        </CardHeader>
        <CardContent>
          <MoodChart moodEntries={moodEntries} />
        </CardContent>
      </Card>

      {/* Recent History */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Recent History</CardTitle>
          <CardDescription>Your mood entries from the past 30 days</CardDescription>
        </CardHeader>
        <CardContent>
          {moodEntries.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground text-sm">No mood history yet. Start logging to see your patterns!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {moodEntries.map((entry) => (
                <div key={entry.id} className="flex items-center gap-3 p-3 rounded-lg bg-accent/30">
                  <span className="text-xl">{MOOD_CONFIG[entry.mood_label].emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground">{MOOD_CONFIG[entry.mood_label].label}</p>
                    {entry.notes && <p className="text-xs text-muted-foreground truncate">{entry.notes}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">{formatDate(entry.created_at, "short")}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(entry.created_at, "time")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
