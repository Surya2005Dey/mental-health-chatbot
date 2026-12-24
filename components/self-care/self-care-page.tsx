"use client"

import type React from "react"

import type { MoodEntry, SelfCareSuggestion } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles, Heart, Wind, Mountain, Users, Lightbulb, RefreshCw, Shield } from "lucide-react"
import { useEffect, useState } from "react"
import { getDayKey } from "@/utils/formatDate"

interface SelfCarePageProps {
  moodEntries: MoodEntry[]
  suggestions: SelfCareSuggestion[]
  userId: string
}

// Used when the suggestions table has nothing that fits, so the page is never empty.
const BUILT_IN_SUGGESTIONS: SelfCareSuggestion[] = [
  {
    id: "built-in-breathing",
    category: "breathing",
    title: "Slow Breathing",
    description: "Breathe in for 4 counts, hold for 4, then breathe out for 6. Try it five times.",
    mood_range: "[1,3)",
  },
  {
    id: "built-in-grounding",
    category: "grounding",
    title: "5-4-3-2-1 Grounding",
    description: "Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste.",
    mood_range: "[1,3)",
  },
  {
    id: "built-in-connection",
    category: "connection",
    title: "Reach Out",
    description: "Send a short message to someone you trust. You don't have to explain everything.",
    mood_range: "[1,3)",
  },
  {
    id: "built-in-mindfulness",
    category: "mindfulness",
    title: "Mindful Moment",
    description: "Pause for 2 minutes and notice your breathing and the sounds around you.",
    mood_range: "[3,4)",
  },
  {
    id: "built-in-nature",
    category: "nature",
    title: "Step Outside",
    description: "Spend 5 minutes by a window or outdoors. Look at the sky and feel the air.",
    mood_range: "[3,4)",
  },
  {
    id: "built-in-hydration",
    category: "hydration",
    title: "Water Break",
    description: "Pour a glass of water and drink it slowly.",
    mood_range: "[3,4)",
  },
  {
    id: "built-in-kindness",
    category: "kindness",
    title: "Small Act of Kindness",
    description: "Do one kind thing for someone, like a compliment or a helping hand.",
    mood_range: "[4,6)",
  },
  {
    id: "built-in-movement",
    category: "movement",
    title: "Easy Walk",
    description: "Take a 10 to 15 minute walk at a pace that feels good.",
    mood_range: "[4,6)",
  },
  {
    id: "built-in-reflection",
    category: "reflection",
    title: "Remember This",
    description: "Write down what is going well today. It can help to read it on a harder day.",
    mood_range: "[4,6)",
  },
]

const categoryIcons: Record<string, React.ReactNode> = {
  breathing: <Wind className="h-5 w-5" />,
  movement: <Mountain className="h-5 w-5" />,
  connection: <Users className="h-5 w-5" />,
  grounding: <Heart className="h-5 w-5" />,
  rest: <Sparkles className="h-5 w-5" />,
  mindfulness: <Sparkles className="h-5 w-5" />,
  creativity: <Lightbulb className="h-5 w-5" />,
  nature: <Mountain className="h-5 w-5" />,
  hydration: <RefreshCw className="h-5 w-5" />,
  growth: <Lightbulb className="h-5 w-5" />,
  kindness: <Heart className="h-5 w-5" />,
  reflection: <Sparkles className="h-5 w-5" />,
}

const categoryColors: Record<string, string> = {
  breathing: "bg-chart-1/10 text-chart-1",
  movement: "bg-chart-2/10 text-chart-2",
  connection: "bg-chart-3/10 text-chart-3",
  grounding: "bg-chart-4/10 text-chart-4",
  rest: "bg-chart-5/10 text-chart-5",
  mindfulness: "bg-chart-1/10 text-chart-1",
  creativity: "bg-chart-2/10 text-chart-2",
  nature: "bg-chart-3/10 text-chart-3",
  hydration: "bg-chart-4/10 text-chart-4",
  growth: "bg-chart-5/10 text-chart-5",
  kindness: "bg-chart-1/10 text-chart-1",
  reflection: "bg-chart-2/10 text-chart-2",
}

export function SelfCarePage({ moodEntries, suggestions, userId }: SelfCarePageProps) {
  // What was ticked off, and on which day (in India). Yesterday's ticks do not carry over.
  const [done, setDone] = useState<{ day: string; ids: string[] }>({ day: "", ids: [] })
  const storageKey = `self-care-done:${userId}`

  // Read after the first render: the server has no localStorage, so both must start empty.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null")
      if (saved && Array.isArray(saved.ids)) setDone(saved)
    } catch {
      // Storage can be blocked by the browser. Ticks then last until you leave the page.
    }
  }, [storageKey])

  const doneToday = done.day === getDayKey(new Date()) ? done.ids : []

  // Calculate average mood from recent entries
  const avgMood =
    moodEntries.length > 0 ? moodEntries.reduce((sum, e) => sum + e.mood_score, 0) / moodEntries.length : 3

  // Filter suggestions based on mood
  const forCurrentMood = (list: SelfCareSuggestion[]) =>
    list.filter((s) => {
      if (!s.mood_range) return true
      // mood_range format: "[1,3)" means 1 <= mood < 3
      const rangeMatch = s.mood_range.match(/\[(\d),(\d)\)/)
      if (!rangeMatch) return true
      const min = Number.parseInt(rangeMatch[1])
      const max = Number.parseInt(rangeMatch[2])
      return avgMood >= min && avgMood < max
    })

  const fromDatabase = forCurrentMood(suggestions)
  const relevantSuggestions = fromDatabase.length > 0 ? fromDatabase : forCurrentMood(BUILT_IN_SUGGESTIONS)

  // Get mood status message
  const getMoodMessage = () => {
    if (moodEntries.length === 0) {
      return {
        title: "Start tracking your mood",
        description: "Log your first mood to get personalized self-care suggestions.",
      }
    }
    // Same cut-offs as the suggestion ranges, so the message matches the activities below it.
    if (avgMood < 3) {
      return {
        title: "We see you're going through a tough time",
        description: "Here are some gentle activities that might help you feel a bit better.",
      }
    }
    if (avgMood < 4) {
      return {
        title: "You're doing okay",
        description: "Here are some activities to help maintain your balance and wellbeing.",
      }
    }
    return {
      title: "You're doing great!",
      description: "Keep up the positive momentum with these uplifting activities.",
    }
  }

  const moodMessage = getMoodMessage()

  const toggleComplete = (id: string) => {
    const day = getDayKey(new Date())
    const ids = done.day === day ? done.ids : []
    const next = { day, ids: ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id] }
    setDone(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // Not saved, but the tick still shows until you leave the page.
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Self-Care Suggestions</h1>
        <p className="text-muted-foreground mt-1">Personalized wellness activities based on your mood</p>
      </div>

      {/* Mood Status */}
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">{moodMessage.title}</h2>
              <p className="text-muted-foreground mt-1">{moodMessage.description}</p>
              {moodEntries.length > 0 && (
                <p className="text-sm text-primary mt-2">Your 7-day average mood: {avgMood.toFixed(1)} / 5.0</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Suggestions Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {relevantSuggestions.map((suggestion) => {
          const isCompleted = doneToday.includes(suggestion.id)
          return (
            <Card
              key={suggestion.id}
              className={`bg-card border-border transition-all ${isCompleted ? "opacity-60" : ""}`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start gap-3">
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${categoryColors[suggestion.category] || "bg-primary/10 text-primary"}`}
                  >
                    {categoryIcons[suggestion.category] || <Sparkles className="h-5 w-5" />}
                  </div>
                  <div>
                    <CardTitle className="text-base">{suggestion.title}</CardTitle>
                    <CardDescription className="capitalize">{suggestion.category}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">{suggestion.description}</p>
                <Button
                  variant={isCompleted ? "secondary" : "outline"}
                  size="sm"
                  className={`w-full ${isCompleted ? "" : "bg-transparent"}`}
                  onClick={() => toggleComplete(suggestion.id)}
                >
                  {isCompleted ? "Completed!" : "Mark as Done"}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Disclaimer */}
      <Card className="bg-accent/50 border-accent">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Important:</span> These suggestions are for general wellness
              and are not a substitute for professional mental health care. If you&apos;re experiencing persistent
              negative feelings or a mental health crisis, please reach out to a healthcare professional or crisis
              helpline.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
