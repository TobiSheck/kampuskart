import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { BadgeCheck, Heart, LogOut, MapPin, Package, ShieldCheck, UserRound } from "lucide-react";
import { useAuthActions } from "@/components/auth-dialog";
import { Field, StatusPill, when } from "@/components/form";
import {
  Empty,
  LoadingBlock,
  LoadFailed,
  Page,
  PageTitle,
  SignInPrompt,
} from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useMe } from "@/hooks/use-me";
import {
  getSavedProducts,
  joinWaitlist,
  listMyShopRequests,
  saveProfile,
  submitVerification,
} from "@/lib/account.functions";
import { universitiesQuery } from "@/lib/queries";
import { naira } from "@/lib/pricing";
export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My Account – KAMPUS KART" },
      {
        name: "description",
        content: "Manage your KAMPUS KART profile, student verification and saved products.",
      },
      { property: "og:title", content: "My Account – KAMPUS KART" },
      {
        property: "og:description",
        content: "Manage your KAMPUS KART account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});
type ProfileForm = {
  displayName: string;
  phone: string;
  universityId: string;
};
type VerificationForm = {
  fullName: string;
  universityId: string;
  schoolEmail: string;
  matricNumber: string;
};
function statusTone(status: string): "good" | "wait" | "bad" | "plain" {
  if (status === "verified" || status === "approved" || status === "completed") return "good";
  if (status === "pending" || status === "payment_submitted") return "wait";
  if (status === "rejected" || status === "cancelled") return "bad";
  return "plain";
}
function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}
function AccountPage() {
  const { session, sessionPending, me, meLoading, meError } = useMe();
  const auth = useAuthActions();
  const universities = useQuery(universitiesQuery);
  const loadSaved = useServerFn(getSavedProducts);
  const saved = useQuery({
    queryKey: ["saved-products", session?.user.id ?? null],
    queryFn: () => loadSaved(),
    enabled: !!session,
  });
  const loadRequests = useServerFn(listMyShopRequests);
  const requests = useQuery({
    queryKey: ["shop-requests", session?.user.id ?? null],
    queryFn: () => loadRequests(),
    enabled: !!session,
  });
  const [profile, setProfile] = useState<ProfileForm>({
    displayName: "",
    phone: "",
    universityId: "",
  });
  const [verification, setVerification] = useState<VerificationForm>({
    fullName: "",
    universityId: "",
    schoolEmail: "",
    matricNumber: "",
  });
  useEffect(() => {
    if (!me) return;
    setProfile({
      displayName: me.profile?.displayName ?? "",
      phone: me.profile?.phone ?? "",
      universityId: me.profile?.universityId ?? "",
    });
    setVerification({
      fullName: me.verification?.fullName ?? me.profile?.displayName ?? "",
      universityId: me.verification?.universityId ?? me.profile?.universityId ?? "",
      schoolEmail: me.verification?.schoolEmail ?? "",
      matricNumber: me.verification?.matricNumber ?? "",
    });
  }, [me]);
  const save = useAction(useServerFn(saveProfile), {
    success: "Your profile has been updated.",
    keys: [["me"]],
  });
  const verify = useAction(useServerFn(submitVerification), {
    success: "Your student verification has been submitted for review.",
    keys: [["me"]],
  });
  const join = useAction(useServerFn(joinWaitlist), {
    success: "You've joined the campus waitlist.",
    keys: [["me"]],
  });
  if (!session) {
    return (
      <Page className="max-w-3xl">
        <PageTitle
          title="My account"
          intro="Your details, student verification and saved campus products."
        />
        {sessionPending ? (
          <LoadingBlock label="Checking your account…" />
        ) : (
          <SignInPrompt title="Sign in to manage your account">
            Sign in to update your details, verify your student status and find your saved products.
          </SignInPrompt>
        )}
      </Page>
    );
  }
  if (meLoading) {
    return (
      <Page className="max-w-3xl">
        <PageTitle title="My account" />
        <LoadingBlock label="Loading your account…" />
      </Page>
    );
  }
  if (meError || !me) {
    return (
      <Page className="max-w-3xl">
        <PageTitle title="My account" />
        <Empty title="We couldn't load your account">
          <p>Check your connection and try again.</p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            Reload account
          </Button>
        </Empty>
      </Page>
    );
  }
  const liveUniversities = (universities.data ?? []).filter((u) => u.status === "live");
  const waitingUniversities = (universities.data ?? []).filter((u) =>
    me.waitlistIds.includes(u.id),
  );
  const verificationStatus = me.verification?.status ?? null;
  const alreadyVerified = verificationStatus === "verified";
  const verificationPending = verificationStatus === "pending";
  return (
    <Page className="max-w-3xl">
      <PageTitle
        eyebrow="KAMPUS KART"
        title="My account"
        intro="Manage your details, student status and the things you want to buy."
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary">
            <UserRound className="size-5 text-primary" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {me.profile?.displayName || "Welcome to KAMPUS KART"}
            </p>
            <p className="truncate text-xs text-muted-foreground">{session.user.email}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => auth.signOut()}>
          <LogOut /> Sign out
        </Button>
      </div>
      <div className="grid gap-8">
        {/* PROFILE */}
        <section className="grid gap-4">
          <div className="flex items-center gap-2">
            <UserRound className="size-5 text-primary" />
            <h2 className="text-xl font-bold">Personal details</h2>
          </div>
          <form
            className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate({
                displayName: profile.displayName,
                phone: profile.phone,
                universityId: profile.universityId || null,
              });
            }}
          >
            <Field label="Full name">
              <Input
                required
                maxLength={80}
                value={profile.displayName}
                onChange={(event) => setProfile({ ...profile, displayName: event.target.value })}
                placeholder="Your name"
              />
            </Field>
            <Field label="Phone number">
              <Input
                type="tel"
                maxLength={20}
                value={profile.phone}
                onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                placeholder="e.g. 08012345678"
              />
            </Field>
            <Field
              label="Your university"
              hint={universities.isError ? "University list could not be loaded." : undefined}
            >
              <select
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                value={profile.universityId}
                onChange={(event) => setProfile({ ...profile, universityId: event.target.value })}
              >
                <option value="">Choose your university</option>
                {liveUniversities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.campus}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex justify-end">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save details"}
              </Button>
            </div>
          </form>
        </section>
        {/* STUDENT VERIFICATION */}
        <section className="grid gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <h2 className="text-xl font-bold">Student verification</h2>
          </div>
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            {alreadyVerified ? (
              <div className="flex items-start gap-3">
                <BadgeCheck className="mt-0.5 size-6 shrink-0 text-success" />
                <div className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">You're a verified student</p>
                    <StatusPill tone="good">Verified</StatusPill>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your student status has been approved. Any student benefits available on your
                    campus will be applied according to their terms.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <p className="font-semibold">
                    {verificationPending
                      ? "Verification under review"
                      : "Verify your student status"}
                  </p>
                  {verificationStatus && (
                    <StatusPill tone={statusTone(verificationStatus)}>
                      {statusLabel(verificationStatus)}
                    </StatusPill>
                  )}
                </div>
                {verificationPending ? (
                  <p className="text-sm text-muted-foreground">
                    Your details have been submitted. Our team will review them. You can return here
                    to check your status.
                  </p>
                ) : (
                  <>
                    {me.verification?.reviewNote && (
                      <p className="mb-4 rounded-md bg-destructive/5 p-3 text-sm text-destructive">
                        Review note: {me.verification.reviewNote}
                      </p>
                    )}
                    <p className="mb-4 text-sm text-muted-foreground">
                      Submit your university details for manual review. Your information is used to
                      confirm that you are a student.
                    </p>
                    <form
                      className="grid gap-4"
                      onSubmit={(event) => {
                        event.preventDefault();
                        verify.mutate(verification);
                      }}
                    >
                      <Field label="Full name as registered at your university">
                        <Input
                          required
                          minLength={2}
                          maxLength={100}
                          value={verification.fullName}
                          onChange={(event) =>
                            setVerification({ ...verification, fullName: event.target.value })
                          }
                          placeholder="Your full name"
                        />
                      </Field>
                      <Field label="University">
                        <select
                          required
                          className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                          value={verification.universityId}
                          onChange={(event) =>
                            setVerification({ ...verification, universityId: event.target.value })
                          }
                        >
                          <option value="">Choose your university</option>
                          {liveUniversities.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} · {u.campus}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field
                        label="School email"
                        hint="Optional. Use your university email if you have one."
                      >
                        <Input
                          type="email"
                          maxLength={255}
                          value={verification.schoolEmail}
                          onChange={(event) =>
                            setVerification({ ...verification, schoolEmail: event.target.value })
                          }
                          placeholder="you@university.edu.ng"
                        />
                      </Field>
                      <Field label="Matriculation number">
                        <Input
                          required
                          minLength={3}
                          maxLength={40}
                          value={verification.matricNumber}
                          onChange={(event) =>
                            setVerification({ ...verification, matricNumber: event.target.value })
                          }
                          placeholder="Your matric number"
                        />
                      </Field>
                      <div className="flex justify-end">
                        <Button type="submit" disabled={verify.isPending}>
                          {verify.isPending ? "Submitting…" : "Submit for verification"}
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </>
            )}
          </div>
        </section>
        {/* SAVED PRODUCTS */}
        <section className="grid gap-4">
          <div className="flex items-center gap-2">
            <Heart className="size-5 text-primary" />
            <h2 className="text-xl font-bold">Saved products</h2>
          </div>
          {saved.isPending ? (
            <LoadingBlock label="Loading saved products…" />
          ) : saved.isError ? (
            <LoadFailed onRetry={() => void saved.refetch()} />
          ) : saved.data.length === 0 ? (
            <Empty title="Nothing saved yet">
              <p>
                Tap the heart on a product to keep it here. You can come back whenever you're ready
                to buy.
              </p>
              <Button asChild className="mt-4">
                <Link to="/">Explore products</Link>
              </Button>
            </Empty>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {saved.data.map((product) => (
                <li
                  key={product.id}
                  className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 rounded-xl border bg-card p-3"
                >
                  <Link
                    to="/product/$id"
                    params={{ id: product.id }}
                    className="grid aspect-square place-items-center overflow-hidden rounded-lg bg-secondary"
                  >
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-3xl">🛒</span>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-col justify-center gap-1">
                    <Link
                      to="/product/$id"
                      params={{ id: product.id }}
                      className="line-clamp-2 font-semibold hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm font-bold">{naira(product.price)}</p>
                    <p className="text-xs text-muted-foreground">{product.category}</p>
                    <Link
                      to="/product/$id"
                      params={{ id: product.id }}
                      className="mt-1 text-xs font-semibold text-primary"
                    >
                      View product →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        {/* CAMPUS WAITLIST */}
        <section className="grid gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="size-5 text-primary" />
            <h2 className="text-xl font-bold">Campus waitlist</h2>
          </div>
          {waitingUniversities.length === 0 ? (
            <Empty title="No campus waitlists yet">
              <p>
                If KAMPUS KART hasn't opened on another campus you care about, you can join its
                waitlist from the campus selector.
              </p>
            </Empty>
          ) : (
            <ul className="grid gap-2">
              {waitingUniversities.map((u) => (
                <li
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {u.campus} · {u.city}
                    </p>
                  </div>
                  <StatusPill tone="wait">On waitlist</StatusPill>
                </li>
              ))}
            </ul>
          )}
          {universities.data && (
            <div className="rounded-xl border bg-card p-4">
              <p className="mb-2 text-sm font-semibold">Want KAMPUS KART on another campus?</p>
              <p className="mb-3 text-sm text-muted-foreground">
                Join a waitlist to help us understand where students want us to open next.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  id="waitlist-campus"
                  className="h-10 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm"
                  defaultValue=""
                >
                  <option value="">Choose a campus</option>
                  {universities.data
                    .filter((u) => u.status === "waitlist" && !me.waitlistIds.includes(u.id))
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.campus}
                      </option>
                    ))}
                </select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={join.isPending}
                  onClick={() => {
                    const element = document.getElementById(
                      "waitlist-campus",
                    ) as HTMLSelectElement | null;
                    if (element?.value) join.mutate({ universityId: element.value });
                  }}
                >
                  {join.isPending ? "Joining…" : "Join waitlist"}
                </Button>
              </div>
            </div>
          )}
        </section>
        {/* SHOP FOR ME REQUESTS */}
        <section className="grid gap-4">
          <div className="flex items-center gap-2">
            <Package className="size-5 text-primary" />
            <h2 className="text-xl font-bold">Shop for Me requests</h2>
          </div>
          {requests.isPending ? (
            <LoadingBlock label="Loading your requests…" />
          ) : requests.isError ? (
            <LoadFailed onRetry={() => void requests.refetch()} />
          ) : requests.data.length === 0 ? (
            <Empty title="No shopping requests yet">
              <p>Send us a list of what you need and our team can help source it for you.</p>
              <Button asChild className="mt-4">
                <Link to="/shop-for-me">Create a shopping request</Link>
              </Button>
            </Empty>
          ) : (
            <ul className="grid gap-3">
              {requests.data.map((request) => (
                <li key={request.id} className="grid gap-3 rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusPill tone={statusTone(request.status)}>
                      {statusLabel(request.status)}
                    </StatusPill>
                    <span className="text-xs text-muted-foreground">
                      {when(request.created_at)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Your list</p>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                      {request.items}
                    </p>
                  </div>
                  {request.brands && (
                    <p className="text-sm">
                      <span className="font-semibold">Preferred brands: </span>
                      {request.brands}
                    </p>
                  )}
                  {request.budget !== null && (
                    <p className="text-sm">
                      <span className="font-semibold">Budget: </span>
                      {naira(request.budget)}
                    </p>
                  )}
                  {request.operator_note && (
                    <div className="rounded-md bg-secondary p-3 text-sm">
                      <p className="mb-1 font-semibold">Team update</p>
                      {request.operator_note}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        {/* SELLER ACCOUNT */}
        <section className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Package className="size-5 text-primary" />
            <h2 className="text-xl font-bold">Selling on KAMPUS KART</h2>
          </div>
          {me.shop ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{me.shop.name}</p>
                <p className="text-sm text-muted-foreground">
                  Manage your campus shop and products.
                </p>
              </div>
              <StatusPill tone={statusTone(me.shop.status)}>
                {statusLabel(me.shop.status)}
              </StatusPill>
              <Button asChild variant="outline">
                <Link to="/seller">Open seller area</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-lg text-sm text-muted-foreground">
                Have a campus business? Apply to open a shop. Every seller is reviewed before they
                can start selling.
              </p>
              <Button asChild variant="outline">
                <Link to="/seller">Apply to sell</Link>
              </Button>
            </div>
          )}
        </section>
        {me.isOperator && (
          <section className="rounded-xl border border-primary/30 bg-accent p-4">
            <p className="font-semibold">Marketplace operator</p>
            <p className="mt-1 text-sm text-muted-foreground">Your account has operator access.</p>
            <Button asChild className="mt-3">
              <Link to="/operator">Open operator area</Link>
            </Button>
          </section>
        )}
      </div>
    </Page>
  );
}
