// Authentication utilities
import { createClient } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"

// Used by sign-up and by the new-password page, so the rule is the same in both.
export const MIN_PASSWORD_LENGTH = 6

export async function signIn(email: string, password: string) {
  const supabase = createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export async function signUp(email: string, password: string, displayName?: string, adultConfirmedAt?: string) {
  const supabase = createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // The confirmation link must come back to /api/auth, which signs the person in.
      emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/api/auth`,
      // Only the fact and time of the age check are kept, not the date of birth.
      data: { display_name: displayName, adult_confirmed_at: adultConfirmedAt },
    },
  })
  return { data, error }
}

export async function requestPasswordReset(email: string) {
  const supabase = createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/api/auth?next=/update-password`,
  })
  return { error }
}

export async function updatePassword(password: string) {
  const supabase = createClient()
  const { error } = await supabase.auth.updateUser({ password })
  return { error }
}

export async function signOut() {
  const supabase = createClient()
  const { error } = await supabase.auth.signOut()
  return { error }
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export function getDisplayName(user: User): string {
  return user.user_metadata?.display_name || user.email?.split("@")[0] || "User"
}
