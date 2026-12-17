import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Check, ChevronDown, Clock, MapPin, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthDialog } from "@/components/auth-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMe } from "@/hooks/use-me";
import { joinWaitlist, requestUniversity, saveProfile } from "@/lib/account.functions";
import type { University } from "@/lib/catalog.functions";
import { universitiesQuery } from "@/lib/queries";
import { useCampusId } from "@/lib/store";
import { cn } from "@/lib/utils";

export function campusLabel(u: Pick<University, "name" | "campus">) {
  return u.campus ? `${u.name} · ${u.campus}` : u.name;
}

function matches(u: University, q: string) {
  const hay = `${u.name} ${u.campus} ${u.city}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function useCampus() {
  const { data: universities } = useSuspenseQuery(universitiesQuery);
  const [campusId, setCampusId] = useCampusId();
  const campus = universities.find((u) => u.id === campusId && u.status === "live") ?? null;
  return { universities, campus, setCampusId };
}

export function CampusPicker({
  className,
  variant = "header",
}: {
  className?: string;
  variant?: "header" | "field";
}) {
  const { universities, campus, setCampusId } = useCampus();
  const { session, me } = useMe();
  const openSignIn = useAuthDialog();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [form, setForm] = useState({ name: "", campus: "", city: "" });

  const save = useServerFn(saveProfile);
  const join = useServerFn(joinWaitlist);
  const request = useServerFn(requestUniversity);

  const joinMutation = useMutation({
    mutationFn: (u: University) => join({ data: { universityId: u.id } }),
    onSuccess: (_r, u) => {
      toast.success(
        `You're on the waitlist for ${campusLabel(u)}. We'll count your vote when we choose where to open next.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const requestMutation = useMutation({
    mutationFn: () => request({ data: form }),
    onSuccess: (result) => {
      setRequesting(false);
      setOpen(false);
      toast.success(
        result.status === "live"
          ? "Good news: we already operate there. Pick it from the list."
          : "Request sent. You're first in line when we open on your campus.",
      );
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      void queryClient.invalidateQueries({ queryKey: ["universities"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const results = useMemo(() => {
    const own = (me?.requestedUniversities ?? []).filter(
      (r) => !universities.some((u) => u.id === r.id),
    );
    const all = [...universities, ...own];
    const filtered = query.trim() ? all.filter((u) => matches(u, query)) : all;
    const rank = (u: University) => (u.status === "live" ? 0 : 1);
    return filtered.sort((a, b) => rank(a) - rank(b)).slice(0, 30);
  }, [universities, me, query]);

  const choose = (u: University) => {
    if (u.status === "live") {
      setCampusId(u.id);
      setOpen(false);
      setQuery("");
      if (session) void save({ data: { universityId: u.id } }).catch(() => {});
      return;
    }
    if (u.status !== "waitlist") return;
    if (!session) {
      setOpen(false);
      openSignIn({
        reason: `Sign in to join the waitlist for ${campusLabel(u)}. We open next where the most students are waiting.`,
      });
      return;
    }
    if (!me?.waitlistIds.includes(u.id)) joinMutation.mutate(u);
  };

  const startRequest = () => {
    if (!session) {
      setOpen(false);
      openSignIn({ reason: "Sign in to ask us to bring KAMPUS KART to your university." });
      return;
    }
    setForm({ name: query.trim(), campus: "", city: "" });
    setRequesting(true);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Choose your campus"
            className={cn(
              "grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 rounded-md text-left text-sm font-medium",
              variant === "field"
                ? "h-10 w-full border border-input bg-card px-3"
                : "h-10 px-2 hover:bg-secondary",
              className,
            )}
          >
            <MapPin className="size-4 shrink-0 text-primary" />
            <span className="truncate">{campus ? campusLabel(campus) : "Choose your campus"}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[min(92vw,26rem)] p-0">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-b px-3">
            <Search className="size-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type your university…"
              aria-label="Type your university"
              className="h-11 w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
            />
          </div>
          <ul className="max-h-72 overflow-y-auto py-1" role="listbox" aria-label="Universities">
            {results.map((u) => {
              const waiting = me?.waitlistIds.includes(u.id) ?? false;
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={campus?.id === u.id}
                    onClick={() => choose(u)}
                    disabled={u.status === "pending"}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-left hover:bg-secondary disabled:hover:bg-transparent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{campusLabel(u)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{u.city}</span>
                    </span>
                    {u.status === "live" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                        <BadgeCheck className="size-3.5" /> We operate here
                      </span>
                    ) : u.status === "pending" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        <Clock className="size-3.5" /> Request sent
                      </span>
                    ) : waiting ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                        <Check className="size-3.5" /> On the waitlist
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        Not yet · Join waitlist
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
            {results.length === 0 && (
              <li className="px-3 py-4 text-sm text-muted-foreground">
                We don't know “{query.trim()}” yet. Ask us to bring KAMPUS KART there.
              </li>
            )}
          </ul>
          <div className="border-t p-2">
            <Button variant="ghost" className="w-full justify-start" onClick={startRequest}>
              <Plus /> {query.trim() ? `Request “${query.trim()}”` : "My university isn't listed"}
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <Dialog open={requesting} onOpenChange={setRequesting}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Bring KAMPUS KART to your campus</DialogTitle>
            <DialogDescription>
              Tell us where you study. Your request goes to our team and you join the waitlist for
              that campus.
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              requestMutation.mutate();
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="req-name">University</Label>
              <Input
                id="req-name"
                required
                minLength={3}
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Federal University Oye-Ekiti"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="req-campus">Campus</Label>
                <Input
                  id="req-campus"
                  maxLength={80}
                  value={form.campus}
                  onChange={(e) => setForm({ ...form, campus: e.target.value })}
                  placeholder="Main Campus"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="req-city">Town or city</Label>
                <Input
                  id="req-city"
                  maxLength={80}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Oye-Ekiti"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={requestMutation.isPending}>
                {requestMutation.isPending ? "Sending…" : "Send request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
