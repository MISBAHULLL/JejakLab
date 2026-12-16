"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";

interface AdminLoginClientProps {
  readonly nextPath: string;
  readonly isDevelopment: boolean;
}

export function AdminLoginClient({
  nextPath,
  isDevelopment,
}: AdminLoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json()) as {
        authenticated?: boolean;
        error?: string;
      };

      if (!response.ok || !data.authenticated) {
        setErrorMessage(data.error ?? "Invalid email or password.");
        return;
      }

      // Redirect aman ke tujuan internal (/admin) dan segarkan Server Component state
      router.replace(nextPath);
      router.refresh();
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      {/* Header Minimal */}
      <header className="border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="site-container flex items-center justify-between gap-4 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-subtle px-3.5 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>

          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/hero/Icon.png"
              alt="JejakLab icon"
              width={28}
              height={56}
              className="h-8 w-auto object-contain dark:invert"
            />
            <span className="text-sm font-extrabold tracking-[0.22em] uppercase text-ink">
              JEJAKLAB.
            </span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      {/* Center Login Card */}
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Obsidian Top-Left Purple Glow Banner */}
          <div className="relative overflow-hidden rounded-t-2xl border border-b-0 border-white/10 bg-[#07070b] p-6 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -left-16 h-56 w-64 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(216,180,254,0.55)_0%,rgba(147,51,234,0.32)_38%,rgba(88,28,135,0.1)_65%,transparent_80%)] blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                backgroundSize: "32px 32px",
                maskImage:
                  "radial-gradient(circle at 20% 25%, black 0%, transparent 72%)",
                WebkitMaskImage:
                  "radial-gradient(circle at 20% 25%, black 0%, transparent 72%)",
              }}
            />

            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-white/90">
                <Lock className="h-3 w-3 text-purple-300" />
                <span>Protected Studio</span>
              </span>

              <Image
                src="/images/hero/Icon.png"
                alt="JejakLab mark"
                width={20}
                height={40}
                className="h-6 w-auto object-contain opacity-80 invert"
              />
            </div>

            <h1 className="relative z-10 mt-4 text-2xl font-black tracking-[0.16em] uppercase text-white">
              Admin Sign In
            </h1>
            <p className="relative z-10 mt-1 text-xs text-white/60">
              Authenticate to manage JejakLab products, media, shorts, reviews,
              and customer orders.
            </p>
          </div>

          {/* Form Panel */}
          <form
            onSubmit={handleSubmit}
            className="rounded-b-2xl border border-line bg-surface-subtle p-6 sm:p-7"
          >
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-500"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jejaklab.dev"
                  className="mt-1.5 w-full border-b border-line bg-transparent pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[10px] font-bold tracking-[0.16em] uppercase text-ink"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full border-b border-line bg-transparent pr-9 pb-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-0 right-0 p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-xs font-extrabold tracking-[0.18em] uppercase text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Enter Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            {isDevelopment && (
              <p className="mt-4 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[11px] leading-relaxed text-ink-muted">
                <strong className="text-ink">Dev default:</strong>{" "}
                <code>admin@jejaklab.dev</code> /{" "}
                <code>jejaklab-admin</code> (ubah lewat{" "}
                <code>.env.local</code>).
              </p>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
