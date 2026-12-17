# Kampuskart 

Rebuild my campus marketplace app KAMPUS KART ("Your campus. Your cart.") as a new project. The current version is live at https://study-hall-market.lovable.app. Use it as the reference for look, content and structure. The user's request, in their words:

"Research Glovo and temu and find weak points for this proposal that you can solve.

The first one I want to point out is the fact that the options for universities are very limited. What I mean is, the constraint for the universities. I need it to be instead of a fixed number of university's, the university (for students) should be given chance for the user to type in his/her university (which may then pop up as a confirmed uni or location where we operate)

the seller and buyer optionality of signin I like (but as I said, for it to fulfil how working models already do this but with a focus on uni-students)

Me as the editor or maker, I should have a separate login path.

In the end I want this into a fully executable mobile app/laptop"

## What the current app has (from its live site)
- **Storefront (/):** the hero reads "Campus shopping, made easier.", with "Shop campus picks" and "Shop for me" buttons. Below it are category tiles (Groceries, Cooked meals, Fresh produce, Personal care, Frozen foods, Snacks & drinks, Household), a promo card ("10% student discount", frozen foods, 1–31 January 2027, for verified students) and product cards priced in ₦ with save and add-to-cart buttons. There's a "Shop for me" section ("Send the list. We'll find the rest.", where students send a shopping list and preferred brands), "Meet the campus shops" vendor tiles, and a 3-step section: Pick your campus, Find your good stuff, Pickup or delivery. The header has search, a campus dropdown, the cart, Sell and Sign in.
- **Campus dropdown:** fixed to 4 options only: University of Lagos · Akoka Campus; University of Nigeria · Enugu Campus; University of Ibadan · Main Campus; University of Nigeria · Nsukka Campus.
- **Buyer sign-in:** a modal titled "Your buyer account" with Continue with Google or Lovable, for saved details, student verification, orders and checkout.
- **Seller portal (/seller):** a separate area. Sellers apply with their campus, contact details, an identity or business reference and a payout account. An operator approves, rejects with a note, or suspends. Approved sellers publish products and see an order only after payment is verified. The operator deducts the marketplace fee and records the payout along with its transfer reference.
- **Operator portal (/operator):** a restricted area for reviewing identity details, approving universities, verifying transfers by hand and recording seller payouts. Signing in also requires the operator role. It is currently linked in the public footer ("Operator management").
- Products and vendors are labelled previews. Only "LIVE PRODUCT" items from approved sellers can be checked out.

## Weak points found (from Glovo and Temu research and the live app), to solve in this build
- **Fixed university list:** students type their university and get suggestions as they type. A university where we operate shows as confirmed. One we don't serve yet can still be submitted, so the student joins its waitlist or the request is sent for operator approval. The operator sees demand for each university to decide where to expand.
- **Buyer and seller sign-in:** keep both options (the user likes this). Make it work the way established apps like Glovo and Vinted do, but focused on university students: one account that can buy and also become a seller, with a buyer/seller switch, plus student verification.
- **Separate login path for the owner/editor:** a dedicated operator/admin login route that isn't linked from the public storefront, with role-based access.
- **Trust (Temu's weak spot: fake reviews, poor quality, hard refunds):** verified-student sellers, reviews only from buyers who completed an order, and a clear order status from paid to ready to delivered or picked up.
- **Delivery (Glovo's weak spot: slow service, areas dropped):** campus pickup points or on-campus delivery, chosen at checkout.
- **Mobile app and laptop:** a fully working, installable app (PWA) that works well on phones and laptops.

## Open (builder decides)
Architecture and backend, auth methods, the starting list of universities (seed it with the 4 campuses as live), how student verification works, the payment flow (keep the current manual transfer verification unless something better is easy to do now, and say what's left to connect), empty and loading states, and layouts across devices.

Build a real working app, not a clickable prototype.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2425ed8d-2fde-4523-a846-63c252d564f4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
