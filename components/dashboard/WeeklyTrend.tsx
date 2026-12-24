"use client"

import type { MoodEntry } from "@/utils/constants"
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { getTopEmotions } from "@/utils/moodHelpers"

interface WeeklyTrendProps {
  moodEntries: MoodEntry[]
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

export function WeeklyTrend({ moodEntries }: WeeklyTrendProps) {
  const topEmotions = getTopEmotions(moodEntries, 5)

  const chartData = topEmotions.map(({ emotion, count }) => ({
    name: emotion.charAt(0).toUpperCase() + emotion.slice(1),
    value: count,
  }))

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[200px] text-muted-foreground">
        <p className="text-sm text-center">No emotion data yet. Chat with MindfulAI to see your emotional patterns!</p>
      </div>
    )
  }

  return (
    <ChartContainer
      config={Object.fromEntries(
        chartData.map((item, index) => [
          item.name.toLowerCase(),
          { label: item.name, color: COLORS[index % COLORS.length] },
        ]),
      )}
      className="h-[200px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={chartData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2} dataKey="value">
            {chartData.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <ChartTooltip content={<ChartTooltipContent />} />
          <Legend
            formatter={(value) => <span className="text-xs text-foreground">{value}</span>}
            wrapperStyle={{ fontSize: "12px" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  )
}
