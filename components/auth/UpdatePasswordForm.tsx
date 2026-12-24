"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { isAuthSessionMissingError } from "@supabase/supabase-js"
import { MIN_PASSWORD_LENGTH, updatePassword } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { AlertCircle, Loader2, Heart } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { HelpNow } from "@/components/safety/help-now"

const SAVE_FAILED = "We could not save your new password. Please check your connection and try again."

export function UpdatePasswordForm({ email }: { email?: string }) {
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  // Nobody signed in means the emailed link did not work or has run out.
  const [expired, setExpired] = useState(!email)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      return
    }

    setIsLoading(true)
    try {
      const { error } = await updatePassword(password)
      if (!error) setSaved(true)
      else if (
        isAuthSessionMissingError(error) ||
        error.status === 401 ||
        error.status === 403 ||
        error.code === "reauthentication_needed"
      )
        setExpired(true)
      // These two messages from Supabase say what to change.
      else if (error.code === "weak_password" || error.code === "same_password") setError(error.message)
      else setError(SAVE_FAILED)
    } catch {
      setError(SAVE_FAILED)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-accent/20">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-4">
            <Heart className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">
            {saved ? "Password saved" : expired ? "This link has expired" : "Choose a new password"}
          </CardTitle>
          <CardDescription>
            {saved
              ? "Your new password is ready, and you are signed in."
              : expired
                ? "This password link has expired or was already used. Ask for a new one and open it in this browser."
                : `For ${email}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {saved ? (
            <Button asChild className="w-full">
              <Link href="/dashboard">Go to dashboard</Link>
            </Button>
          ) : expired ? (
            <Button asChild className="w-full">
              <Link href="/forgot-password">Get a new link</Link>
            </Button>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="password">New password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">Minimum {MIN_PASSWORD_LENGTH} characters</p>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save new password"
                )}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="flex-col gap-3">
          <HelpNow />
        </CardFooter>
      </Card>
    </div>
  )
}
