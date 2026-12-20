# Reply helper for student questions

## What you get

A new "Replies" tab in your private operator area. You paste (or tap) a student's question, pick the campus, and get a short reply ready to copy into WhatsApp. It is for you only; students and sellers never see it.

- Text box for the student's question, plus one-tap common questions:
  "How much is delivery?", "How do I pay?", "Where do I collect?", "Do you have ...?",
  "How long does it take?", "Can I pay cash?", "Is this real?", "How do I sell?"
- Campus selector, set to Delta State University by default.
- The reply: under 60 words, friendly, plain English, WhatsApp-ready, with a Copy button and a "Try again" button.
- If the answer is not in KAMPUS KART's own information, the reply says it will be confirmed instead of inventing something.

## What the helper knows (read fresh each time)

- The campus: name, city, whether it is open or on the waitlist.
- Pickup points for that campus.
- Products on sale there: name, price, unit, shop, in stock or sold out.
- Delivery fee and the rules: prepaid transfer only, no cash; pay KAMPUS KART, never the seller; pickup or on-campus delivery by the campus rider; verified-student 10% off frozen foods in January 2027.
- Whether checkout is open (bank details filled in).

It never includes the bank account number, buyer details or seller private details.

## Delivery price decision

- Rider is paid ₦1,000 per delivery.
- Student pays ₦500; KAMPUS KART covers ₦500 for the first 20 orders, then you review.
- Step: set the delivery fee in Settings to ₦500 (it is ₦0 today). No other change to checkout.

## Steps

1. Install the AI Gateway package and prepare it for the default text model.
2. Add the server side of the helper: operator-only, gathers the facts above, asks the model for one short reply.
3. Add the "Replies" tab to the operator area.
4. Set the delivery fee to ₦500.
5. Add a small test: the facts handed to the model contain the delivery fee, the no-cash rule and the pickup points, and never the bank account number.
6. Try it in the running app as the operator with three questions; update roadmap.md.

## Technical details

- `src/lib/assistant.server.ts`: `buildCampusFacts()` (pure, tested) and the gateway call with `streamResponse` from `@lovable.dev/ai-gateway`, model `openai/gpt-6.1-sol`, stream read to the end on the server, no timeout, `GatewayError` mapped to a plain message.
- `src/lib/operator.functions.ts`: `draftStudentReply` server function with `requireSupabaseAuth` + `assertOperator`, zod input `{ universityId, question (max 500 chars) }`.
- `src/routes/operator.tsx`: new entry in the tab list and a `RepliesTab` using the existing `useAction` hook.
- Products capped at 60 per campus in the prompt. Nothing is stored; no database change.
- `src/test/assistant.test.ts` for step 5.

## Optional ideas

- Save your favourite replies for reuse.
- A button on each order that drafts the delivery message for the Valer rider.
