"use client"

import { Phone } from "lucide-react"
import { HELPLINES } from "@/lib/safety/helplines"

/** Short card pinned above the message box when someone may be in danger. */
export function CrisisCard() {
  const [teleManas, emergency] = HELPLINES
  return (
    <div role="alert" className="mb-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
      <p className="text-sm font-medium text-foreground">You matter. Please talk to a person now.</p>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {[teleManas, emergency].map((line) => (
          <a key={line.name} href={`tel:${line.numbers[0].tel}`} className="inline-flex items-center gap-1 font-semibold text-destructive underline">
            <Phone className="h-3.5 w-3.5" />
            {line.name}: {line.numbers[0].label}
          </a>
        ))}
      </div>
    </div>
  )
}
