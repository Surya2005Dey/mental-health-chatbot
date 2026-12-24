"use client"

import type { UserAlert } from "@/utils/constants"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertTriangle, Info, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface AlertCardProps {
  alert: UserAlert
}

export function AlertCard({ alert }: AlertCardProps) {
  const router = useRouter()

  const handleDismiss = async () => {
    const supabase = createClient()
    await supabase.from("user_alerts").update({ is_read: true }).eq("id", alert.id)
    router.refresh()
  }

  const isWarning = alert.alert_type === "mood_decline"

  return (
    <Alert variant={isWarning ? "destructive" : "default"} className="relative">
      {isWarning ? <AlertTriangle className="h-4 w-4" /> : <Info className="h-4 w-4" />}
      <AlertTitle className="pr-8">{isWarning ? "Mood Alert" : "Notice"}</AlertTitle>
      <AlertDescription>{alert.message}</AlertDescription>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-2 h-6 w-6"
        onClick={handleDismiss}
        aria-label="Dismiss alert"
      >
        <X className="h-4 w-4" />
      </Button>
    </Alert>
  )
}
