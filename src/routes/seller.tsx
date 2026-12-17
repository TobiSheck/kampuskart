import { createFileRoute } from "@tanstack/react-router";

import { Empty, Page, PageTitle } from "@/components/route-states";

// Placeholder: see roadmap.md for what this page still needs.
export const Route = createFileRoute("/seller")({
  head: () => ({
    meta: [
      { title: "Sell on KAMPUS KART – KAMPUS KART" },
      {
        name: "description",
        content: "Sell on KAMPUS KART on KAMPUS KART, the campus marketplace.",
      },
      { property: "og:title", content: "Sell on KAMPUS KART – KAMPUS KART" },
      {
        property: "og:description",
        content: "Sell on KAMPUS KART on KAMPUS KART, the campus marketplace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SellerPage,
});

function SellerPage() {
  return (
    <Page className="max-w-3xl">
      <PageTitle title="Sell on KAMPUS KART" />
      <Empty title="Coming soon">
        <p>The seller area (apply, add products, handle orders) is not built yet.</p>
      </Empty>
    </Page>
  );
}
