import { useRouter } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { lovable } from "@/integrations/lovable-client";

type Options = { callbackURL?: string; reason?: string };
const AuthDialogContext = createContext<(options?: Options) => void>(() => {});

export function useAuthDialog() {
  return useContext(AuthDialogContext);
}

// Sign-in and sign-up both happen on the hosted page; these start them from a click.
export function useAuthActions(callbackURL?: string) {
  const router = useRouter();
  const target = () =>
    callbackURL ??
    (typeof window === "undefined" ? "/" : window.location.pathname + window.location.search);
  const finish = (result: Promise<{ error?: { message?: string } | null }>, done?: () => void) => {
    void result.then(({ error }) => {
      if (error) {
        toast.error(error.message ?? "Sign-in did not complete. Please try again.");
        return;
      }
      done?.();
      void router.invalidate();
    });
  };
  return {
    signIn: (done?: () => void) =>
      finish(
        lovable.auth.signIn({ callbackURL: target(), errorCallbackURL: "/sign-in", locale: "en" }),
        done,
      ),
    signUp: (done?: () => void) =>
      finish(
        lovable.auth.signUp({ callbackURL: target(), errorCallbackURL: "/sign-in", locale: "en" }),
        done,
      ),
    signOut: () => finish(lovable.auth.signOut({ callbackURL: "/" })),
  };
}

export function AuthDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Options>({});
  const actions = useAuthActions(options.callbackURL);
  const show = useCallback((next?: Options) => {
    setOptions(next ?? {});
    setOpen(true);
  }, []);
  const value = useMemo(() => show, [show]);
  return (
    <AuthDialogContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <p className="eyebrow">KAMPUS KART</p>
            <DialogTitle className="text-2xl">Your buyer account</DialogTitle>
            <DialogDescription>
              {options.reason ??
                "One account for saved details, student verification, orders and checkout. You can open a shop from the same account later."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button size="lg" onClick={() => actions.signIn(() => setOpen(false))}>
              Sign in
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => actions.signUp(() => setOpen(false))}
            >
              Create account
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Continue with Google, Lovable or a code sent to your email on the next screen.
          </p>
        </DialogContent>
      </Dialog>
    </AuthDialogContext.Provider>
  );
}
