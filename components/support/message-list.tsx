"use client"

import { useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import type { SupportMessage } from "@/lib/support/chat"
import { cn } from "@/lib/utils"

/** The time, with the date too when it was not today. */
export function formatWhen(iso: string): string {
  const date = new Date(iso)
  const time = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
  if (date.toDateString() === new Date().toDateString()) return time
  return `${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${time}`
}

/** Bubbles for a real-person chat. "mine" says which side is shown on the right. */
export function MessageList({ messages, mine }: { messages: SupportMessage[]; mine: "user" | "listener" }) {
  const endRef = useRef<HTMLDivElement>(null)
  const lastId = messages[messages.length - 1]?.id

  // Scroll only when a new message arrives, not on every refresh.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }, [lastId])

  return (
    <div className="space-y-3">
      {messages.map((message) => (
        <div key={message.id} className={cn("flex", message.sender_role === mine ? "justify-end" : "justify-start")}>
          <Card
            className={cn(
              "max-w-[80%] p-3",
              message.sender_role === mine ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border",
            )}
          >
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.content}</p>
            <p className="mt-1 text-[10px] opacity-60">{formatWhen(message.created_at)}</p>
          </Card>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  )
}
