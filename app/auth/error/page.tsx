import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Heart, AlertCircle } from "lucide-react"
import Link from "next/link"

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams
  const isReset = reason === "reset"
  const message = isReset
    ? "That password link did not work. It may have expired, been used already, or been opened in a different browser from the one where you asked for it. Please ask for a new one."
    : reason === "expired"
      ? "That email link has expired or was already used. Try signing in. If that does not work, sign up again to get a new link."
      : "We could not sign you in with that link. Please try signing in, or try again in a little while."

  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-gradient-to-b from-secondary/50 to-background p-6 md:p-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-2xl font-semibold text-foreground">MindfulAI</span>
          </div>
          <Card className="border-border/50 shadow-lg">
            <CardHeader className="text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
              <CardTitle className="text-2xl">That link did not work</CardTitle>
              <CardDescription className="text-base mt-2">{message}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Link href={isReset ? "/forgot-password" : "/login"}>
                <Button className="w-full">{isReset ? "Get a new link" : "Go to sign in"}</Button>
              </Link>
              <Link href="/">
                <Button variant="outline" className="w-full bg-transparent">
                  Return Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}