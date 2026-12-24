// Mood API route - handles mood logging and retrieval
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { MOOD_CONFIG } from "@/utils/constants"
import type { MoodLabel } from "@/utils/constants"

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const url = new URL(request.url)
  const days = Number.parseInt(url.searchParams.get("days") || "30")

  const fromDate = new Date()
  fromDate.setDate(fromDate.getDate() - days)

  const { data, error } = await supabase
    .from("mood_entries")
    .select("*")
    .eq("user_id", user.id)
    .gte("created_at", fromDate.toISOString())
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { mood_label, notes, detected_emotions = [] } = body

  if (!mood_label || !MOOD_CONFIG[mood_label as MoodLabel]) {
    return NextResponse.json({ error: "Invalid mood label" }, { status: 400 })
  }

  const { data, error } = await supabase
    .from("mood_entries")
    .insert({
      user_id: user.id,
      mood_score: MOOD_CONFIG[mood_label as MoodLabel].score,
      mood_label,
      detected_emotions,
      notes: notes || null,
      source: "manual",
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}
