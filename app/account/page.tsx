import { redirect } from "next/navigation"
import Link from "next/link"
import { AccountActions } from "@/components/account/account-actions"
import { Sidebar } from "@/components/layout/Sidebar"
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server"

export default async function AccountPage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  return (
    <Sidebar user={user}>
      <div className="max-w-xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Privacy & account</h1>
          <p className="text-muted-foreground">
            Signed in as {user.email}.{" "}
            <Link href="/privacy" className="text-primary underline">
              How we handle your data
            </Link>
          </p>
        </div>
        <AccountActions userId={user.id} email={user.email ?? ""} />
      </div>
    </Sidebar>
  )
}
