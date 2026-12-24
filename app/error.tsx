"use client"

import { startTransition } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HelpNow } from "@/components/safety/help-now"

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter()

  // reset() alone would show the same failed result again; refresh() asks the server afresh.
  const retry = () => {
    startTransition(() => {
      router.refresh()
      reset()
    })
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-sm space-y-4 text-center">
        <h1 className="text-xl font-semibold text-foreground">This page could not load</h1>
        <p className="text-muted-foreground">
          Something went wrong on our side. This does not mean your saved entries are gone. Please try again in a moment.
        </p>
        {/* The sidebar is not shown here, so keep the helplines within reach. */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button size="sm" onClick={retry}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Retry
          </Button>
          <HelpNow />
        </div>
      </div>
    </main>
  )
}
