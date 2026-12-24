// Auth API route - where the links in Supabase emails land
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

// These mean Supabase accepted the link but this browser cannot be signed in with it,
// usually because it was opened on another device or a while after signing up.
const SIGN_IN_INSTEAD = [
  "pkce_code_verifier_not_found",
  "bad_code_verifier",
  "flow_state_not_found",
  "flow_state_expired",
]

// `next` may only be a path on this site, so a crafted link cannot send people elsewhere.
// "//x" and "/\x" leave the site, and so can hidden tabs or newlines, which browsers drop.
function safeNext(next: string | null) {
  return next && /^\/(?![/\\])[\x21-\x7e]*$/.test(next) ? next : null
}

// redirect() keeps the address relative, so people stay on the host they arrived on.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const code = params.get("code")
  const next = safeNext(params.get("next"))
  const isPasswordReset = next === "/update-password"

  // Supabase reports problems such as an expired link in the address. The error page gets
  // a keyword only, never their text, so a made-up link cannot put words on our site.
  const providerError = params.get("error_code") || params.get("error")
  if (providerError) {
    if (isPasswordReset) redirect("/auth/error?reason=reset")
    redirect(providerError === "otp_expired" ? "/auth/error?reason=expired" : "/auth/error")
  }

  if (code) {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      if (isPasswordReset) redirect("/auth/error?reason=reset")
      // The email is confirmed before Supabase sends people here, so they can just sign in.
      redirect(SIGN_IN_INSTEAD.includes(error.code ?? "") ? "/login?confirmed=1" : "/auth/error")
    }
  }

  redirect(next ?? "/dashboard")
}
