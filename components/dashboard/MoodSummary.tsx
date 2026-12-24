"use client"

import type { MoodEntry } from "@/utils/constants"
import { Card, CardContent } from "@/components/ui/card"
import { TrendingUp, Calendar, Sparkles, BookOpen } from "lucide-react"
import { getMoodConfigByScore } from "@/utils/moodHelpers"
import { isToday } from "@/utils/formatDate"

interface MoodSummaryProps {
  moodEntries: MoodEntry[]
  journalCount: number
  now: string
}

export function MoodSummary({ moodEntries, journalCount, now }: MoodSummaryProps) {
  const avgMood =
    moodEntries.length > 0 ? moodEntries.reduce((sum, e) => sum + e.mood_score, 0) / moodEntries.length : 0

  const todaysMoods = moodEntries.filter((e) => isToday(e.created_at, now))
  const todayAvgMood =
    todaysMoods.length > 0 ? todaysMoods.reduce((sum, e) => sum + e.mood_score, 0) / todaysMoods.length : null

  const currentMood = todayAvgMood ? getMoodConfigByScore(todayAvgMood) : null

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              {currentMood ? (
                <span className="text-xl">{currentMood.emoji}</span>
              ) : (
                <Calendar className="h-5 w-5 text-primary" />
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Today&apos;s Mood</p>
              <p className="text-lg font-semibold text-foreground">{currentMood ? currentMood.label : "Not logged"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-chart-2/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-chart-2" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">30-Day Average</p>
              <p className="text-lg font-semibold text-foreground">{avgMood > 0 ? avgMood.toFixed(1) : "N/A"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-chart-3/10 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-chart-3" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Journal Entries</p>
              <p className="text-lg font-semibold text-foreground">{journalCount}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-chart-4/10 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-chart-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Mood Entries</p>
              <p className="text-lg font-semibold text-foreground">{moodEntries.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
