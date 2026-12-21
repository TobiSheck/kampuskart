import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuthActions } from "@/components/auth-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-5 py-10 md:px-6 md:py-16", className)}>
      {children}
    </div>
  );
}

export function PageTitle({
  eyebrow,
  title,
  intro,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
}) {
  return (
    <header className="mb-8 md:mb-12">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="mt-2 text-4xl font-medium leading-tight md:text-5xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl text-base/7 text-muted-foreground">{intro}</p>}
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed bg-card/60 px-6 py-14 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && (
        <div className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{children}</div>
      )}
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">{label}</span>
      <div className="h-24 animate-pulse rounded-xl bg-secondary" />
      <div className="h-24 animate-pulse rounded-xl bg-secondary" />
    </div>
  );
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <Empty title="We couldn't load this">
      <p>Check your connection and try again.</p>
      <Button className="mt-4" variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </Empty>
  );
}

// Shown on private pages to visitors who are signed out.
export function SignInPrompt({ title, children }: { title: string; children: ReactNode }) {
  const actions = useAuthActions();
  return (
    <div className="surface mx-auto max-w-md p-8 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      <p className="mt-2 text-sm text-muted-foreground">{children}</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button onClick={() => actions.signIn()}>Sign in</Button>
        <Button variant="outline" onClick={() => actions.signUp()}>
          Create account
        </Button>
      </div>
    </div>
  );
}

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Page>
      <LoadFailed
        onRetry={() => {
          void router.invalidate();
          reset();
        }}
      />
    </Page>
  );
}

export function RouteNotFound() {
  return (
    <Page>
      <Empty title="We couldn't find that">
        <p>It may have been removed or sold out.</p>
        <Button asChild className="mt-4">
          <Link to="/">Back to the shop</Link>
        </Button>
      </Empty>
    </Page>
  );
}
