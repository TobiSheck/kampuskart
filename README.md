# KAMPUS KART 🛒

> **Your campus. Your cart.**  
> Hyperlocal e-commerce, verified student vendors, and last-mile dispatch logistics tailored for African tertiary institutions.

---

## 💡 The Opportunity

Mainstream delivery platforms (e.g., Glovo, Chowdeck) and cross-border marketplaces (e.g., Temu) struggle inside university campuses:
- **High delivery fees:** ₦800–₦1,500 delivery charges break unit economics on a ₦2,500 student meal or grocery basket.
- **Access barriers:** External dispatch riders often cannot navigate campus gates, faculty zones, or student hostels.
- **Trust & quality:** Unverified sellers, fake ratings, and delayed refunds erode buyer confidence.

**KAMPUS KART** solves this with a campus-native marketplace built for low-trust, high-frequency student demand:
1. **Dynamic Campus Discovery:** Students type their institution to find active campus hubs or join waitlists, giving us clear demand signals for expansion.
2. **Escrow & Quality Control:** Buyers prepay via bank transfer; funds are held centrally until delivery is confirmed. Sellers receive consolidated daily payouts at 6:00 PM.
3. **Dedicated Campus Fleet:** Integrated with dispatch partners like **Valer Logistics**, matching designated motorbike riders and campus runners to specific university zones.
4. **Verified Student Vendors:** Student entrepreneurs and local campus merchants sell with verified badges, real order reviews, and direct inventory controls.

---

## 🚀 Key Modules

### 1. Buyer Storefront & PWA (`/`)
- Mobile-first, installable Progressive Web App (PWA).
- Type-ahead campus selector covering live campuses (launching with Delta State University, Abraka) and automated waitlist tracking for upcoming schools.
- Fast category browsing (Groceries, Cooked meals, Fresh produce, Frozen foods, Personal care, Snacks & drinks, Household).
- Flexible fulfillment: on-campus pickup points (₦0) or hostel delivery via campus dispatch.

### 2. Seller Portal (`/seller`)
- Multi-step onboarding with campus affiliation, identity checks, and payout bank details.
- Inventory manager with instant in-stock/sold-out toggles, product photo uploads, and pricing controls.
- Live order queue displaying paid orders with step-by-step dispatch actions (`Ready` → `On the way` → `Delivered`).
- Daily earnings breakdown and fee transparency.

### 3. Operator Command Center (`/operator`)
- Role-gated administrative suite completely isolated from public navigation.
- Manual transfer verification queue matching student bank receipts against central accounts.
- University demand heatmap & expansion manager.
- Dispatch rider registry linking specific logistics partners (e.g., Valer Logistics) and riders to individual campuses.
- Daily 6:00 PM seller payout settlement tools.

### 4. Student Verification & Account (`/account`)
- Seamless buyer account management.
- Student matriculation/ID verification flow granting verified badges and exclusive student discounts.

---

## 🛠️ Tech Stack

- **Framework:** [TanStack Start](https://tanstack.com/start) (React 19, TypeScript, SSR/SSG)
- **Styling & UI:** Tailwind CSS v4, custom semantic design tokens, DM Sans & Space Grotesk typography
- **Data & Auth:** Lovable Cloud (PostgreSQL, Row-Level Security, Managed OIDC Identity)
- **Architecture:** Guarded server functions (`createServerFn`), zero direct browser database queries

---

## 📦 Getting Started

### Prerequisites
- [Bun](https://bun.sh) (v1.2+)

### Local Setup
```bash
# Clone the repository
git clone https://github.com/TobiSheck/kampuskart.git
cd kampuskart

# Install dependencies
bun install

# Start development server
bun run dev
Quality Checks

bun run lint      # Code quality & formatting
bun run test      # Unit and domain tests
bun run build     # Production bundle validation


📄 License

Private & Proprietary. All rights reserved by KAMPUS KART.


You can copy this directly into your GitHub repository's `README.md`, or if you'd like any section refined or tailored further, let me know!


