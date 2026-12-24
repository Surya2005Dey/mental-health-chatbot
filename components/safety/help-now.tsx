"use client"

import { LifeBuoy, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { HELPLINES, OUTSIDE_INDIA_URL, type Helpline } from "@/lib/safety/helplines"
import { cn } from "@/lib/utils"

/** The list of numbers. It is hard-coded, so it works when the AI or database is down. */
export function HelplineList({ helplines = HELPLINES }: { helplines?: Helpline[] }) {
  return (
    <ul className="space-y-2">
      {helplines.map((line) => (
        <li key={line.name} className="rounded-lg border border-border bg-card p-3">
          <p className="text-sm font-medium text-foreground">{line.name}</p>
          <p className="text-xs text-muted-foreground">{line.hours}</p>
          <div className="mt-1 flex flex-wrap gap-3">
            {line.numbers.map((n) => (
              <a key={n.tel} href={`tel:${n.tel}`} className="inline-flex items-center gap-1 font-semibold text-primary underline">
                <Phone className="h-3.5 w-3.5" />
                {n.label}
              </a>
            ))}
          </div>
        </li>
      ))}
      <li className="text-xs text-muted-foreground">
        Outside India: call your local emergency number, or visit{" "}
        <a href={OUTSIDE_INDIA_URL} target="_blank" rel="noreferrer" className="text-primary underline">
          findahelpline.com
        </a>
      </li>
    </ul>
  )
}

export function HelpNow({ className }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={cn("border-destructive/40 text-destructive hover:text-destructive", className)}>
          <LifeBuoy className="h-4 w-4 mr-1.5" />
          Help now
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Talk to someone now</DialogTitle>
          <DialogDescription>You do not have to handle this alone. These are real people.</DialogDescription>
        </DialogHeader>
        <HelplineList />
      </DialogContent>
    </Dialog>
  )
}
