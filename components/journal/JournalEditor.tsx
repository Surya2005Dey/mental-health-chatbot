"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createJournalEntry, deleteJournalEntry } from "@/lib/journal"
import type { JournalEntry, MoodLabel } from "@/utils/constants"
import { MOOD_CONFIG } from "@/utils/constants"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Plus, BookOpen, Loader2, Trash2, Calendar } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDate } from "@/utils/formatDate"

interface JournalEditorProps {
  journalEntries: JournalEntry[]
  userId: string
}

export function JournalEditor({ journalEntries, userId }: JournalEditorProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null)
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [moodScore, setMoodScore] = useState<MoodLabel | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [deleteFailedId, setDeleteFailedId] = useState<string | null>(null)
  const router = useRouter()

  // Closing keeps the draft; only the old error message is cleared.
  const handleCreateOpenChange = (open: boolean) => {
    setIsCreating(open)
    if (!open) setSaveFailed(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setIsLoading(true)
    setSaveFailed(false)

    try {
      const { error } = await createJournalEntry(userId, title, content, moodScore || undefined)
      if (error) throw error

      setTitle("")
      setContent("")
      setMoodScore(null)
      setIsCreating(false)
      router.refresh()
    } catch (error) {
      console.error("Error creating journal entry:", error)
      setSaveFailed(true)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (entryId: string) => {
    setIsDeleting(true)
    setDeleteFailedId(null)

    try {
      const { error } = await deleteJournalEntry(entryId)
      if (error) throw error

      setSelectedEntry(null)
      router.refresh()
    } catch (error) {
      console.error("Error deleting journal entry:", error)
      setDeleteFailedId(entryId)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Journal</h1>
          <p className="text-muted-foreground mt-1">Write and reflect on your thoughts and feelings</p>
        </div>
        <Dialog open={isCreating} onOpenChange={handleCreateOpenChange}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[85dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Journal Entry</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Input
                  placeholder="Entry title..."
                  value={title}
                  maxLength={300}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-background"
                />
              </div>
              <div>
                <Textarea
                  placeholder="What's on your mind? Write freely..."
                  value={content}
                  maxLength={50000}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-[200px] bg-background"
                />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-2">How are you feeling? (optional)</p>
                <div className="flex gap-2 flex-wrap">
                  {(Object.entries(MOOD_CONFIG) as [MoodLabel, (typeof MOOD_CONFIG)[MoodLabel]][]).map(
                    ([key, config]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setMoodScore(moodScore === key ? null : key)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all",
                          moodScore === key
                            ? "bg-primary text-primary-foreground"
                            : "bg-accent text-accent-foreground hover:bg-accent/80",
                        )}
                      >
                        <span>{config.emoji}</span>
                        <span>{config.label}</span>
                      </button>
                    ),
                  )}
                </div>
              </div>
              {saveFailed && (
                <p role="alert" className="text-sm text-destructive">
                  We couldn&apos;t save your entry just now. Your words are still here, so you can try again.
                </p>
              )}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 bg-transparent"
                  onClick={() => handleCreateOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isLoading || !title.trim() || !content.trim()}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Entry"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {journalEntries.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="py-16">
            <div className="text-center">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <BookOpen className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Start Your Journal</h3>
              <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                Journaling is a powerful tool for self-reflection. Write your first entry to begin.
              </p>
              <Button onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Entry
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {journalEntries.map((entry) => (
            <Dialog
              key={entry.id}
              open={selectedEntry?.id === entry.id}
              onOpenChange={(open) => {
                if (open) return
                setSelectedEntry(null)
                setDeleteFailedId(null)
              }}
            >
              <DialogTrigger asChild>
                <Card
                  className="bg-card border-border cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedEntry(entry)}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base line-clamp-1">{entry.title}</CardTitle>
                      {entry.mood_score && (
                        <span className="text-lg flex-shrink-0">
                          {
                            MOOD_CONFIG[
                              Object.keys(MOOD_CONFIG).find(
                                (k) => MOOD_CONFIG[k as MoodLabel].score === entry.mood_score,
                              ) as MoodLabel
                            ]?.emoji
                          }
                        </span>
                      )}
                    </div>
                    <CardDescription className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(entry.created_at, "long")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-3">{entry.content}</p>
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg max-h-[85dvh] overflow-y-auto">
                <DialogHeader className="min-w-0">
                  <div className="flex items-start justify-between gap-4 pr-8">
                    <DialogTitle className="text-xl min-w-0 break-words">{entry.title}</DialogTitle>
                    {entry.mood_score && (
                      <span className="text-2xl">
                        {
                          MOOD_CONFIG[
                            Object.keys(MOOD_CONFIG).find(
                              (k) => MOOD_CONFIG[k as MoodLabel].score === entry.mood_score,
                            ) as MoodLabel
                          ]?.emoji
                        }
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{formatDate(entry.created_at, "long")}</p>
                </DialogHeader>
                <div className="mt-4 min-w-0">
                  <p className="text-foreground whitespace-pre-wrap break-words leading-relaxed">{entry.content}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-border space-y-3">
                  {deleteFailedId === entry.id && (
                    <p role="alert" className="text-sm text-destructive">
                      We couldn&apos;t delete this entry just now. Please try again.
                    </p>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 bg-transparent"
                        disabled={isDeleting}
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Entry
                          </>
                        )}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
                        <AlertDialogDescription>
                          It will be removed for good. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep entry</AlertDialogCancel>
                        <AlertDialogAction
                          className={buttonVariants({ variant: "destructive" })}
                          onClick={() => handleDelete(entry.id)}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </DialogContent>
            </Dialog>
          ))}
        </div>
      )}
    </div>
  )
}
