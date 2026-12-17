# KAMPUS KART – roadmap

Campus marketplace ("Your campus. Your cart."). Reference for look, content and structure:
https://study-hall-market.lovable.app. This file is the shared plan for Lovable and any other
coding assistant (ChatGPT via GitHub). Keep it short and current: move items to Done as they land.

## State of the base (17 Dec 2026)

Typecheck, lint, tests (`bun run test`) and `bun run build` all pass. No screen is built yet:
`/` still shows the blank starter page, and nothing has been tried in a running browser.

## Done

- Backend (Lovable Cloud): tables for universities, waitlists, pickup points, profiles, student
  verification, shops (+ private seller details), products, orders and order items, reviews,
  saved products, shop-for-me requests, marketplace settings, and an `operator` role.
  Seeded: 4 live campuses, 26 waitlist universities, one "Main gate pickup point" per live campus.
- Sign-in (Lovable Auth: Google, Lovable, emailed code) wired on the server: `src/integrations/auth`,
  `src/routes/api/auth.$.ts`.
- Server functions in `src/lib/*.functions.ts` (all checked for auth; none exercised from a screen):
  - `catalog`: getUniversities, getCampusCatalog, getProduct
  - `account`: getMe, saveProfile, submitVerification, joinWaitlist, requestUniversity, toggleSaved,
    getSavedProducts, createShopRequest, listMyShopRequests
  - `orders`: placeOrder, listMyOrders, submitPayment, cancelOrder, confirmReceived, leaveReview
  - `seller`: getSellerHome, applySeller, saveProduct, deleteProduct, uploadProductImage, sellerUpdateOrder
  - `operator`: getOperatorData, saveUniversity, savePickupPoint, removePickupPoint, reviewStudent,
    reviewShop, operatorOrderAction, recordPayout, saveSettings, updateShopRequest
- Pricing rules with tests: `src/lib/pricing.ts`, `src/test/pricing.test.ts`.
- Client helpers: `src/lib/store.ts` (cart + chosen campus), `src/lib/queries.ts`, `src/hooks/use-me.ts`.
- Components: `src/components/auth-dialog.tsx` (sign-in dialog), `src/components/campus-picker.tsx`
  (type-your-university picker with waitlist / request flow).
- Brand: colours and fonts in `src/styles.css`, logo and product pictures in `src/assets`,
  icons in `public/` (favicon.png, icon-192/512, apple-touch-icon).

## Business rules (already enforced in the backend – screens must respect them)

- Any university can be typed in; unlisted ones can be requested, non-live ones offer a waitlist.
  Only live campuses can buy or sell.
- Seller applications need operator approval. Student verification is reviewed by hand.
- Payment is a manual bank transfer: buyer submits a reference, operator verifies it, and only then
  does the seller see the order. Checkout stays closed while the bank details in settings are blank.
- Buyers choose a pickup point or on-campus delivery.
- Reviews only from buyers of completed orders.
- Payout is recorded per completed order with the marketplace fee deducted.
- 10% off frozen foods for verified students, 1–31 January 2027.
- The operator area is role-gated and never linked from the site.

## To do, in this order

1. **App shell** – `src/routes/__root.tsx`: load the session, wrap with the auth session and
   auth dialog providers, add the sonner `<Toaster />`, real title/description, `favicon.png`,
   font links. Set the auth error URL to `/sign-in`.
2. **Site chrome** – header (logo, campus picker, search, buy/sell switch, cart, account), footer
   (no operator link), mobile bottom bar.
3. **Storefront** `/` (replace the placeholder in `src/routes/index.tsx`) and `/product/$id`.
4. **Cart and checkout** `/cart` – pickup or delivery, place order, show transfer details, submit
   transfer reference.
5. **Orders** `/orders` – status, cancel, confirm received, leave a review.
6. **Account** `/account` – profile, student verification, saved products; `/sign-in`.
7. **Seller area** `/seller` – apply, products with image upload, orders.
8. **Operator** `/operator` – universities and demand, pickup points, student and shop reviews,
   transfer verification, payouts, settings, shop-for-me requests.
9. **Shop for me** `/shop-for-me` and **Help** `/help`.
10. **Installable app** – `public/manifest.webmanifest`, install button (no service worker in preview).
11. **Browser checks** of sign-in, checkout (buyer → operator → seller → payout) and operator access.
12. **Research write-up** – Glovo and Temu weak points and how KAMPUS KART answers them (not done;
    the build so far follows the weak points listed in the original brief).

## Waiting on the owner

- Real marketplace fee (placeholder 10%) and delivery fee (placeholder ₦0).
- Real pickup points per campus.
- Bank name, account name and account number for transfers.

## Not connected yet

- Online card payments: transfers are verified by hand.
- Emails or notifications for order and review updates.
