import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Bike,
  Check,
  CircleDollarSign,
  ClipboardList,
  Copy,
  MapPin,
  MessageSquareText,
  Plus,
  Settings,
  ShieldCheck,
  Store,
  Trash2,
  University,
  Users,
  Wallet,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Field, selectClass, StatusPill, when } from "@/components/form";
import {
  Empty,
  LoadFailed,
  LoadingBlock,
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
  assignRider,
  draftStudentReply,
  getOperatorData,
  operatorOrderAction,
  recordPayout,
  removePickupPoint,
  removeRider,
  reviewShop,
  reviewStudent,
  savePickupPoint,
  saveRider,
  saveSettings,
  saveUniversity,
  updateShopRequest,
} from "@/lib/operator.functions";
import { COMMON_QUESTIONS } from "@/lib/assistant";
import { naira } from "@/lib/pricing";
import { campusRiders } from "@/lib/riders";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/operator")({
  head: () => ({
    meta: [
      { title: "Operator console – KAMPUS KART" },
      {
        name: "description",
        content: "Private KAMPUS KART marketplace operations.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: OperatorPage,
});
const OPERATOR_KEY = ["operator-data"];
type OperatorData = NonNullable<Awaited<ReturnType<typeof getOperatorData>>>;
type UniversityRow = OperatorData["universities"][number];
type PickupPoint = OperatorData["pickupPoints"][number];
type Rider = OperatorData["riders"][number];
type StudentReview = OperatorData["students"][number];
type ShopReview = OperatorData["shops"][number];
type OperatorOrder = OperatorData["orders"][number];
type ShopRequest = OperatorData["requests"][number];
const sections = [
  { id: "overview", label: "Overview", icon: ClipboardList },
  { id: "universities", label: "Universities", icon: University },
  { id: "pickup", label: "Pickup points", icon: MapPin },
  { id: "riders", label: "Riders", icon: Bike },
  { id: "students", label: "Students", icon: Users },
  { id: "shops", label: "Shops", icon: Store },
  { id: "orders", label: "Orders & payouts", icon: Wallet },
  { id: "requests", label: "Shop for me", icon: ClipboardList },
  { id: "replies", label: "Replies", icon: MessageSquareText },
  { id: "settings", label: "Settings", icon: Settings },
] as const;
type SectionId = (typeof sections)[number]["id"];
function relationText(
  value:
    | { name?: string | null; campus?: string | null }
    | { name?: string | null; campus?: string | null }[]
    | null
    | undefined,
) {
  const item = Array.isArray(value) ? value[0] : value;
  if (!item) return "—";
  return [item.name, item.campus].filter(Boolean).join(" · ") || "—";
}
function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("grid gap-4 rounded-xl border bg-card p-4 sm:p-5", className)}>
      {children}
    </section>
  );
}
function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
      {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}
function OperatorPage() {
  const { session, sessionPending } = useMe();
  const fetchData = useServerFn(getOperatorData);
  const query = useQuery({
    queryKey: [...OPERATOR_KEY, session?.user.id ?? null],
    queryFn: () => fetchData(),
    enabled: !!session,
  });
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  if (sessionPending) {
    return (
      <Page>
        <LoadingBlock label="Checking operator access…" />
      </Page>
    );
  }
  return (
    <Page className="max-w-6xl">
      <PageTitle
        eyebrow="Private operations"
        title="Operator console"
        intro="Manage campuses, verify marketplace activity and keep orders moving."
      />
      {!session ? (
        <SignInPrompt title="Operator sign-in required">
          Sign in with the account that has been granted KAMPUS KART operator access.
        </SignInPrompt>
      ) : query.isPending ? (
        <LoadingBlock label="Loading marketplace operations…" />
      ) : query.isError ? (
        <LoadFailed onRetry={() => void query.refetch()} />
      ) : query.data === null ? (
        <Panel className="border-destructive/30">
          <div className="flex items-center gap-2 text-destructive">
            <ShieldCheck className="size-5" />
            <h2 className="font-display font-semibold">Operator access required</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            This account does not have permission to use the operator console. If you believe this
            is a mistake, contact the marketplace owner.
          </p>
        </Panel>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav
            aria-label="Operator sections"
            className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-4 lg:grid lg:overflow-visible"
          >
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={activeSection === section.id ? "page" : undefined}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors lg:w-full",
                    activeSection === section.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {section.label}
                </button>
              );
            })}
          </nav>
          <div className="min-w-0">
            {activeSection === "overview" && (
              <Overview data={query.data} onNavigate={setActiveSection} />
            )}
            {activeSection === "universities" && <UniversitiesSection data={query.data} />}
            {activeSection === "pickup" && <PickupPointsSection data={query.data} />}
            {activeSection === "riders" && <RidersSection data={query.data} />}
            {activeSection === "students" && <StudentsSection data={query.data} />}
            {activeSection === "shops" && <ShopsSection data={query.data} />}
            {activeSection === "orders" && <OrdersSection data={query.data} />}
            {activeSection === "requests" && <RequestsSection data={query.data} />}
            {activeSection === "replies" && <RepliesSection data={query.data} />}
            {activeSection === "settings" && <SettingsSection data={query.data} />}
          </div>
        </div>
      )}
    </Page>
  );
}
function Overview({
  data,
  onNavigate,
}: {
  data: OperatorData;
  onNavigate: (section: SectionId) => void;
}) {
  const liveCampuses = data.universities.filter((u) => u.status === "live").length;
  const waitingDemand = data.universities.reduce((sum, u) => sum + u.waiting, 0);
  const pendingStudents = data.students.filter((s) => s.status === "pending").length;
  const pendingShops = data.shops.filter((s) => s.status === "pending").length;
  const transferChecks = data.orders.filter((o) => o.status === "payment_submitted").length;
  const completedUnpaid = data.orders.filter(
    (o) => o.status === "completed" && !o.payout_recorded_at,
  ).length;
  const needRider = data.orders.filter(
    (o) =>
      o.fulfilment === "delivery" &&
      !o.rider_id &&
      ["paid", "ready", "out_for_delivery"].includes(o.status),
  ).length;
  const openRequests = data.requests.filter(
    (r) => r.status === "new" || r.status === "in_progress",
  ).length;
  return (
    <div className="grid gap-6">
      <SectionHeading
        eyebrow="Marketplace pulse"
        title="Operations overview"
        description="A quick view of the work waiting for operator attention."
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric
          label="Live campuses"
          value={liveCampuses}
          detail={`${data.universities.length} listed in total`}
        />
        <Metric
          label="Waitlist demand"
          value={waitingDemand}
          detail="People waiting for a campus"
        />
        <Metric label="Student reviews" value={pendingStudents} detail="Awaiting verification" />
        <Metric label="Shop applications" value={pendingShops} detail="Awaiting approval" />
        <Metric
          label="Transfer checks"
          value={transferChecks}
          detail="Buyer references submitted"
        />
        <Metric
          label="Seller payouts"
          value={completedUnpaid}
          detail="Completed orders not yet paid out"
        />
        <Metric label="Shop for me" value={openRequests} detail="Open customer requests" />
        <Metric
          label="Marketplace fee"
          value={`${data.settings.feePercent}%`}
          detail={`Delivery fee ${naira(data.settings.deliveryFee)}`}
        />
      </div>
      <Panel>
        <SectionHeading
          eyebrow="Action queue"
          title="Needs your attention"
          description="Open the relevant workspace to review and take action."
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <QueueButton
            label="Review student verifications"
            count={pendingStudents}
            onClick={() => onNavigate("students")}
          />
          <QueueButton
            label="Review seller applications"
            count={pendingShops}
            onClick={() => onNavigate("shops")}
          />
          <QueueButton
            label="Verify bank transfers"
            count={transferChecks}
            onClick={() => onNavigate("orders")}
          />
          <QueueButton
            label="Assign riders to deliveries"
            count={needRider}
            onClick={() => onNavigate("orders")}
          />
          <QueueButton
            label="Record seller payouts"
            count={completedUnpaid}
            onClick={() => onNavigate("orders")}
          />
          <QueueButton
            label="Handle Shop for Me requests"
            count={openRequests}
            onClick={() => onNavigate("requests")}
          />
        </div>
      </Panel>
      <Panel>
        <SectionHeading
          eyebrow="Campus growth"
          title="University demand"
          description="Waitlist numbers help identify where marketplace coverage is needed."
          action={
            <Button size="sm" variant="outline" onClick={() => onNavigate("universities")}>
              Manage campuses
            </Button>
          }
        />
        {data.universities.length === 0 ? (
          <Empty title="No universities listed yet" />
        ) : (
          <div className="grid gap-2">
            {[...data.universities]
              .sort((a, b) => b.waiting - a.waiting)
              .slice(0, 8)
              .map((university) => (
                <div
                  key={university.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{university.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {university.campus} · {university.city || "City not set"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusPill tone={university.status === "live" ? "good" : "plain"}>
                      {university.status}
                    </StatusPill>
                    <span className="text-sm font-semibold tabular-nums">
                      {university.waiting} waiting
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
function QueueButton({
  label,
  count,
  onClick,
}: {
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-secondary"
    >
      <span className="text-sm font-medium">{label}</span>
      <span
        className={cn(
          "grid min-w-7 place-items-center rounded-full px-2 py-1 text-xs font-bold tabular-nums",
          count > 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}
function UniversitiesSection({ data }: { data: OperatorData }) {
  const [editing, setEditing] = useState<UniversityRow | null>(null);
  const [showForm, setShowForm] = useState(false);
  const save = useAction(useServerFn(saveUniversity), {
    success: "University saved",
    keys: [OPERATOR_KEY],
    onDone: () => {
      setEditing(null);
      setShowForm(false);
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({
      id: editing?.id ?? null,
      name: String(form.get("name") ?? ""),
      campus: String(form.get("campus") ?? ""),
      city: String(form.get("city") ?? ""),
      status: String(form.get("status") ?? "waitlist") as
        "live" | "waitlist" | "pending" | "rejected",
    });
  }
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Campus network"
        title="Universities"
        description="Manage live campuses, waitlists and university requests."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setShowForm(!showForm);
            }}
          >
            <Plus /> Add campus
          </Button>
        }
      />
      {showForm && (
        <Panel>
          <h3 className="font-display font-semibold">
            {editing ? "Edit university" : "Add university"}
          </h3>
          <form key={editing?.id ?? "new"} className="grid gap-3" onSubmit={submit}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="University name">
                <Input
                  name="name"
                  required
                  minLength={3}
                  maxLength={120}
                  defaultValue={editing?.name ?? ""}
                />
              </Field>
              <Field label="Campus">
                <Input
                  name="campus"
                  required
                  maxLength={80}
                  defaultValue={editing?.campus ?? "Main Campus"}
                />
              </Field>
              <Field label="City">
                <Input name="city" maxLength={80} defaultValue={editing?.city ?? ""} />
              </Field>
              <Field label="Status">
                <select
                  className={selectClass}
                  name="status"
                  defaultValue={editing?.status ?? "waitlist"}
                >
                  <option value="live">Live – buying and selling enabled</option>
                  <option value="waitlist">Waitlist</option>
                  <option value="pending">Pending review</option>
                  <option value="rejected">Rejected</option>
                </select>
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save campus"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Listed campuses</h3>
          <span className="text-xs text-muted-foreground">{data.universities.length} total</span>
        </div>
        {data.universities.length === 0 ? (
          <Empty title="No campuses yet" />
        ) : (
          <div className="grid gap-2">
            {data.universities.map((university) => (
              <div
                key={university.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{university.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {university.campus} · {university.city || "City not set"} · {university.waiting}{" "}
                    waiting
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={university.status === "live" ? "good" : "plain"}>
                    {university.status}
                  </StatusPill>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(university);
                      setShowForm(true);
                    }}
                  >
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
function PickupPointsSection({ data }: { data: OperatorData }) {
  const [universityId, setUniversityId] = useState("");
  const add = useAction(useServerFn(savePickupPoint), {
    success: "Pickup point added",
    keys: [OPERATOR_KEY],
  });
  const remove = useAction(useServerFn(removePickupPoint), {
    success: "Pickup point removed",
    keys: [OPERATOR_KEY],
  });
  const liveUniversities = data.universities.filter((u) => u.status === "live");
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Order fulfilment"
        title="Pickup points"
        description="Set the locations buyers can choose when placing campus pickup orders."
      />
      <Panel>
        <h3 className="font-semibold">Add a pickup point</h3>
        {liveUniversities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Make a university live before adding its pickup points.
          </p>
        ) : (
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              add.mutate({
                universityId,
                name: String(form.get("name") ?? ""),
                details: String(form.get("details") ?? ""),
              });
              event.currentTarget.reset();
            }}
          >
            <Field label="University / campus">
              <select
                required
                className={selectClass}
                value={universityId}
                onChange={(event) => setUniversityId(event.target.value)}
              >
                <option value="">Choose a live campus</option>
                {liveUniversities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.campus}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pickup point name">
              <Input
                name="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Main gate"
              />
            </Field>
            <Field label="Directions / details">
              <Textarea
                name="details"
                rows={2}
                maxLength={200}
                placeholder="Describe where buyers should meet the seller."
              />
            </Field>
            <Button type="submit" disabled={add.isPending || !universityId}>
              <Plus /> {add.isPending ? "Adding…" : "Add pickup point"}
            </Button>
          </form>
        )}
      </Panel>
      <Panel>
        <h3 className="font-semibold">Existing pickup points</h3>
        {data.pickupPoints.length === 0 ? (
          <Empty title="No pickup points added yet" />
        ) : (
          <div className="grid gap-2">
            {data.pickupPoints.map((point) => (
              <PickupPointRow
                key={point.id}
                point={point}
                universities={data.universities}
                onRemove={() => {
                  if (window.confirm(`Remove "${point.name}"?`)) {
                    remove.mutate({ id: point.id });
                  }
                }}
                removing={remove.isPending}
              />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
function PickupPointRow({
  point,
  universities,
  onRemove,
  removing,
}: {
  point: PickupPoint;
  universities: OperatorData["universities"];
  onRemove: () => void;
  removing: boolean;
}) {
  const campus = universities.find((u) => u.id === point.university_id);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0">
        <p className="font-semibold">{point.name}</p>
        <p className="text-xs text-muted-foreground">
          {campus ? `${campus.name} · ${campus.campus}` : "Campus unavailable"}
          {point.details ? ` · ${point.details}` : ""}
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        disabled={removing}
        onClick={onRemove}
      >
        <Trash2 /> Remove
      </Button>
    </div>
  );
}
function RidersSection({ data }: { data: OperatorData }) {
  const live = data.universities.filter((u) => u.status === "live");
  const [editing, setEditing] = useState<Rider | null>(null);
  const save = useAction(useServerFn(saveRider), {
    success: "Rider saved",
    keys: [OPERATOR_KEY],
    onDone: () => setEditing(null),
  });
  const remove = useAction(useServerFn(removeRider), {
    success: "Rider removed",
    keys: [OPERATOR_KEY],
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    save.mutate(
      {
        id: editing?.id ?? null,
        universityId: String(form.get("universityId") ?? ""),
        name: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        company: String(form.get("company") ?? ""),
        vehicleNote: String(form.get("vehicleNote") ?? ""),
        isActive: form.get("isActive") === "on",
      },
      { onSuccess: () => formElement.reset() },
    );
  }
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Delivery"
        title="Riders"
        description="Each rider works on one university only. Delivery orders can only be given to a rider from the same campus; a campus with a single active rider gets its deliveries assigned automatically when you verify the payment."
      />
      <Panel>
        <h3 className="font-display font-semibold">{editing ? "Edit rider" : "Add a rider"}</h3>
        {live.length === 0 ? (
          <p className="text-sm text-muted-foreground">Open a campus first, then add its rider.</p>
        ) : (
          <form key={editing?.id ?? "new"} className="grid gap-3" onSubmit={submit}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="University">
                <select
                  className={selectClass}
                  name="universityId"
                  required
                  defaultValue={editing?.university_id ?? live[0]?.id ?? ""}
                >
                  {live.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} · {u.campus}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Rider's name">
                <Input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={editing?.name ?? ""}
                />
              </Field>
              <Field label="Phone">
                <Input
                  name="phone"
                  type="tel"
                  required
                  minLength={7}
                  maxLength={20}
                  defaultValue={editing?.phone ?? ""}
                />
              </Field>
              <Field label="Dispatch company" hint="For example Valer Logistics.">
                <Input name="company" maxLength={80} defaultValue={editing?.company ?? ""} />
              </Field>
              <Field
                label="Bike or carrier note"
                hint="For example: has the temperature-regulated carrier."
                className="sm:col-span-2"
              >
                <Input
                  name="vehicleNote"
                  maxLength={160}
                  defaultValue={editing?.vehicle_note ?? ""}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="isActive"
                className="size-4 accent-primary"
                defaultChecked={editing?.is_active ?? true}
              />
              Active (can be given deliveries)
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : editing ? "Save rider" : "Add rider"}
              </Button>
              {editing && (
                <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        )}
      </Panel>
      {live.map((u) => {
        const riders = data.riders.filter((r) => r.university_id === u.id);
        return (
          <Panel key={u.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">
                {u.name} · {u.campus}
              </h3>
              <StatusPill tone={riders.some((r) => r.is_active) ? "good" : "wait"}>
                {riders.filter((r) => r.is_active).length} active
              </StatusPill>
            </div>
            {riders.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No rider yet. Delivery orders here can't be assigned until you add one.
              </p>
            ) : (
              <div className="grid gap-2">
                {riders.map((rider) => (
                  <div
                    key={rider.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {rider.name}
                        {!rider.is_active && (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            not active
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[rider.phone, rider.company, rider.vehicle_note]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditing(rider)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        aria-label={`Remove ${rider.name}`}
                        disabled={remove.isPending}
                        onClick={() => {
                          if (window.confirm(`Remove ${rider.name}?`))
                            remove.mutate({ id: rider.id });
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
function StudentsSection({ data }: { data: OperatorData }) {
  const pending = data.students.filter((student) => student.status === "pending");
  const reviewed = data.students.filter((student) => student.status !== "pending");
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Trust & safety"
        title="Student verification"
        description="Review submitted student details and approve or reject verification requests."
      />
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Awaiting review</h3>
          <StatusPill tone={pending.length ? "wait" : "good"}>{pending.length} pending</StatusPill>
        </div>
        {pending.length === 0 ? (
          <Empty title="No student reviews waiting">
            <p>New verification submissions will appear here.</p>
          </Empty>
        ) : (
          <div className="grid gap-3">
            {pending.map((student) => (
              <StudentReviewCard key={student.id} student={student} />
            ))}
          </div>
        )}
      </Panel>
      <details className="rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          Previously reviewed
          <span className="text-sm font-normal text-muted-foreground">{reviewed.length}</span>
        </summary>
        <div className="grid gap-2 border-t p-4">
          {reviewed.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reviewed applications yet.</p>
          ) : (
            reviewed.map((student) => (
              <div
                key={student.id}
                className="flex flex-wrap justify-between gap-2 rounded-lg bg-secondary/60 p-3 text-sm"
              >
                <div>
                  <p className="font-medium">{student.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {student.matric_number} · {relationText(student.universities)}
                  </p>
                </div>
                <StatusPill tone={student.status === "verified" ? "good" : "bad"}>
                  {student.status}
                </StatusPill>
              </div>
            ))
          )}
        </div>
      </details>
    </div>
  );
}
function StudentReviewCard({ student }: { student: StudentReview }) {
  const [note, setNote] = useState(student.review_note ?? "");
  const review = useAction(useServerFn(reviewStudent), {
    success: "Student verification reviewed",
    keys: [OPERATOR_KEY],
  });
  return (
    <article className="grid gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">{student.full_name}</h4>
          <p className="text-xs text-muted-foreground">Submitted {when(student.updated_at)}</p>
        </div>
        <StatusPill tone="wait">Pending</StatusPill>
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Campus</dt>
          <dd>{relationText(student.universities)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Matric number</dt>
          <dd>{student.matric_number}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-muted-foreground">School email</dt>
          <dd>{student.school_email || "Not provided"}</dd>
        </div>
      </dl>
      <Field
        label="Review note"
        hint="Required when rejecting. Explain what the student should correct."
      >
        <Textarea
          rows={2}
          maxLength={300}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Optional note for the student…"
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={review.isPending}
          onClick={() => review.mutate({ id: student.id, decision: "verified", note })}
        >
          <Check /> Verify student
        </Button>
        <Button
          size="sm"
          variant="destructive"
          disabled={review.isPending || !note.trim()}
          onClick={() => review.mutate({ id: student.id, decision: "rejected", note })}
        >
          Reject
        </Button>
      </div>
    </article>
  );
}
function ShopsSection({ data }: { data: OperatorData }) {
  const pending = data.shops.filter((shop) => shop.status === "pending");
  const other = data.shops.filter((shop) => shop.status !== "pending");
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Seller onboarding"
        title="Shop applications"
        description="Check seller identity and payout details before approving a campus shop."
      />
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Awaiting approval</h3>
          <StatusPill tone={pending.length ? "wait" : "good"}>{pending.length} pending</StatusPill>
        </div>
        {pending.length === 0 ? (
          <Empty title="No seller applications waiting" />
        ) : (
          <div className="grid gap-3">
            {pending.map((shop) => (
              <ShopReviewCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}
      </Panel>
      <details className="rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          Other shops
          <span className="text-sm font-normal text-muted-foreground">{other.length}</span>
        </summary>
        <div className="grid gap-3 border-t p-4">
          {other.length === 0 ? (
            <p className="text-sm text-muted-foreground">No other shops yet.</p>
          ) : (
            other.map((shop) => <ShopReviewCard key={shop.id} shop={shop} />)
          )}
        </div>
      </details>
    </div>
  );
}
function ShopReviewCard({ shop }: { shop: ShopReview }) {
  const [note, setNote] = useState(shop.review_note ?? "");
  const review = useAction(useServerFn(reviewShop), {
    success: "Shop status updated",
    keys: [OPERATOR_KEY],
  });
  const privateDetails = shop.shop_private;
  return (
    <article className="grid gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">{shop.name}</h4>
          <p className="text-xs text-muted-foreground">
            {relationText(shop.universities)} · Applied {when(shop.created_at)}
          </p>
        </div>
        <StatusPill
          tone={
            shop.status === "approved"
              ? "good"
              : shop.status === "suspended" || shop.status === "rejected"
                ? "bad"
                : "wait"
          }
        >
          {shop.status}
        </StatusPill>
      </div>
      <p className="text-sm text-muted-foreground">
        {shop.description || "No shop description provided."}
      </p>
      <dl className="grid gap-2 rounded-lg bg-secondary/60 p-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Contact phone</dt>
          <dd>{privateDetails?.phone || "Not provided"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Identity reference</dt>
          <dd>{privateDetails?.identity_ref || "Not provided"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Payout bank</dt>
          <dd>{privateDetails?.payout_bank || "Not provided"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Account name</dt>
          <dd>{privateDetails?.payout_account_name || "Not provided"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-muted-foreground">Account number</dt>
          <dd className="font-mono">{privateDetails?.payout_account_number || "Not provided"}</dd>
        </div>
      </dl>
      {shop.review_note && (
        <p className="rounded-lg bg-secondary p-3 text-sm">
          <span className="font-semibold">Previous note: </span>
          {shop.review_note}
        </p>
      )}
      <Field label="Operator note" hint="Required for rejection or suspension.">
        <Textarea
          rows={2}
          maxLength={300}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Add a reason or instructions…"
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        {shop.status !== "approved" && (
          <Button
            size="sm"
            disabled={review.isPending}
            onClick={() => review.mutate({ id: shop.id, decision: "approved", note })}
          >
            <Check /> Approve shop
          </Button>
        )}
        {shop.status !== "rejected" && (
          <Button
            size="sm"
            variant="outline"
            disabled={review.isPending || !note.trim()}
            onClick={() => review.mutate({ id: shop.id, decision: "rejected", note })}
          >
            Reject
          </Button>
        )}
        {shop.status !== "suspended" && (
          <Button
            size="sm"
            variant="destructive"
            disabled={review.isPending || !note.trim()}
            onClick={() => review.mutate({ id: shop.id, decision: "suspended", note })}
          >
            Suspend
          </Button>
        )}
      </div>
    </article>
  );
}
function OrdersSection({ data }: { data: OperatorData }) {
  const awaiting = data.orders.filter((order) => order.status === "payment_submitted");
  const completed = data.orders.filter((order) => order.status === "completed");
  const unpaid = completed.filter((order) => !order.payout_recorded_at);
  const other = data.orders.filter(
    (order) => order.status !== "payment_submitted" && order.status !== "completed",
  );
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Money movement"
        title="Orders & payouts"
        description="Verify manual bank transfers, resolve orders and record payments to sellers."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Metric label="Transfer checks" value={awaiting.length} />
        <Metric label="Completed orders" value={completed.length} />
        <Metric label="Unpaid seller orders" value={unpaid.length} />
      </div>
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Transfer verification</h3>
          <StatusPill tone={awaiting.length ? "wait" : "good"}>
            {awaiting.length} to check
          </StatusPill>
        </div>
        {awaiting.length === 0 ? (
          <Empty title="No transfers waiting for verification" />
        ) : (
          <div className="grid gap-3">
            {awaiting.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                riders={data.riders}
                feePercent={data.settings.feePercent}
              />
            ))}
          </div>
        )}
      </Panel>
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Seller payouts to record</h3>
          <StatusPill tone={unpaid.length ? "wait" : "good"}>{unpaid.length} unpaid</StatusPill>
        </div>
        {unpaid.length === 0 ? (
          <Empty title="All completed orders have recorded payouts" />
        ) : (
          <div className="grid gap-3">
            {unpaid.map((order) => (
              <PayoutCard key={order.id} order={order} feePercent={data.settings.feePercent} />
            ))}
          </div>
        )}
      </Panel>
      <details className="rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          Other recent orders
          <span className="text-sm font-normal text-muted-foreground">{other.length}</span>
        </summary>
        <div className="grid gap-3 border-t p-4">
          {other.length === 0 ? (
            <p className="text-sm text-muted-foreground">No other orders.</p>
          ) : (
            other
              .slice(0, 50)
              .map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  riders={data.riders}
                  feePercent={data.settings.feePercent}
                  compact
                />
              ))
          )}
        </div>
      </details>
      <details className="rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          Payout history
          <span className="text-sm font-normal text-muted-foreground">
            {completed.filter((order) => !!order.payout_recorded_at).length} recorded
          </span>
        </summary>
        <div className="grid gap-2 border-t p-4">
          {completed.filter((order) => !!order.payout_recorded_at).length === 0 ? (
            <p className="text-sm text-muted-foreground">Recorded payouts will appear here.</p>
          ) : (
            completed
              .filter((order) => !!order.payout_recorded_at)
              .map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap justify-between gap-2 rounded-lg bg-secondary/60 p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">
                      Order {order.code} · {relationText(order.shops)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {order.payout_reference} ·{" "}
                      {order.payout_recorded_at ? when(order.payout_recorded_at) : ""}
                    </p>
                  </div>
                  <p className="font-semibold">{naira(Number(order.payout_amount ?? 0))}</p>
                </div>
              ))
          )}
        </div>
      </details>
    </div>
  );
}
function OrderCard({
  order,
  riders,
  compact = false,
}: {
  order: OperatorOrder;
  riders: Rider[];
  feePercent: number;
  compact?: boolean;
}) {
  const [note, setNote] = useState(order.payment_note ?? "");
  const action = useAction(useServerFn(operatorOrderAction), {
    success: "Order updated",
    keys: [OPERATOR_KEY],
  });
  const assign = useAction(useServerFn(assignRider), {
    success: "Rider updated",
    keys: [OPERATOR_KEY],
  });
  const isClosed = order.status === "completed" || order.status === "cancelled";
  const available = campusRiders(riders, order.university_id);
  const isSubmitted = order.status === "payment_submitted";
  const canCancel = !["completed", "cancelled"].includes(order.status);
  const canComplete = ["paid", "ready", "out_for_delivery"].includes(order.status);
  return (
    <article className="grid gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">Order {order.code}</h4>
          <p className="text-xs text-muted-foreground">
            {relationText(order.shops)} · {relationText(order.universities)} ·{" "}
            {when(order.created_at)}
          </p>
        </div>
        <StatusPill
          tone={
            order.status === "completed" ? "good" : order.status === "cancelled" ? "bad" : "wait"
          }
        >
          {order.status.replaceAll("_", " ")}
        </StatusPill>
      </div>
      <div className="grid gap-1 text-sm sm:grid-cols-2">
        <p>
          <span className="text-muted-foreground">Buyer:</span> {order.buyer_name}
        </p>
        <p>
          <span className="text-muted-foreground">Phone:</span> {order.phone}
        </p>
        <p>
          <span className="text-muted-foreground">Fulfilment:</span>{" "}
          {order.fulfilment === "delivery" ? "Campus delivery" : "Pickup"}
        </p>
        <p>
          <span className="text-muted-foreground">
            {order.fulfilment === "delivery" ? "Address:" : "Pickup point:"}
          </span>{" "}
          {order.fulfilment === "delivery"
            ? order.delivery_address || "Not provided"
            : order.pickup_point_name || "Not specified"}
        </p>
      </div>
      {order.fulfilment === "delivery" && (
        <div className="grid gap-2 rounded-lg bg-secondary/60 p-3 text-sm">
          <p>
            <span className="text-muted-foreground">Rider:</span>{" "}
            {order.rider_name ? (
              <strong>
                {order.rider_name} · {order.rider_phone}
              </strong>
            ) : (
              "Not assigned yet"
            )}
          </p>
          {!isClosed &&
            (available.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No active rider on this campus yet. Add one under Riders.
              </p>
            ) : (
              <Field label="Assign a rider from this campus">
                <select
                  className={selectClass}
                  value={order.rider_id ?? ""}
                  disabled={assign.isPending}
                  onChange={(event) =>
                    assign.mutate({ orderId: order.id, riderId: event.target.value || null })
                  }
                >
                  <option value="">No rider</option>
                  {available.map((rider) => (
                    <option key={rider.id} value={rider.id}>
                      {rider.name}
                      {rider.company ? ` (${rider.company})` : ""}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
        </div>
      )}
      {order.order_items.length > 0 && (
        <ul className="grid gap-1 border-t pt-3 text-sm">
          {order.order_items.map((item, index) => (
            <li key={`${item.name}-${index}`} className="flex justify-between gap-3">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span className="text-muted-foreground">{naira(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm">
        <span className="text-muted-foreground">
          Subtotal {naira(order.subtotal)}
          {order.discount > 0 ? ` · discount −${naira(order.discount)}` : ""}
          {order.delivery_fee > 0 ? ` · delivery ${naira(order.delivery_fee)}` : ""}
        </span>
        <strong>{naira(order.total)}</strong>
      </div>
      {isSubmitted && (
        <div className="grid gap-2 rounded-lg bg-secondary/60 p-3">
          <p className="text-sm font-semibold">Buyer transfer details</p>
          <p className="text-sm">
            Reference:{" "}
            <span className="font-mono font-semibold">
              {order.transfer_reference || "Not supplied"}
            </span>
          </p>
          <Field label="Note to buyer (required to reject)">
            <Textarea
              rows={2}
              maxLength={300}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Explain why the transfer could not be confirmed…"
            />
          </Field>
        </div>
      )}
      {!compact && (
        <div className="flex flex-wrap gap-2">
          {isSubmitted && (
            <>
              <Button
                size="sm"
                disabled={action.isPending}
                onClick={() =>
                  action.mutate({ orderId: order.id, action: "verify_payment", note: "" })
                }
              >
                <Check /> Verify transfer
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={action.isPending || !note.trim()}
                onClick={() => action.mutate({ orderId: order.id, action: "reject_payment", note })}
              >
                Reject transfer
              </Button>
            </>
          )}
          {canComplete && (
            <Button
              size="sm"
              variant="outline"
              disabled={action.isPending}
              onClick={() => {
                if (window.confirm(`Mark order ${order.code} as completed?`)) {
                  action.mutate({ orderId: order.id, action: "complete", note: "" });
                }
              }}
            >
              Mark completed
            </Button>
          )}
          {canCancel && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              disabled={action.isPending}
              onClick={() => {
                const reason = window.prompt("Reason for cancelling this order:");
                if (reason !== null && reason.trim()) {
                  action.mutate({ orderId: order.id, action: "cancel", note: reason.trim() });
                }
              }}
            >
              Cancel order
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
function PayoutCard({ order, feePercent }: { order: OperatorOrder; feePercent: number }) {
  const [reference, setReference] = useState("");
  const payout = useAction(useServerFn(recordPayout), {
    success: "Seller payout recorded",
    keys: [OPERATOR_KEY],
  });
  const goods = Number(order.subtotal) - Number(order.discount);
  const fee = Math.round((goods * feePercent) / 100);
  const net = goods - fee;
  return (
    <article className="grid gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">
            Order {order.code} · {relationText(order.shops)}
          </h4>
          <p className="text-xs text-muted-foreground">
            {relationText(order.universities)} · Completed {when(order.created_at)}
          </p>
        </div>
        <StatusPill tone="wait">Payout pending</StatusPill>
      </div>
      <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary/60 p-3 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Goods</p>
          <p className="font-semibold">{naira(goods)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Fee ({feePercent}%)</p>
          <p className="font-semibold">{naira(fee)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Seller receives</p>
          <p className="font-semibold text-success">{naira(net)}</p>
        </div>
      </div>
      <form
        className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          payout.mutate({ orderId: order.id, feePercent, reference });
        }}
      >
        <Field label="Bank transfer reference">
          <Input
            required
            minLength={3}
            maxLength={120}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Enter payout transaction reference"
          />
        </Field>
        <Button type="submit" disabled={payout.isPending}>
          <CircleDollarSign />
          {payout.isPending ? "Recording…" : "Record payout"}
        </Button>
      </form>
    </article>
  );
}
function RequestsSection({ data }: { data: OperatorData }) {
  const open = data.requests.filter((request) => ["new", "in_progress"].includes(request.status));
  const closed = data.requests.filter(
    (request) => !["new", "in_progress"].includes(request.status),
  );
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Assisted shopping"
        title="Shop for me requests"
        description="Track shopping lists submitted by customers who need help sourcing items."
      />
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Open requests</h3>
          <StatusPill tone={open.length ? "wait" : "good"}>{open.length} open</StatusPill>
        </div>
        {open.length === 0 ? (
          <Empty title="No open shopping requests" />
        ) : (
          <div className="grid gap-3">
            {open.map((request) => (
              <ShopRequestCard key={request.id} request={request} />
            ))}
          </div>
        )}
      </Panel>
      <details className="rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          Closed requests
          <span className="text-sm font-normal text-muted-foreground">{closed.length}</span>
        </summary>
        <div className="grid gap-3 border-t p-4">
          {closed.length === 0 ? (
            <p className="text-sm text-muted-foreground">No closed requests yet.</p>
          ) : (
            closed.map((request) => <ShopRequestCard key={request.id} request={request} />)
          )}
        </div>
      </details>
    </div>
  );
}
function ShopRequestCard({ request }: { request: ShopRequest }) {
  const [status, setStatus] = useState(request.status);
  const [note, setNote] = useState(request.operator_note ?? "");
  const update = useAction(useServerFn(updateShopRequest), {
    success: "Shopping request updated",
    keys: [OPERATOR_KEY],
  });
  return (
    <article className="grid gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">{request.contact_name}</h4>
          <p className="text-xs text-muted-foreground">
            {request.phone} · {relationText(request.universities)} · {when(request.created_at)}
          </p>
        </div>
        <StatusPill tone={status === "done" ? "good" : status === "cancelled" ? "bad" : "wait"}>
          {status.replaceAll("_", " ")}
        </StatusPill>
      </div>
      <div className="rounded-lg bg-secondary/60 p-3 text-sm">
        <p className="whitespace-pre-wrap">{request.items}</p>
        {request.brands && (
          <p className="mt-2 text-muted-foreground">Preferred brands: {request.brands}</p>
        )}
        {request.budget !== null && (
          <p className="mt-2 font-semibold">Budget: {naira(request.budget)}</p>
        )}
      </div>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          update.mutate({ id: request.id, status, note });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Request status">
            <select
              className={selectClass}
              value={status}
              onChange={(event) => setStatus(event.target.value as ShopRequest["status"])}
            >
              <option value="new">New</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <Field label="Operator note">
            <Input
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Update for the customer"
            />
          </Field>
        </div>
        <Button type="submit" size="sm" className="w-fit" disabled={update.isPending}>
          {update.isPending ? "Saving…" : "Save request"}
        </Button>
      </form>
    </article>
  );
}
function SettingsSection({ data }: { data: OperatorData }) {
  const save = useAction(useServerFn(saveSettings), {
    success: "Marketplace settings saved",
    keys: [OPERATOR_KEY],
  });
  return (
    <div className="grid gap-4">
      <SectionHeading
        eyebrow="Marketplace configuration"
        title="Settings"
        description="Configure the receiving bank account, marketplace fee and campus delivery fee."
      />
      <Panel>
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Settings />
          </span>
          <div>
            <h3 className="font-semibold">Payment and pricing settings</h3>
            <p className="text-sm text-muted-foreground">
              Buyers use these bank details for manual transfers. Checkout remains unavailable while
              the receiving account is incomplete.
            </p>
          </div>
        </div>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            save.mutate({
              bankName: String(form.get("bankName") ?? ""),
              accountName: String(form.get("accountName") ?? ""),
              accountNumber: String(form.get("accountNumber") ?? ""),
              feePercent: Number(form.get("feePercent")),
              deliveryFee: Number(form.get("deliveryFee")),
            });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Receiving bank">
              <Input
                name="bankName"
                maxLength={60}
                defaultValue={data.settings.bankName}
                placeholder="Bank name"
              />
            </Field>
            <Field label="Account name">
              <Input
                name="accountName"
                maxLength={100}
                defaultValue={data.settings.accountName}
                placeholder="Account holder"
              />
            </Field>
            <Field label="Account number" hint="Leave blank to keep checkout closed.">
              <Input
                name="accountNumber"
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                defaultValue={data.settings.accountNumber}
                placeholder="10-digit account number"
              />
            </Field>
            <Field label="Marketplace fee (%)" hint="Deducted from the seller's goods amount.">
              <Input
                name="feePercent"
                type="number"
                min={0}
                max={100}
                step="0.1"
                required
                defaultValue={data.settings.feePercent}
              />
            </Field>
            <Field label="Campus delivery fee (₦)">
              <Input
                name="deliveryFee"
                type="number"
                min={0}
                max={100000}
                step={1}
                required
                defaultValue={data.settings.deliveryFee}
              />
            </Field>
          </div>
          <div className="rounded-lg bg-secondary/60 p-3 text-sm">
            <p className="font-semibold">Checkout status</p>
            <p className="mt-1 text-muted-foreground">
              {data.settings.bankName && data.settings.accountName && data.settings.accountNumber
                ? "Bank details are configured. Buyers can be shown transfer instructions at checkout."
                : "Bank details are incomplete. Checkout should remain closed until all receiving account details are saved."}
            </p>
          </div>
          <Button type="submit" className="w-fit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save marketplace settings"}
          </Button>
        </form>
      </Panel>
      <Panel>
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 size-5 text-muted-foreground" />
          <div>
            <h3 className="font-semibold">Before changing fees</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              The current fee and delivery amounts are configuration values. Confirm the
              marketplace's real operating costs and owner-approved pricing before changing them.
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function RepliesSection({ data }: { data: OperatorData }) {
  const campuses = data.universities.filter((u) => u.status === "live");
  const preferred = campuses.find((u) => u.name.includes("Delta State")) ?? campuses[0];
  const [universityId, setUniversityId] = useState(preferred?.id ?? "");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<{ reply: string; error: string | null } | null>(null);
  const draft = useAction(useServerFn(draftStudentReply), { onDone: setResult });
  const ask = (text: string) => {
    if (!universityId || text.trim().length < 2) return;
    setResult(null);
    draft.mutate({ universityId, question: text });
  };
  return (
    <div className="grid gap-5">
      <SectionHeading
        eyebrow="Student questions"
        title="Reply helper"
        description="Paste a student's question and get a short reply to copy into WhatsApp. It only uses this campus's products, pickup points and delivery rules."
      />
      {campuses.length === 0 ? (
        <Empty title="Open a campus first" />
      ) : (
        <Panel>
          <form
            className="grid gap-4"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              ask(question);
            }}
          >
            <Field label="Campus">
              <select
                className={selectClass}
                value={universityId}
                onChange={(event) => setUniversityId(event.target.value)}
              >
                {campuses.map((u) => (
                  <option key={u.id} value={u.id}>
                    {[u.name, u.campus].filter(Boolean).join(" · ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Student's question">
              <Textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={500}
                rows={3}
                placeholder="e.g. Do you deliver to the hostels, and how much?"
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              {COMMON_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={draft.isPending}
                  onClick={() => {
                    setQuestion(q);
                    ask(q);
                  }}
                  className="rounded-full border bg-background px-3 py-1.5 text-left text-xs font-medium hover:bg-secondary disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            <div>
              <Button type="submit" disabled={draft.isPending || question.trim().length < 2}>
                {draft.isPending ? "Writing…" : result ? "Try again" : "Draft reply"}
              </Button>
            </div>
          </form>
          {result?.error && (
            <p role="alert" className="text-sm text-destructive">
              {result.error}
            </p>
          )}
          {result?.reply && (
            <div className="grid gap-3 rounded-lg border bg-secondary/50 p-4">
              <p data-testid="draft-reply" className="whitespace-pre-wrap text-sm">
                {result.reply}
              </p>
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(result.reply).then(
                      () => toast.success("Reply copied"),
                      () => toast.error("Could not copy. Select the text and copy it."),
                    );
                  }}
                >
                  <Copy /> Copy reply
                </Button>
              </div>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
