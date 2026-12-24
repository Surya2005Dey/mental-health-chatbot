// Date formatting utilities.
// The server runs in UTC and people use the app in India, so dates and times are always read in
// Indian time. That also keeps the server-rendered text the same as what the browser renders.
const TIME_ZONE = "Asia/Kolkata"

const FORMATS: Record<"short" | "long" | "time", Intl.DateTimeFormatOptions> = {
  short: { month: "short", day: "numeric" },
  long: { weekday: "long", month: "long", day: "numeric", year: "numeric" },
  time: { hour: "numeric", minute: "2-digit" },
}

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})
const hourFormat = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" })

export function formatDate(date: string | Date, format: "short" | "long" | "time" = "short"): string {
  const text = new Date(date).toLocaleString("en-US", { ...FORMATS[format], timeZone: TIME_ZONE })
  // Some engines put a narrow space before AM/PM and others a plain one. Always use a plain one.
  return text.replace(/\u202f/g, " ")
}

export function formatDateTime(date: string | Date): string {
  const d = new Date(date)
  return `${formatDate(d, "short")} at ${formatDate(d, "time")}`
}

/** The calendar day in India as "YYYY-MM-DD". Use it to group by day; it also sorts in date order. */
export function getDayKey(date: string | Date): string {
  const parts = Object.fromEntries(dayFormat.formatToParts(new Date(date)).map((part) => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function isToday(date: string | Date, now: string | Date = new Date()): boolean {
  return getDayKey(date) === getDayKey(now)
}

export function daysAgo(date: string | Date): number {
  const d = new Date(date)
  const today = new Date()
  const diffTime = today.getTime() - d.getTime()
  return Math.floor(diffTime / (1000 * 60 * 60 * 24))
}

export function getGreeting(now: string | Date = new Date()): string {
  const hour = Number(hourFormat.format(new Date(now)))
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}
