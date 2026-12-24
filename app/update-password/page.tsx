import { UpdatePasswordForm } from "@/components/auth/UpdatePasswordForm"
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"

// People arrive here from the reset email, already signed in by /api/auth.
export default async function UpdatePasswordPage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return <UpdatePasswordForm email={user?.email} />
}
