import { createFileRoute } from "@tanstack/react-router";

import { Empty, Page, PageTitle } from "@/components/route-states";

// Placeholder: see roadmap.md for what this page still needs.
export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help – KAMPUS KART" },
      { name: "description", content: "Help on KAMPUS KART, the campus marketplace." },
      { property: "og:title", content: "Help – KAMPUS KART" },
      { property: "og:description", content: "Help on KAMPUS KART, the campus marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <Page className="max-w-3xl">
      <PageTitle title="Help" />
      <Empty title="Coming soon">
        <p>
          How KAMPUS KART works: choose your campus, order from approved campus shops, pay by bank
          transfer, then collect at a pickup point or get on-campus delivery. A fuller help page is
          not built yet.
        </p>
      </Empty>
    </Page>
  );
}
