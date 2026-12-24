import type React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { HelpNow } from "@/components/safety/help-now"
import { Heart, MessageCircle, BarChart3, BookOpen, Shield, Sparkles, LifeBuoy } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-secondary/50 to-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold text-foreground">MindfulAI</span>
          </div>
          <nav className="flex items-center gap-2 sm:gap-4">
            <HelpNow />
            <Link href="/login">
              <Button variant="ghost">Login</Button>
            </Link>
            {/* Hidden on small phones so the header fits; the button below the headline does the same job. */}
            <Link href="/register" className="hidden sm:block">
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            Your Safe Space for Emotional Wellness
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 text-balance">
            Talk to a Real Person
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-8 text-pretty max-w-2xl mx-auto">
            Chat with a human listener, track your moods, keep a journal, and find simple self-care ideas. For adults
            18 and older.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="w-full sm:w-auto">
                Start Your Journey
              </Button>
            </Link>
            <Link href="#features">
              <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Features Built for Your Wellbeing</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Everything you need to understand and improve your emotional health, all in one place.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard
            icon={<MessageCircle className="h-6 w-6" />}
            title="Real Person Chat"
            description="Write what is on your mind and a human listener replies. No bots. Replies can take a while."
          />
          <FeatureCard
            icon={<BarChart3 className="h-6 w-6" />}
            title="Mood Tracking"
            description="Log how you feel each day. Visualize trends and patterns over time."
          />
          <FeatureCard
            icon={<LifeBuoy className="h-6 w-6" />}
            title="Help Now"
            description="Indian crisis helplines one tap away, for the moments that cannot wait."
          />
          <FeatureCard
            icon={<BookOpen className="h-6 w-6" />}
            title="Personal Journal"
            description="Write private reflections and track your thoughts. Perfect for self-discovery and emotional processing."
          />
          <FeatureCard
            icon={<Heart className="h-6 w-6" />}
            title="Self-Care Suggestions"
            description="Receive personalized wellness tips based on your mood history and emotional patterns."
          />
          <FeatureCard
            icon={<Shield className="h-6 w-6" />}
            title="Privacy First"
            description="Other users cannot see your journal or mood entries. Chat messages are read by our listeners so they can reply."
          />
        </div>
      </section>

      {/* Disclaimer Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="bg-accent/50 border border-accent rounded-2xl p-8 text-center max-w-3xl mx-auto">
          <Shield className="h-10 w-10 text-accent-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-3">Important Notice</h3>
          <p className="text-muted-foreground text-sm">
            MindfulAI is designed for emotional awareness and early support, not medical diagnosis or treatment. If
            you&apos;re experiencing a mental health crisis, please contact a healthcare professional or crisis helpline
            immediately.
          </p>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="bg-primary rounded-3xl p-8 md:p-12 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            Start Your Wellness Journey Today
          </h2>
          <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto">
            Track how you feel, write things down, and talk to a person when you need to.
          </p>
          <Link href="/register">
            <Button size="lg" variant="secondary" className="bg-background text-foreground hover:bg-background/90">
              Create Free Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>&copy; 2026 MindfulAI. All rights reserved.</p>
          <p className="mt-2">Built with care for your mental wellbeing.</p>
          <p className="mt-2">
            <Link href="/privacy" className="underline hover:text-foreground">
              How we handle your data
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-shadow">
      <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  )
}
