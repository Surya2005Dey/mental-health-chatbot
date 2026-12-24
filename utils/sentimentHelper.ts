// Sentiment analysis helper utilities
import { z } from "zod"

export const emotionSchema = z.object({
  primary_emotion: z.enum([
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
  ]),
  emotion_intensity: z.number().min(0).max(1),
  mood_score: z.number().min(1).max(5),
  mood_label: z.enum(["very_bad", "bad", "neutral", "good", "very_good"]),
  detected_emotions: z.array(z.string()),
})

export type EmotionAnalysis = z.infer<typeof emotionSchema>

export function getEmotionPrompt(message: string): string {
  return `Analyze the emotional content of this message and determine:
1. The primary emotion being expressed
2. The intensity of that emotion (0-1)
3. A mood score from 1-5 (1=very bad, 5=very good)
4. The mood label (very_bad, bad, neutral, good, very_good)
5. All detected emotions as an array

Message: "${message}"

Be accurate and nuanced in your analysis.`
}

export function emotionToMoodLabel(emotion: string): "very_bad" | "bad" | "neutral" | "good" | "very_good" {
  const positiveEmotions = ["happy", "grateful", "hopeful", "excited", "content", "calm"]
  const negativeEmotions = ["sad", "anxious", "stressed", "angry", "lonely", "overwhelmed"]

  if (positiveEmotions.includes(emotion)) {
    return emotion === "content" || emotion === "calm" ? "good" : "very_good"
  }
  if (negativeEmotions.includes(emotion)) {
    return emotion === "sad" || emotion === "anxious" ? "bad" : "very_bad"
  }
  return "neutral"
}

export function getEmotionColor(emotion: string): string {
  const colors: Record<string, string> = {
    happy: "#22c55e",
    grateful: "#84cc16",
    hopeful: "#06b6d4",
    excited: "#f59e0b",
    content: "#10b981",
    calm: "#6366f1",
    sad: "#3b82f6",
    anxious: "#f97316",
    stressed: "#ef4444",
    angry: "#dc2626",
    lonely: "#8b5cf6",
    overwhelmed: "#ec4899",
  }
  return colors[emotion] || "#6b7280"
}
