import { createFileRoute } from "@tanstack/react-router";

import { Empty, Page, PageTitle } from "@/components/route-states";

// Placeholder: see roadmap.md for what this page still needs.
export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account – KAMPUS KART" },
      { name: "description", content: "Account on KAMPUS KART, the campus marketplace." },
      { property: "og:title", content: "Account – KAMPUS KART" },
      { property: "og:description", content: "Account on KAMPUS KART, the campus marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  return (
    <Page className="max-w-3xl">
      <PageTitle title="Account" />
      <Empty title="Coming soon">
        <p>
          Your profile, student verification and saved products will be managed here. This page is
          not built yet.
        </p>
      </Empty>
    </Page>
  );
}
