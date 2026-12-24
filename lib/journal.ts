// Journal utilities
import { createClient } from "@/lib/supabase/client"
import type { JournalEntry, MoodLabel } from "@/utils/constants"
import { MOOD_CONFIG } from "@/utils/constants"

export async function createJournalEntry(
  userId: string,
  title: string,
  content: string,
  moodLabel?: MoodLabel,
): Promise<{ data: JournalEntry | null; error: Error | null }> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: userId,
      title,
      content,
      mood_score: moodLabel ? MOOD_CONFIG[moodLabel].score : null,
      tags: [],
    })
    .select()
    .single()

  return { data, error }
}

export async function getJournalEntries(userId: string): Promise<JournalEntry[]> {
  const supabase = createClient()

  const { data } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  return data || []
}

export async function deleteJournalEntry(entryId: string): Promise<{ error: Error | null }> {
  const supabase = createClient()

  const { error } = await supabase.from("journal_entries").delete().eq("id", entryId)

  return { error }
}
