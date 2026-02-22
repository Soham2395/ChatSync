"use client";

import { SignedIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { HeroSection, LogosSection } from "@/components/ui/hero-1";
import { Header } from "@/components/ui/header-1";
import { Shield, Zap, Users, MessageCircle, Sparkles, Lock } from "lucide-react";

function AuthenticatedRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.push("/chat");
  }, [router]);
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Loading your chats...</p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex w-full flex-col">
      <Header />
      <main className="grow">
        <SignedIn>
          <AuthenticatedRedirect />
        </SignedIn>

        <HeroSection />
        <LogosSection />

        {/* Features Section */}
        <section id="features" className="mx-auto w-full max-w-5xl px-4 py-20">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              Everything you need to stay connected
            </h2>
            <p className="mx-auto max-w-2xl text-muted-foreground">
              A full-featured messaging platform built with modern tech for blazing-fast, real-time communication.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<Zap className="h-5 w-5" />}
              title="Real-time Messages"
              description="Powered by Convex subscriptions for instant, zero-latency message delivery."
            />
            <FeatureCard
              icon={<Users className="h-5 w-5" />}
              title="Group Chats"
              description="Create groups, add members, and collaborate with your entire team."
            />
            <FeatureCard
              icon={<Shield className="h-5 w-5" />}
              title="Secure Auth"
              description="Enterprise-grade authentication by Clerk with social login support."
            />
            <FeatureCard
              icon={<MessageCircle className="h-5 w-5" />}
              title="Typing Indicators"
              description="See when others are typing with live, animated indicators."
            />
            <FeatureCard
              icon={<Sparkles className="h-5 w-5" />}
              title="Emoji Reactions"
              description="React to messages with emoji — toggle reactions and see counts."
            />
            <FeatureCard
              icon={<Lock className="h-5 w-5" />}
              title="Online Status"
              description="See who's online with real-time presence indicators."
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 py-8 text-center text-sm text-muted-foreground">
        <p>© 2025 ChatSync. Built with Next.js, Convex & Clerk.</p>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="group rounded-2xl border border-border/50 bg-card/50 p-6 backdrop-blur-sm transition-all hover:border-orange-500/30 hover:bg-card hover:shadow-lg hover:shadow-orange-500/5">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/10 to-rose-600/10 text-orange-500 transition-colors group-hover:from-orange-500/20 group-hover:to-rose-600/20">
        {icon}
      </div>
      <h3 className="mb-1 font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
