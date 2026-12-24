import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Heart, Mail } from "lucide-react"

export default function SignUpSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-accent/20">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Mail className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Check Your Email</CardTitle>
          <CardDescription>For a new account, we have sent a confirmation link to your email</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-accent/50 rounded-lg p-4">
            <p className="text-sm text-muted-foreground">
              Click the link in your email to verify your account. The link expires after a while, so use it soon. If
              your email is already registered, no new email is sent, so just sign in.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/login">
              <Button className="w-full">
                <Heart className="h-4 w-4 mr-2" />
                Go to Login
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="w-full bg-transparent">
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
