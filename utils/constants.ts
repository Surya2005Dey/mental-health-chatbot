// Application constants and types
export type MoodLabel = "very_bad" | "bad" | "neutral" | "good" | "very_good"

export interface MoodEntry {
  id: string
  user_id: string
  mood_score: number
  mood_label: MoodLabel
  detected_emotions: string[]
  notes: string | null
  source: "manual" | "chat"
  created_at: string
}

export interface ChatMessage {
  id: string
  user_id: string
  role: "user" | "assistant"
  content: string
  detected_emotion: string | null
  emotion_score: number | null
  created_at: string
}

export interface JournalEntry {
  id: string
  user_id: string
  title: string
  content: string
  mood_score: number | null
  tags: string[]
  created_at: string
  updated_at: string
}

export interface SelfCareSuggestion {
  id: string
  category: string
  title: string
  description: string
  mood_range: string
}

export interface UserAlert {
  id: string
  user_id: string
  alert_type: string
  message: string
  is_read: boolean
  created_at: string
}

export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export const MOOD_CONFIG = {
  very_bad: { score: 1, label: "Very Bad", color: "#ef4444", emoji: "😢" },
  bad: { score: 2, label: "Bad", color: "#f97316", emoji: "😞" },
  neutral: { score: 3, label: "Neutral", color: "#eab308", emoji: "😐" },
  good: { score: 4, label: "Good", color: "#84cc16", emoji: "🙂" },
  very_good: { score: 5, label: "Very Good", color: "#22c55e", emoji: "😊" },
} as const

export const EMOTIONS = [
  "happy",
  "sad",
  "anxious",
  "stressed",
  "calm",
  "angry",
  "hopeful",
  "grateful",
  "lonely",
  "excited",
  "overwhelmed",
  "content",
] as const

export type Emotion = (typeof EMOTIONS)[number]

export const APP_NAME = "MindfulAI"
export const APP_DESCRIPTION = "Your AI-powered mental health companion"

// Helplines live in lib/safety/helplines.ts.

// Set to true to show the AI helper (/ai-chat) next to the real-person chat.
export const SHOW_AI_HELPER = false

// An address people can write to about their data. Shown on /privacy when filled in.
export const CONTACT_EMAIL = ""
