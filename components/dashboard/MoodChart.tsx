"use client"

import type { MoodEntry } from "@/utils/constants"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { formatDate, getDayKey } from "@/utils/formatDate"

interface MoodChartProps {
  moodEntries: MoodEntry[]
}

export function MoodChart({ moodEntries }: MoodChartProps) {
  // Group entries by day in India and calculate the daily average
  const dailyData = moodEntries.reduce(
    (acc, entry) => {
      const day = getDayKey(entry.created_at)
      if (!acc[day]) {
        acc[day] = { scores: [], date: formatDate(entry.created_at, "short") }
      }
      acc[day].scores.push(entry.mood_score)
      return acc
    },
    {} as Record<string, { scores: number[]; date: string }>,
  )

  // Oldest day first, so the chart reads left to right. The headings say 30 days, so keep that many.
  const chartData = Object.entries(dailyData)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, day]) => ({
      date: day.date,
      mood: Number((day.scores.reduce((a, b) => a + b, 0) / day.scores.length).toFixed(2)),
    }))
    .slice(-30)

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[250px] text-muted-foreground">
        <p className="text-sm">No mood data available yet. Start chatting or log your mood!</p>
      </div>
    )
  }

  return (
    <ChartContainer
      config={{
        mood: {
          label: "Mood Score",
          color: "var(--chart-1)",
        },
      }}
      className="h-[250px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} className="text-muted-foreground" />
          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 12 }} className="text-muted-foreground" />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Line
            type="monotone"
            dataKey="mood"
            stroke="var(--color-mood)"
            strokeWidth={2}
            dot={{ fill: "var(--color-mood)", strokeWidth: 2 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartContainer>
  )
}
