"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Flame, TrendingUp, TrendingDown } from "lucide-react"
import type { calculateMoodStreak } from "@/utils/moodHelpers"

interface MoodStreakProps {
  // Worked out on the server from the full history, not just the 30 days the charts use.
  streak: ReturnType<typeof calculateMoodStreak>
}

export function MoodStreak({ streak }: MoodStreakProps) {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-chart-5" />
          Mood Streak
        </CardTitle>
        <CardDescription>Consecutive days with logged mood</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-2xl font-bold text-primary">{streak.days}</span>
          </div>
          <div>
            <p className="font-medium text-foreground">
              {streak.days === 0 ? "Start your streak!" : `${streak.days} day${streak.days !== 1 ? "s" : ""}`}
            </p>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              {streak.type === "positive" ? (
                <>
                  <TrendingUp className="h-4 w-4 text-chart-2" />
                  <span>Your latest day was a good one</span>
                </>
              ) : streak.type === "negative" ? (
                <>
                  <TrendingDown className="h-4 w-4 text-destructive" />
                  <span>Hard days count too. Keep going.</span>
                </>
              ) : (
                <span>{streak.days === 0 ? "Log your mood to start tracking" : "Showing up counts, whatever the day was like."}</span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
