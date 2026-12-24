"use client"

import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Bell } from "lucide-react"
import { HelplineList } from "@/components/safety/help-now"
import { formatWhen, MessageList } from "@/components/support/message-list"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { assessRisk, type RiskLevel } from "@/lib/safety/risk"
import { findPutDown } from "@/lib/safety/tone"
import { createClient } from "@/lib/supabase/client"
import {
  mergeMessages,
  newId,
  timeoutSignal,
  unansweredSince,
  type SupportChat,
  type SupportMessage,
} from "@/lib/support/chat"
import { cn } from "@/lib/utils"

interface Row {
  chat: SupportChat
  messages: SupportMessage[]
  risk: RiskLevel
  /** Since when the person has been waiting for an answer, or null. */
  waitingSince: string | null
}

const urgency = (row: Row) => (row.risk >= 2 ? row.risk : 0)

/** Danger first, then people still waiting, longest first. */
const byNeed = (a: Row, b: Row) =>
  urgency(b) - urgency(a) ||
  Number(!a.waitingSince) - Number(!b.waitingSince) ||
  (a.waitingSince ?? a.chat.created_at).localeCompare(b.waitingSince ?? b.chat.created_at)

function howLong(iso: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes} min`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h`
  return `${Math.floor(minutes / (60 * 24))} days`
}

function beep() {
  const audio = new AudioContext()
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  volume.gain.value = 0.08
  tone.frequency.value = 880
  tone.connect(volume).connect(audio.destination)
  tone.onended = () => audio.close()
  tone.start()
  tone.stop(audio.currentTime + 0.25)
}

export function ListenerConsole({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [rows, setRows] = useState<Row[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [warning, setWarning] = useState<string | null>(null)
  // A loading problem clears itself; the result of something you did stays put.
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [sendingId, setSendingId] = useState<string | null>(null)
  // Set while the End box is open: the chat, and the last message on screen when it opened.
  const [ending, setEnding] = useState<{ chatId: string; seenUntil: string | null } | null>(null)
  const [switchedOff, setSwitchedOff] = useState(false)
  const [alertsOn, setAlertsOn] = useState(false)
  const cache = useRef(new Map<string, SupportMessage[]>())
  const risks = useRef(new Map<string, RiskLevel>())
  const announced = useRef(new Set<string>())
  const failed = useRef(new Map<string, { content: string; id: string }>())
  const requested = useRef(0)
  const applied = useRef(0)
  const panel = useRef<HTMLDivElement>(null)

  const riskOf = (message: SupportMessage): RiskLevel => {
    let level = risks.current.get(message.id)
    if (level === undefined) {
      level = assessRisk(message.content)
      risks.current.set(message.id, level)
    }
    return level
  }

  const refresh = useCallback(async () => {
    const request = ++requested.current
    const signal = timeoutSignal()
    const offline = async () => {
      const { data } = await supabase.auth.getSession()
      if (!data.session) return window.location.assign("/login")
      setLoadError("Cannot load chats. What you see may be out of date. Trying again...")
    }

    // Says "I am here", and frees chats whose listener has gone quiet.
    const beat = await supabase.rpc("listener_heartbeat").abortSignal(signal)
    if (beat.data === false) return setSwitchedOff(true)

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const found = await supabase
      .from("support_chats")
      .select("*")
      .neq("user_id", userId)
      .or(`status.in.(waiting,active),and(listener_id.eq.${userId},closed_at.gte."${dayAgo}")`)
      .order("created_at", { ascending: true })
      .abortSignal(signal)
    if (found.error) return offline()
    const visible = (found.data as SupportChat[]).filter((c) => c.status === "waiting" || c.listener_id === userId)

    // Forget chats we can no longer see, so they are read in full if they come back.
    const ids = new Set(visible.map((c) => c.id))
    for (const id of cache.current.keys()) if (!ids.has(id)) cache.current.delete(id)

    const known = visible.filter((c) => cache.current.has(c.id))
    let complete = true
    await Promise.all(
      visible
        .filter((c) => !cache.current.has(c.id))
        .map(async (chat) => {
          const result = await supabase
            .from("support_messages")
            .select("*")
            .eq("chat_id", chat.id)
            .order("created_at", { ascending: false })
            .limit(200)
            .abortSignal(signal)
          if (result.error) complete = false
          else cache.current.set(chat.id, (result.data as SupportMessage[]).reverse())
        }),
    )
    if (known.length > 0) {
      // Only what is new, going back 30 seconds in case a message was saved late.
      const newest = Math.max(
        ...known.map((c) => Date.parse(cache.current.get(c.id)?.at(-1)?.created_at ?? c.created_at)),
      )
      const result = await supabase
        .from("support_messages")
        .select("*")
        .in(
          "chat_id",
          known.map((c) => c.id),
        )
        .gt("created_at", new Date(newest - 30_000).toISOString())
        .order("created_at", { ascending: true })
        .limit(500)
        .abortSignal(signal)
      if (result.error) complete = false
      else {
        for (const chat of known) {
          const incoming = (result.data as SupportMessage[]).filter((m) => m.chat_id === chat.id)
          cache.current.set(chat.id, mergeMessages(cache.current.get(chat.id) ?? [], incoming))
        }
      }
    }

    if (request < applied.current) return
    applied.current = request
    setRows(
      visible.map((chat) => {
        const messages = cache.current.get(chat.id) ?? []
        // No time limit here: a danger message nobody has answered stays urgent.
        const risk = Math.max(0, ...messages.filter((m) => m.sender_role === "user").map(riskOf)) as RiskLevel
        const waitingSince =
          chat.status === "closed" ? null : messages.length === 0 ? chat.created_at : unansweredSince(messages)
        return { chat, messages, risk, waitingSince }
      }),
    )
    if (complete) setLoadError(null)
    else await offline()
  }, [supabase, userId])

  useEffect(() => {
    if (switchedOff) return
    refresh()
    const timer = setInterval(refresh, 3000)
    return () => clearInterval(timer)
  }, [refresh, switchedOff])

  const pending = rows.filter((r) => r.waitingSince)

  // Tell the listener when someone new is waiting, even from another tab.
  useEffect(() => {
    let fresh = false
    for (const row of pending) {
      const key = row.messages.at(-1)?.id ?? row.chat.id
      if (!announced.current.has(key)) {
        announced.current.add(key)
        fresh = true
      }
    }
    document.title = pending.length > 0 ? `(${pending.length}) Listener desk` : "Listener desk"
    if (!fresh || !alertsOn) return
    beep()
    // No message text: a notification may be seen by someone else.
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification("Someone is waiting", { body: "Open the listener desk.", tag: "listener-desk" })
    }
  })

  const turnOnAlerts = async () => {
    if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission()
    setAlertsOn(true)
    beep()
  }

  const selected = rows.find((r) => r.chat.id === selectedId) ?? null
  const reply = selected ? (drafts[selected.chat.id] ?? "") : ""
  const setDraft = (chatId: string, text: string) => setDrafts((all) => ({ ...all, [chatId]: text }))

  const open = (id: string) => {
    setSelectedId(id)
    setWarning(null)
    setNotice(null)
    // On a narrow screen the chat sits below the lists, so bring it into view.
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest" }))
  }

  const take = async () => {
    if (!selected) return
    setNotice(null)
    const { data, error } = await supabase.rpc("claim_support_chat", { p_chat_id: selected.chat.id })
    if (error) setNotice("Could not take the chat. Please try again.")
    else if (!data) setNotice("Someone else has taken this chat.")
    await refresh()
  }

  const handBack = async () => {
    if (!selected) return
    setNotice(null)
    const { data, error } = await supabase.rpc("release_support_chat", { p_chat_id: selected.chat.id })
    if (error || !data) setNotice("Could not hand the chat back. Please try again.")
    else setSelectedId(null)
    await refresh()
  }

  const endChat = async () => {
    if (!ending) return
    setNotice(null)
    // What was on screen when the box opened, not what has arrived behind it since.
    const { data, error } = await supabase.rpc("close_support_chat", {
      p_chat_id: ending.chatId,
      p_seen_until: ending.seenUntil,
    })
    if (error) setNotice("Could not end the chat. Please try again.")
    else if (!data) setNotice("They have written something new, or the chat changed. Read it before ending.")
    else setSelectedId(null)
    await refresh()
  }

  const sendReply = async () => {
    if (!selected) return
    const chatId = selected.chat.id
    const content = reply.trim()
    if (!content || sendingId === chatId) return
    setSendingId(chatId)
    setNotice(null)
    setWarning(null)
    setDraft(chatId, "")
    const before = failed.current.get(chatId)
    const id = before?.content === content ? before.id : newId()
    const { error } = await supabase
      .from("support_messages")
      .insert({ id, chat_id: chatId, sender_id: userId, sender_role: "listener", content })
    setSendingId((current) => (current === chatId ? null : current))
    if (error && error.code !== "23505") {
      failed.current.set(chatId, { content, id })
      setDrafts((all) => ({ ...all, [chatId]: all[chatId] ? `${content}\n${all[chatId]}` : content }))
      setNotice(
        error.code === "42501"
          ? "Your reply was not sent: this chat has ended or is no longer yours."
          : "Your reply was not sent. Please try again.",
      )
    } else {
      failed.current.delete(chatId)
    }
    await refresh()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const hurtful = findPutDown(reply)
    if (hurtful) setWarning(hurtful)
    else sendReply()
  }

  if (switchedOff) {
    return <p className="text-muted-foreground">Your listener access has been switched off.</p>
  }

  const waiting = rows.filter((r) => r.chat.status === "waiting").sort(byNeed)
  const active = rows.filter((r) => r.chat.status === "active").sort(byNeed)
  const ended = rows
    .filter((r) => r.chat.status === "closed")
    .sort((a, b) => (b.chat.closed_at ?? "").localeCompare(a.chat.closed_at ?? ""))

  const label = ({ chat, waitingSince }: Row) => {
    if (chat.status === "closed") return `Ended ${formatWhen(chat.closed_at ?? chat.created_at)}`
    if (!waitingSince) return "Replied"
    return chat.status === "active" ? `Needs your reply · ${howLong(waitingSince)}` : `Waiting · ${howLong(waitingSince)}`
  }

  const list = (title: string, items: Row[]) => (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground">
        {title} ({items.length})
      </h2>
      {items.map((row) => {
        const last = row.messages.at(-1)
        return (
          <button
            key={row.chat.id}
            type="button"
            onClick={() => open(row.chat.id)}
            className={cn(
              "w-full rounded-lg border p-3 text-left",
              row.chat.id === selectedId ? "border-primary bg-primary/10" : "border-border bg-card",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn("text-xs", row.waitingSince ? "font-medium text-foreground" : "text-muted-foreground")}
              >
                {label(row)}
              </span>
              {row.risk >= 2 ? <Badge variant="destructive">Urgent</Badge> : row.risk === 1 ? <Badge>Low mood</Badge> : null}
            </div>
            <p className="truncate text-sm text-foreground">
              {last ? `${last.sender_role === "listener" ? "You: " : ""}${last.content}` : "No message yet"}
            </p>
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-foreground">Listener desk</h1>
        {!alertsOn && (
          <Button variant="outline" size="sm" onClick={turnOnAlerts}>
            <Bell className="h-4 w-4 mr-1.5" />
            Turn on alerts
          </Button>
        )}
      </div>
      {loadError && <p className="text-sm text-destructive">{loadError}</p>}
      {notice && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {notice}
        </p>
      )}

      {/* minmax(0, ...) keeps a long message preview from widening the whole page. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[260px_minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-4">
          {list("Waiting", waiting)}
          {list("Your chats", active)}
          {ended.length > 0 && list("Ended in the last day", ended)}
        </div>

        <Card ref={panel} className="flex h-[70dvh] flex-col bg-card">
          <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
            {!selected ? (
              <p className="m-auto text-sm text-muted-foreground">Choose a chat from the list.</p>
            ) : (
              <>
                {selected.risk >= 2 && (
                  <p className="rounded-lg bg-destructive/10 p-2 text-sm text-destructive">
                    This person may be in danger. Ask directly and calmly, share 14416 or 112, stay in the chat, and tell
                    your supervisor.
                  </p>
                )}
                <div className="flex-1 overflow-y-auto">
                  <MessageList messages={selected.messages} mine="listener" />
                </div>
                {selected.chat.status === "closed" ? (
                  <p className="text-sm text-muted-foreground">This chat has ended.</p>
                ) : selected.chat.status === "waiting" ? (
                  <Button onClick={take}>Take this chat</Button>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-2">
                    {warning && (
                      <div className="rounded-lg border border-destructive/40 p-2 text-sm">
                        <p>&quot;{warning}&quot; may sound like a put-down. Please reword it kindly.</p>
                        <Button type="button" variant="ghost" size="sm" onClick={sendReply}>
                          Send anyway
                        </Button>
                      </div>
                    )}
                    <Textarea
                      value={reply}
                      maxLength={2000}
                      aria-label="Your reply"
                      onChange={(e) => {
                        setDraft(selected.chat.id, e.target.value)
                        setWarning(null)
                      }}
                      placeholder="Reply kindly..."
                      className="min-h-[70px] resize-none"
                    />
                    <div className="flex flex-wrap justify-between gap-2">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            setEnding({ chatId: selected.chat.id, seenUntil: selected.messages.at(-1)?.created_at ?? null })
                          }
                        >
                          End chat
                        </Button>
                        <Button type="button" variant="ghost" onClick={handBack}>
                          Hand back
                        </Button>
                      </div>
                      <Button type="submit" disabled={sendingId === selected.chat.id || !reply.trim()}>
                        Send
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Lift them, never push down</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <ul className="list-disc space-y-1 pl-4">
                <li>Listen first. Say back what you heard.</li>
                <li>Name the feeling: &quot;that sounds really heavy&quot;.</li>
                <li>Stay hopeful but honest. Point to something real they said.</li>
                <li>Offer one small next step.</li>
              </ul>
              <p className="font-medium text-foreground">Never</p>
              <ul className="list-disc space-y-1 pl-4">
                <li>Brush it off: &quot;itni si baat&quot;, &quot;get over it&quot;.</li>
                <li>Promise to keep danger a secret.</li>
                <li>Diagnose, or talk about medicine doses.</li>
                <li>Share your personal number or offer to meet.</li>
              </ul>
            </CardContent>
          </Card>
          <HelplineList />
        </div>
      </div>

      <AlertDialog open={ending !== null} onOpenChange={(open) => !open && setEnding(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              End only when the person is ready. To let someone else continue, use Hand back instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it open</AlertDialogCancel>
            <AlertDialogAction onClick={endChat}>End chat</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
