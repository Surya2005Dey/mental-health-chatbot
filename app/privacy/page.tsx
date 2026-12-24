import type { Metadata } from "next"
import Link from "next/link"
import { HelpNow } from "@/components/safety/help-now"
import { CONTACT_EMAIL, SHOW_AI_HELPER } from "@/utils/constants"

export const metadata: Metadata = { title: "How we handle your data - MindfulAI" }

// Keep this page true. If the app starts collecting or sharing something new, say so here first.
const SECTIONS: { title: string; lines: string[] }[] = [
  {
    title: "What we keep",
    lines: [
      "Your email, the name you gave, and the time you confirmed you are 18 or older. We do not keep your date of birth.",
      "What you write: chat messages, mood logs and journal entries.",
      ...(SHOW_AI_HELPER ? ["Messages to the AI helper, if you use it."] : []),
    ],
  },
  {
    title: "Who can see it",
    lines: [
      "Your mood logs and journal are not shown to other users or to listeners.",
      "While you are waiting, any listener can read your chat. Once one takes it, that listener can read it, and can still read it after it ends.",
      "The people who run this service can reach the database. They should only look to keep the service working or to keep someone safe.",
      "The app checks your messages for words about self-harm, so it can show helplines and move urgent chats up the listeners' list.",
    ],
  },
  {
    title: "Companies that help run this",
    lines: [
      "Supabase stores your account and what you write, on servers in Mumbai.",
      "Vercel hosts this website. Pages that show your mood logs and journal are put together on its servers, so what is on them passes through Vercel.",
      "Vercel Analytics counts page visits. It does not receive what you write.",
      ...(SHOW_AI_HELPER ? ["Google writes the AI helper's replies, so your messages to it are sent to Google."] : []),
    ],
  },
]

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl px-4 py-8 space-y-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="text-sm text-primary underline">
            Back
          </Link>
          <HelpNow />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">How we handle your data</h1>
          <p className="text-muted-foreground">
            This is a place to talk and take care of yourself. It is not a medical service or a replacement for a doctor.
            If you are in danger, call 14416 or 112.
          </p>
        </div>
        {SECTIONS.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {section.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">Your choices</h2>
          <p className="text-muted-foreground">
            You can{" "}
            <Link href="/account" className="text-primary underline">
              download your data or delete your account
            </Link>{" "}
            at any time. Deleting removes your account and everything you wrote.
          </p>
          {CONTACT_EMAIL && (
            <p className="text-muted-foreground">
              Questions or complaints:{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">
                {CONTACT_EMAIL}
              </a>
            </p>
          )}
        </section>
        <p className="text-xs text-muted-foreground">Last updated 25 December 2026.</p>
      </div>
    </main>
  )
}
