import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

import { useAuthActions } from "@/components/auth-dialog";
import { Page } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/sign-in")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Sign in – KAMPUS KART" },
      {
        name: "description",
        content:
          "Sign in or create your KAMPUS KART account to order, save products and sell on campus.",
      },
      { property: "og:title", content: "Sign in – KAMPUS KART" },
      { property: "og:description", content: "One account to buy and sell on your campus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  const search = Route.useSearch();
  const { session } = useMe();
  const actions = useAuthActions("/");
  return (
    <Page className="max-w-md py-16">
      <div className="rounded-xl border bg-card p-6">
        <p className="eyebrow">KAMPUS KART</p>
        <h1 className="mt-1 text-2xl font-bold">
          {session ? "You're signed in" : "Sign in to your account"}
        </h1>
        {search.error && (
          <p
            role="alert"
            className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            Sign-in did not complete.{" "}
            {search.error === "access_denied"
              ? "This account isn't allowed to sign in."
              : (search.error_description ?? "Please try again.")}
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          One account for buying and selling. Continue with Google, Lovable or a code sent to your
          email on the next screen.
        </p>
        {session ? (
          <Button asChild className="mt-5 w-full">
            <Link to="/">Go to the shop</Link>
          </Button>
        ) : (
          <div className="mt-5 grid gap-2">
            <Button size="lg" onClick={() => actions.signIn()}>
              {search.error ? "Try signing in again" : "Sign in"}
            </Button>
            <Button size="lg" variant="outline" onClick={() => actions.signUp()}>
              Create account
            </Button>
          </div>
        )}
      </div>
    </Page>
  );
}
