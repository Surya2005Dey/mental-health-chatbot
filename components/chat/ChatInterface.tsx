"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Send, Bot, User, AlertCircle, Loader2 } from "lucide-react"
import { CrisisCard } from "@/components/safety/crisis-card"
import { HelpNow } from "@/components/safety/help-now"
import { assessRisk, type RiskLevel } from "@/lib/safety/risk"
import { createClient } from "@/lib/supabase/client"
import { timeoutSignal } from "@/lib/support/chat"
import type { ChatMessage } from "@/lib/types"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
}

interface ChatInterfaceProps {
  initialMessages?: ChatMessage[]
  initialRisk?: RiskLevel
  initialSwearing?: boolean
}

export function ChatInterface({ initialMessages = [], initialRisk = 0, initialSwearing = false }: ChatInterfaceProps) {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>(
    initialMessages.map((msg) => ({
      id: msg.id,
      role: msg.role as "user" | "assistant",
      content: msg.content,
    })),
  )
  const [isLoading, setIsLoading] = useState(false)
  const [atRisk, setAtRisk] = useState(initialRisk >= 2)
  const [swearing, setSwearing] = useState(initialSwearing)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const toggleSwearing = async (value: boolean) => {
    setSwearing(value)
    const { error } = await createClient().auth.updateUser({ data: { swearing: value } })
    if (error) setSwearing(!value)
  }

  const addReply = (content: string) => {
    setMessages((prev) => [...prev, { id: `reply-${Date.now()}`, role: "assistant", content }])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || isLoading) return

    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, role: "user", content: text }])
    setInput("")
    setIsLoading(true)
    // Show the helplines at once, even if the server cannot be reached.
    if (assessRisk(text) >= 2) setAtRisk(true)

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
        signal: timeoutSignal(35_000),
      })

      if (response.status === 401) {
        window.location.assign("/login")
        return
      }
      if (Number(response.headers.get("X-Risk-Level")) >= 2) setAtRisk(true)
      if (!response.ok) throw new Error(`Chat request failed: ${response.status}`)

      addReply(await response.text())
    } catch {
      addReply("I could not reply just now. Please try again. If it cannot wait, use Help now.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // With Hindi and other input methods, Enter picks a word. It must not send.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] max-h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-border">
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
          <Bot className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-foreground">AI helper</h1>
          <p className="text-sm text-muted-foreground">This is an AI, not a person or a therapist</p>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="swearing" checked={swearing} onCheckedChange={toggleSwearing} />
          <Label htmlFor="swearing" className="text-sm text-muted-foreground">
            Gali mode
          </Label>
        </div>
        <HelpNow className="hidden lg:inline-flex" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Bot className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">Say what is on your mind</h2>
            <p className="text-muted-foreground max-w-md mb-6">
              Feel free to share your thoughts and feelings. There is no wrong way to start.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
              {[
                "I'm feeling stressed today",
                "I need someone to talk to",
                "Help me process my emotions",
                "I'm grateful for something",
              ].map((prompt) => (
                <Button
                  key={prompt}
                  variant="outline"
                  className="text-left justify-start h-auto py-3 px-4 bg-card"
                  onClick={() => {
                    setInput(prompt)
                    textareaRef.current?.focus()
                  }}
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={cn("flex gap-3", message.role === "user" ? "justify-end" : "justify-start")}>
            {message.role === "assistant" && (
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-primary" />
              </div>
            )}
            <Card
              className={cn(
                "max-w-[80%] p-4",
                message.role === "user" ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border",
              )}
            >
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
            </Card>
            {message.role === "user" && (
              <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                <User className="h-4 w-4 text-secondary-foreground" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Bot className="h-4 w-4 text-primary" />
            </div>
            <Card className="bg-card border-border p-4">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Thinking...</span>
              </div>
            </Card>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {atRisk && <CrisisCard />}

      {/* Disclaimer */}
      <div className="flex items-center gap-2 py-2 px-3 bg-accent/50 rounded-lg mb-3 text-xs text-muted-foreground">
        <AlertCircle className="h-3 w-3 flex-shrink-0" />
        <span>Support, not medical advice. In a crisis, call Tele-MANAS 14416 or 112.</span>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-3">
        <Textarea
          ref={textareaRef}
          value={input}
          maxLength={2000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Share what's on your mind..."
          className="min-h-[60px] max-h-[120px] resize-none bg-card"
          disabled={isLoading}
        />
        <Button type="submit" size="icon" className="h-[60px] w-[60px] flex-shrink-0" disabled={isLoading || !input.trim()}>
          <Send className="h-5 w-5" />
          <span className="sr-only">Send message</span>
        </Button>
      </form>
    </div>
  )
}
