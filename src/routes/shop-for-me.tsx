import { createFileRoute } from "@tanstack/react-router";

import { Empty, Page, PageTitle } from "@/components/route-states";

// Placeholder: see roadmap.md for what this page still needs.
export const Route = createFileRoute("/shop-for-me")({
  head: () => ({
    meta: [
      { title: "Shop for me – KAMPUS KART" },
      { name: "description", content: "Shop for me on KAMPUS KART, the campus marketplace." },
      { property: "og:title", content: "Shop for me – KAMPUS KART" },
      {
        property: "og:description",
        content: "Shop for me on KAMPUS KART, the campus marketplace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ShopForMePage,
});

function ShopForMePage() {
  return (
    <Page className="max-w-3xl">
      <PageTitle title="Shop for me" />
      <Empty title="Coming soon">
        <p>Sending us a shopping list is not available yet. This page is not built yet.</p>
      </Empty>
    </Page>
  );
}
