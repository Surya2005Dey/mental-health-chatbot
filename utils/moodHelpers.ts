// Mood analysis helper utilities
import type { MoodEntry, MoodLabel } from "@/utils/constants"
import { MOOD_CONFIG } from "./constants.ts"
import { getDayKey } from "./formatDate.ts"

export function getMoodLabel(score: number): MoodLabel {
  if (score <= 1.5) return "very_bad"
  if (score <= 2.5) return "bad"
  if (score <= 3.5) return "neutral"
  if (score <= 4.5) return "good"
  return "very_good"
}

export function getMoodConfig(label: MoodLabel) {
  return MOOD_CONFIG[label]
}

export function getMoodConfigByScore(score: number) {
  const label = getMoodLabel(score)
  return MOOD_CONFIG[label]
}

/**
 * Days in a row with at least one mood logged, counting back from today (or yesterday).
 * Days are calendar days in India.
 * A hard day does not break the streak. "type" describes the most recent of those days.
 */
export function calculateMoodStreak(
  entries: Pick<MoodEntry, "created_at" | "mood_score">[],
  today: Date = new Date(),
): { days: number; type: "positive" | "negative" | "neutral" } {
  const scoresByDay = new Map<string, number[]>()
  for (const entry of entries) {
    const day = getDayKey(entry.created_at)
    scoresByDay.set(day, [...(scoresByDay.get(day) ?? []), entry.mood_score])
  }

  const cursor = new Date(today)
  // India has no daylight saving time, so 24 hours back is always the day before.
  const stepBack = () => cursor.setTime(cursor.getTime() - 24 * 60 * 60 * 1000)
  // Not logging yet today does not end the streak.
  if (!scoresByDay.has(getDayKey(cursor))) stepBack()

  let days = 0
  let type: "positive" | "negative" | "neutral" = "neutral"
  let scores = scoresByDay.get(getDayKey(cursor))
  while (scores) {
    if (days === 0) {
      const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
      // Same bands as getMoodLabel: an ordinary day is not called a good one.
      type = average > 3.5 ? "positive" : average > 2.5 ? "neutral" : "negative"
    }
    days++
    stepBack()
    scores = scoresByDay.get(getDayKey(cursor))
  }

  return { days, type }
}

export function getEmotionCounts(entries: MoodEntry[]): Record<string, number> {
  const counts: Record<string, number> = {}
  entries.forEach((entry) => {
    entry.detected_emotions?.forEach((emotion) => {
      counts[emotion] = (counts[emotion] || 0) + 1
    })
  })
  return counts
}

export function getTopEmotions(entries: MoodEntry[], limit = 5): { emotion: string; count: number }[] {
  const counts = getEmotionCounts(entries)
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([emotion, count]) => ({ emotion, count }))
}

export function detectMoodDecline(entries: MoodEntry[], threshold = 3): boolean {
  // Check if there are 3+ consecutive days with average mood below 2.5
  const recentEntries = entries.slice(0, 10)
  let consecutiveBadDays = 0

  const dateGroups: Record<string, number[]> = {}
  recentEntries.forEach((entry) => {
    const date = getDayKey(entry.created_at)
    if (!dateGroups[date]) dateGroups[date] = []
    dateGroups[date].push(entry.mood_score)
  })

  const dailyAverages = Object.values(dateGroups).map((scores) => scores.reduce((a, b) => a + b, 0) / scores.length)

  for (const avg of dailyAverages) {
    if (avg < 2.5) {
      consecutiveBadDays++
      if (consecutiveBadDays >= threshold) return true
    } else {
      consecutiveBadDays = 0
    }
  }

  return false
}
