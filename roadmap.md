# KAMPUS KART – roadmap

Campus marketplace ("Your campus. Your cart."). Reference for look, content and structure:
https://study-hall-market.lovable.app. This file is the shared plan for Lovable and any other
coding assistant (ChatGPT via GitHub). Keep it short and current: move items to Done as they land.

## State of the base (17 Dec 2026)

The shop-facing screens are partly built (see below). Nothing has been tried in a running browser.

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

## Built on 17 Dec 2026 (typecheck, lint, tests and build pass; NOT yet tried in a running browser)

- App shell (`src/routes/__root.tsx`): session loading, auth providers, toaster, title, icons, fonts,
  manifest link. Auth error URL is `/sign-in`.
- Site chrome (`src/components/site-chrome.tsx`): header, footer (no operator link), mobile bottom
  bar, install button. Hidden on `/operator`.
- Storefront `/`, product page `/product/$id`, cart and checkout `/cart`, orders `/orders`, `/sign-in`.
- Helpers: `src/hooks/use-action.ts`, `src/hooks/use-install.ts`, `src/components/route-states.tsx`,
  `src/components/form.tsx`, `src/components/product-card.tsx`, `src/lib/session.functions.ts`.
- `public/manifest.webmanifest` (no service worker).

## Built on 20 Dec 2026

- Reply helper: operator "Replies" tab drafts a short WhatsApp reply to a student's question from the
  campus's products, pickup points and delivery rules. `src/lib/assistant.ts` (facts, tested),
  `src/lib/assistant.server.ts` (AI Gateway, `openai/gpt-6.1-sol`), `draftStudentReply` in
  `operator.functions.ts`. Types in `src/generated/ai-gateway` are generated, never hand-edited.
- Delivery: student pays ₦500 (settings), rider is paid ₦1,000, KAMPUS KART covers the difference
  for the first 20 pilot orders.

## To do, in this order

1. **Browser check** of everything listed under "Built on 17 Dec" (nothing was opened in a browser).
2. **Account** `/account` – placeholder page now. Needs profile (saveProfile), student verification
   (submitVerification), saved products (getSavedProducts), sign out and manage account.
3. **Seller area** `/seller` – placeholder page now. Needs apply, products with image upload, orders.
4. **Operator** `/operator` – no route file yet. Needs universities and demand, pickup points, student
   and shop reviews, transfer verification, payouts, settings, shop-for-me requests. Role-gated.
5. **Shop for me** `/shop-for-me` and **Help** `/help` – placeholder pages now.
6. **Browser checks** of sign-in, checkout (buyer → operator → seller → payout) and operator access.
7. **Research write-up** – Glovo and Temu weak points and how KAMPUS KART answers them (not done).

## Waiting on the owner

- Real marketplace fee (placeholder 10%) and delivery fee (placeholder ₦0).
- Real pickup points per campus.
- Bank name, account name and account number for transfers.

## Not connected yet

- Online card payments: transfers are verified by hand.
- Emails or notifications for order and review updates.
