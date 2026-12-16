# KAMPUS KART rebuild – open tasks

Done: Lovable Cloud + accounts, database (universities, waitlists, pickup points, profiles, student verification, shops, products, orders, reviews, shop-for-me, settings, operator role), brand assets and icons, colours and fonts, pricing rules + tests, server functions (catalogue, account, orders, seller, operator), sign-in dialog, type-your-university picker.

Open (stopped when credits ran out):
- Fix typecheck errors in the files above (see /tmp/observability/build-errors.log)
- __root.tsx: session loading, AuthSessionProvider, AuthDialogProvider, Toaster, app title/description, favicon.png, manifest and fonts links; errorURL "/sign-in" in auth.server.ts
- Site shell (header, search, buy/sell switch, footer without operator link, mobile bottom bar)
- Pages: / (storefront), /product/$id, /cart (pickup or delivery checkout), /orders, /account (student verification), /shop-for-me, /seller, /operator (unlinked, role-gated), /sign-in, /help
- public/manifest.webmanifest + install button
- Browser checks of sign-in, checkout and operator flows
