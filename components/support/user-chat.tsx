"use client"

import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { Send, HeartHandshake } from "lucide-react"
import { CrisisCard } from "@/components/safety/crisis-card"
import { HelpNow } from "@/components/safety/help-now"
import { MessageList } from "@/components/support/message-list"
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
import { Textarea } from "@/components/ui/textarea"
import { assessRisk, highestRecentRisk } from "@/lib/safety/risk"
import { createClient } from "@/lib/supabase/client"
import {
  asRiskInput,
  isMissingTable,
  mergeMessages,
  newId,
  timeoutSignal,
  unansweredSince,
  type SupportChat,
  type SupportMessage,
} from "@/lib/support/chat"
import { SHOW_AI_HELPER } from "@/utils/constants"

/** After this long without an answer, the person is told plainly and given numbers. */
const LONG_WAIT_MS = 3 * 60_000

interface Presence {
  any_online: boolean
  mine_online: boolean
}

export function UserChat({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [chat, setChat] = useState<SupportChat | null>(null)
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [presence, setPresence] = useState<Presence | null>(null)
  const [input, setInput] = useState("")
  const [state, setState] = useState<"loading" | "ready" | "not-set-up" | "offline">("loading")
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [restarted, setRestarted] = useState(false)
  const [urgent, setUrgent] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const requested = useRef(0)
  const applied = useRef(0)
  const failed = useRef<{ content: string; id: string } | null>(null)

  const refresh = useCallback(async () => {
    const request = ++requested.current
    const signal = timeoutSignal()
    const latest = await supabase
      .from("support_chats")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .abortSignal(signal)
      .maybeSingle()

    if (latest.error) {
      // Signed out elsewhere or expired: retrying would never work.
      const { data } = await supabase.auth.getSession()
      if (!data.session) return window.location.assign("/login")
      setState(isMissingTable(latest.error) ? "not-set-up" : "offline")
      return
    }

    const current = latest.data as SupportChat | null
    let rows: SupportMessage[] = []
    if (current) {
      const result = await supabase
        .from("support_messages")
        .select("*")
        .eq("chat_id", current.id)
        .order("created_at", { ascending: false })
        .limit(200)
        .abortSignal(signal)
      if (result.error) return setState("offline")
      rows = (result.data as SupportMessage[]).reverse()
    }
    const who = await supabase.rpc("listener_presence").abortSignal(signal)

    // A slow answer must not overwrite a newer one.
    if (request < applied.current) return
    applied.current = request
    setChat(current)
    setMessages((previous) =>
      current
        ? mergeMessages(
            previous.filter((m) => m.chat_id === current.id),
            rows,
          )
        : [],
    )
    if (who.data) setPresence((who.data as Presence[])[0] ?? null)
    setState("ready")
  }, [supabase, userId])

  useEffect(() => {
    if (state === "not-set-up") return
    if (state === "loading") refresh()
    const timer = setInterval(refresh, 3000)
    return () => clearInterval(timer)
  }, [refresh, state])

  // Once the helplines have appeared they stay for this visit.
  useEffect(() => {
    if (highestRecentRisk(asRiskInput(messages)) >= 2) setUrgent(true)
  }, [messages])

  /** Opens a chat, or returns the one another tab has just opened. */
  const openChat = async (): Promise<SupportChat> => {
    const made = await supabase.from("support_chats").insert({ user_id: userId }).select().single()
    if (!made.error) return made.data as SupportChat
    if (made.error.code !== "23505") throw made.error
    const open = await supabase
      .from("support_chats")
      .select("*")
      .eq("user_id", userId)
      .neq("status", "closed")
      .single()
    if (open.error) throw open.error
    return open.data as SupportChat
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = input.trim()
    // While one message is on its way, whatever is typed next stays in the box.
    if (!content || isSending || state === "loading" || state === "not-set-up") return
    // Show the helplines at once: a listener may not see this for a while.
    if (assessRisk(content) >= 2) setUrgent(true)
    setIsSending(true)
    setSendError(null)
    setRestarted(false)
    setInput("")
    const id = failed.current?.content === content ? failed.current.id : newId()
    const insert = (chatId: string) =>
      supabase
        .from("support_messages")
        .insert({ id, chat_id: chatId, sender_id: userId, sender_role: "user", content })

    try {
      let current = chat && chat.status !== "closed" ? chat : await openChat()
      setChat(current)
      let { error } = await insert(current.id)
      // The chat was ended while this was being typed: start a new one.
      if (error?.code === "42501") {
        current = await openChat()
        setChat(current)
        ;({ error } = await insert(current.id))
        // The earlier messages leave the screen with the old chat, so say why.
        if (!error) setRestarted(true)
      }
      // 23505 means an earlier try did arrive.
      if (error && error.code !== "23505") throw error
      failed.current = null
      await refresh()
    } catch (error) {
      failed.current = { content, id }
      setInput((typed) => (typed ? `${content}\n${typed}` : content))
      setSendError(
        (error as { message?: string }).message?.includes("too_many")
          ? "That was a lot in a short time. Wait a minute and send again. If it cannot wait, use Help now."
          : "Your message was not sent. Please try again. If it cannot wait, use Help now.",
      )
    } finally {
      setIsSending(false)
    }
  }

  const endChat = async () => {
    if (!chat) return
    const { error } = await supabase.rpc("close_support_chat", { p_chat_id: chat.id })
    if (error) setSendError("The chat could not be ended. Please try again.")
    await refresh()
  }

  const isOpen = chat !== null && chat.status !== "closed"
  const waitingSince = isOpen ? unansweredSince(messages) : null
  const longWait = waitingSince !== null && Date.now() - Date.parse(waitingSince) > LONG_WAIT_MS
  const nobodyOnline = presence !== null && !presence.any_online
  const listenerAway = chat?.status === "active" && presence !== null && !presence.mine_online
  const name = chat?.listener_name ?? "Your listener"
  const blocked = state === "loading" || state === "not-set-up"

  return (
    <div className="flex flex-col h-[calc(100dvh-6rem)]">
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-border">
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
          <HeartHandshake className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-foreground">Talk to a real person</h1>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {state === "loading" && "Loading..."}
            {state === "offline" && "Connection problem. Trying again..."}
            {state === "not-set-up" && "Chat is not set up yet"}
            {state === "ready" &&
              !isOpen &&
              (chat ? "This chat has ended. Write again any time. " : "") +
                (nobodyOnline ? "No listener is online right now." : chat ? "" : "A listener from our team will reply here")}
            {state === "ready" &&
              chat?.status === "waiting" &&
              (nobodyOnline
                ? "No listener is online right now. Your message is saved."
                : "Waiting for a listener. The reply will appear here.")}
            {state === "ready" &&
              chat?.status === "active" &&
              (listenerAway ? `${name} seems to have stepped away.` : `You are talking with ${name}`)}
          </p>
        </div>
        {isOpen && (
          <Button variant="ghost" size="sm" onClick={() => setConfirmEnd(true)}>
            End chat
          </Button>
        )}
        {/* On small screens the top bar already has this button. */}
        <HelpNow className="hidden lg:inline-flex" />
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        {state === "not-set-up" ? (
          <p className="text-sm text-muted-foreground">
            The database for this chat has not been created. Run <code>scripts/003-human-chat.sql</code> in the Supabase
            SQL editor, then reload this page.
          </p>
        ) : messages.length === 0 && state === "ready" ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-4">
            <h2 className="text-xl font-semibold text-foreground mb-2">You can start anywhere</h2>
            <p className="max-w-md text-muted-foreground">
              Write what is on your mind. A real person will read it and reply. It may take a while, so if it cannot wait,
              use Help now. Your messages are saved, and our listeners can read them.
            </p>
            {SHOW_AI_HELPER && (
              <Link href="/ai-chat" className="mt-4 text-sm text-primary underline">
                While you wait, try the AI helper (not a person)
              </Link>
            )}
          </div>
        ) : (
          <MessageList messages={messages} mine="user" />
        )}
      </div>

      {urgent ? (
        <>
          <CrisisCard />
          {(chat?.status !== "active" || listenerAway || longWait) && (
            <p className="mb-2 text-sm font-medium text-destructive">
              A listener may not see your message right away. Please call now.
            </p>
          )}
        </>
      ) : (
        waitingSince !== null &&
        (longWait || nobodyOnline || listenerAway) && (
          <p className="mb-2 text-sm text-muted-foreground">
            No one has replied yet. If it cannot wait, call Tele-MANAS{" "}
            <a href="tel:14416" className="font-semibold text-primary underline">
              14416
            </a>{" "}
            (free, 24x7) or{" "}
            <a href="tel:112" className="font-semibold text-primary underline">
              112
            </a>
            .
          </p>
        )
      )}
      {restarted && (
        <p role="status" className="mb-2 text-sm text-muted-foreground">
          The earlier chat had ended, so your message started a new one.
        </p>
      )}
      {sendError && (
        <p role="alert" className="mb-2 text-sm text-destructive">
          {sendError}
        </p>
      )}

      <form onSubmit={send} className="flex gap-3">
        <Textarea
          value={input}
          maxLength={2000}
          aria-label="Your message"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // With Hindi and other input methods, Enter picks a word. It must not send.
            if (e.nativeEvent.isComposing || e.keyCode === 229) return
            if (e.key === "Enter" && !e.shiftKey) send(e)
          }}
          placeholder="Share what's on your mind..."
          className="min-h-[60px] max-h-[120px] resize-none bg-card"
          disabled={blocked}
        />
        <Button
          type="submit"
          size="icon"
          className="h-[60px] w-[60px] flex-shrink-0"
          disabled={blocked || isSending || !input.trim()}
        >
          <Send className="h-5 w-5" />
          <span className="sr-only">Send message</span>
        </Button>
      </form>

      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              {waitingSince
                ? "Your last message has not been answered. If you end now, nobody will reply to it."
                : "You can start a new one any time."}
              {urgent && " If you are in danger, call 14416 or 112."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep chatting</AlertDialogCancel>
            <AlertDialogAction onClick={endChat}>End chat</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
