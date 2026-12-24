"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { HelpNow, HelplineList } from "@/components/safety/help-now"
import { isAdult } from "@/lib/safety/age"
import { CHILD_HELPLINE, HELPLINES } from "@/lib/safety/helplines"
import { createClient } from "@/lib/supabase/client"

export function UnderAgeNotice() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        This app is only for people 18 and older for now. What you are feeling still matters. Please talk to a parent,
        teacher or another adult you trust, or call one of these:
      </p>
      <HelplineList helplines={[CHILD_HELPLINE, HELPLINES[0], HELPLINES[1]]} />
    </div>
  )
}

/** Shown once to accounts that have not confirmed their age. The date of birth is not stored. */
export function AgeGate() {
  const [dob, setDob] = useState("")
  const [underAge, setUnderAge] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!isAdult(dob)) {
      setUnderAge(true)
      return
    }
    setIsSaving(true)
    const { error } = await createClient().auth.updateUser({ data: { adult_confirmed_at: new Date().toISOString() } })
    setIsSaving(false)
    if (error) setError("Could not save. Please try again.")
    else router.refresh()
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>One quick check</CardTitle>
        <CardDescription>Enter your date of birth to use chat. We do not store it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {underAge ? (
          <UnderAgeNotice />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="dob">Date of birth</Label>
              <Input id="dob" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex items-center justify-between gap-3">
              <HelpNow />
              <Button type="submit" disabled={isSaving || !dob}>
                {isSaving ? "Saving..." : "Continue"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
