"use client"

import { useMemo, useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { isMissingTable } from "@/lib/support/chat"
import { createClient } from "@/lib/supabase/client"

const PAGE = 1000

export function AccountActions({ userId, email }: { userId: string; email: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [busy, setBusy] = useState<"download" | "delete" | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState("")

  /** Every row of yours in a table, page by page. A table that does not exist has none. */
  const readAll = async (table: string, column: string, values: string[]) => {
    const rows: Record<string, unknown>[] = []
    if (values.length === 0) return rows
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .in(column, values)
        .order("created_at", { ascending: true })
        .range(from, from + PAGE - 1)
      if (error) {
        if (isMissingTable(error)) return rows
        throw error
      }
      rows.push(...data)
      if (data.length < PAGE) return rows
    }
  }

  const download = async () => {
    setBusy("download")
    setMessage(null)
    try {
      // Filtering by your own id matters: a listener can also see other people's chats.
      const chats = await readAll("support_chats", "user_id", [userId])
      const everything = {
        exportedAt: new Date().toISOString(),
        email,
        profile: await readAll("profiles", "id", [userId]),
        moods: await readAll("mood_entries", "user_id", [userId]),
        journal: await readAll("journal_entries", "user_id", [userId]),
        aiMessages: await readAll("chat_messages", "user_id", [userId]),
        chats,
        chatMessages: await readAll(
          "support_messages",
          "chat_id",
          chats.map((c) => c.id as string),
        ),
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(everything, null, 2)], { type: "application/json" }))
      const link = document.createElement("a")
      link.href = url
      link.download = "my-data.json"
      link.click()
      // Some browsers cancel the download if the address is revoked at once.
      setTimeout(() => URL.revokeObjectURL(url), 30_000)
      setMessage("Your data has been downloaded. Keep the file somewhere private.")
    } catch {
      setMessage("Your data could not be downloaded. Please try again.")
    } finally {
      setBusy(null)
    }
  }

  const remove = async () => {
    setBusy("delete")
    setMessage(null)
    const { error } = await supabase.rpc("delete_my_account")
    if (error) {
      setBusy(null)
      setMessage("Your account was not deleted. Please try again.")
      return
    }
    await supabase.auth.signOut({ scope: "local" })
    window.location.assign("/")
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-base">Download your data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>A file with your chats, mood logs and journal.</p>
          <Button variant="outline" onClick={download} disabled={busy !== null}>
            {busy === "download" ? "Preparing..." : "Download"}
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-base">Delete your account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>This removes your account and everything you wrote. It cannot be undone.</p>
          <Button variant="destructive" onClick={() => setConfirming(true)} disabled={busy !== null}>
            {busy === "delete" ? "Deleting..." : "Delete my account"}
          </Button>
        </CardContent>
      </Card>

      {message && (
        <p role="status" className="text-sm text-foreground">
          {message}
        </p>
      )}

      <AlertDialog
        open={confirming}
        onOpenChange={(open) => {
          setConfirming(open)
          if (!open) setTyped("")
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Your chats, mood logs and journal will be erased for good. Type DELETE to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Type DELETE to confirm" />
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my account</AlertDialogCancel>
            <AlertDialogAction disabled={typed.trim() !== "DELETE"} onClick={remove}>
              Delete for good
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
