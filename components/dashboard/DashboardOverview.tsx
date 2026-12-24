"use client"

import type { MoodEntry, JournalEntry, UserAlert } from "@/utils/constants"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MoodChart } from "@/components/dashboard/MoodChart"
import { WeeklyTrend } from "@/components/dashboard/WeeklyTrend"
import { MoodSummary } from "@/components/dashboard/MoodSummary"
import { AlertCard } from "@/components/dashboard/AlertCard"
import { MoodStreak } from "@/components/dashboard/MoodStreak"
import Link from "next/link"
import { MessageCircle, BookOpen, TrendingUp } from "lucide-react"
import { formatDate, getGreeting } from "@/utils/formatDate"
import { getTopEmotions, type calculateMoodStreak } from "@/utils/moodHelpers"
import { cn } from "@/lib/utils"

interface DashboardOverviewProps {
  moodEntries: MoodEntry[]
  journalEntries: JournalEntry[]
  journalCount: number
  streak: ReturnType<typeof calculateMoodStreak>
  alerts: UserAlert[]
  displayName: string
  // The server's time, so the greeting and "today" are the same on the server and in the browser.
  now: string
}

export function DashboardOverview({
  moodEntries,
  journalEntries,
  journalCount,
  streak,
  alerts,
  displayName,
  now,
}: DashboardOverviewProps) {
  const hasEmotions = getTopEmotions(moodEntries, 1).length > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            {getGreeting(now)}, {displayName}
          </h1>
          <p className="text-muted-foreground mt-1">Here&apos;s how you&apos;re doing today</p>
        </div>
        <div className="flex gap-3">
          <Link href="/chat">
            <Button>
              <MessageCircle className="h-4 w-4 mr-2" />
              Start Chat
            </Button>
          </Link>
          <Link href="/mood">
            <Button variant="outline" className="bg-transparent">
              <TrendingUp className="h-4 w-4 mr-2" />
              Log Mood
            </Button>
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <AlertCard key={alert.id} alert={alert} />
          ))}
        </div>
      )}

      {/* Quick Stats */}
      <MoodSummary moodEntries={moodEntries} journalCount={journalCount} now={now} />

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className={cn("bg-card border-border", hasEmotions ? "lg:col-span-2" : "lg:col-span-3")}>
          <CardHeader>
            <CardTitle>Mood Trends</CardTitle>
            <CardDescription>Your mood over the past 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <MoodChart moodEntries={moodEntries} />
          </CardContent>
        </Card>

        {hasEmotions && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Emotion Breakdown</CardTitle>
              <CardDescription>Detected emotions from your chats</CardDescription>
            </CardHeader>
            <CardContent>
              <WeeklyTrend moodEntries={moodEntries} />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Streak and Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <MoodStreak streak={streak} />

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Journal Entries</CardTitle>
              <CardDescription>Your latest reflections</CardDescription>
            </div>
            <Link href="/journal">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {journalEntries.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">No journal entries yet</p>
                <Link href="/journal">
                  <Button size="sm">Start Journaling</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {journalEntries.slice(0, 3).map((entry) => (
                  <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg bg-accent/50">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{entry.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(entry.created_at, "short")}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
