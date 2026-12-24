// Journal API route - handles journal entries
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { MOOD_CONFIG } from "@/utils/constants"
import type { MoodLabel } from "@/utils/constants"

// Database error text is not sent to the browser: it can describe tables and rules.
const failed = () => NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 })

export async function GET() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  if (error) {
    return failed()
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

  const body = await request.json().catch(() => null)
  const { title, content, mood_label, tags = [] } = body ?? {}

  if (!title || !content) {
    return NextResponse.json({ error: "Title and content are required" }, { status: 400 })
  }

  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: user.id,
      title,
      content,
      mood_score:
        mood_label && MOOD_CONFIG[mood_label as MoodLabel] ? MOOD_CONFIG[mood_label as MoodLabel].score : null,
      tags,
    })
    .select()
    .single()

  if (error) {
    return failed()
  }

  return NextResponse.json({ data })
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const url = new URL(request.url)
  const id = url.searchParams.get("id")

  if (!id) {
    return NextResponse.json({ error: "Entry ID is required" }, { status: 400 })
  }

  const { error } = await supabase.from("journal_entries").delete().eq("id", id).eq("user_id", user.id)

  if (error) {
    return failed()
  }

  return NextResponse.json({ success: true })
}
