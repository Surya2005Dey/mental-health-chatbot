import { LoginForm } from "@/components/auth/LoginForm"

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ confirmed?: string }> }) {
  const { confirmed } = await searchParams
  return <LoginForm emailConfirmed={confirmed === "1"} />
}
