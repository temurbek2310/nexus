<h1 align="center">NEXUS</h1>

<p align="center">An online electronics shop with a storefront, customer accounts, card checkout and an admin panel. The interface is in Uzbek.</p>

<p align="center"><b><a href="https://nexusormo.vercel.app">Open the live site</a></b></p>

<p align="center"><a href="https://nexusormo.vercel.app"><img src="docs/preview.jpg" width="100%" alt="NEXUS home page with a camera and the headline in Uzbek"></a></p>

## Features

**Shop**
- Catalogue with search, category and price filters, sorting and pages
- Product pages, discounts, wishlist and a cart that is remembered in the browser
- Checkout with saved delivery addresses, coupon codes and Stripe card payment

**Customer account**
- Orders, payments, addresses, wishlist and profile settings

**Admin panel**
- Manage products, categories, coupons, orders and users
- Image uploads for products and categories
- Only users with the `admin` role can open it

Prices, tax and totals are calculated on the server. An order is marked paid only after Stripe confirms the full amount.

## Tech stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, MongoDB with Mongoose, Clerk (sign-in), Stripe (payments), UploadThing (images) and Zustand (cart and wishlist).

## Run locally

```bash
git clone https://github.com/temurbek2310/nexus.git
cd nexus
npm install
npm run dev
```

Create `.env.local` first:

| Variable | What it is for |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Sign-in |
| `CLERK_WEBHOOK_SECRET` | Copies new Clerk users into the database |
| `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Card payments. The site runs without them, but checkout does not |
| `UPLOADTHING_TOKEN` | Image uploads in the admin panel |

Point a Clerk webhook at `/api/webhooks/clerk` for the user created, updated and deleted events. To make the first admin, set `role` to `admin` on that user in the `users` collection.

## Project structure

```text
app/(browse)/     storefront, cart, checkout and sign-in
app/dashboard/    customer account
app/admin/        admin panel
lib/actions/      server actions
lib/models/       database models
lib/auth.ts       sign-in and admin checks
lib/pricing.ts    tax, shipping and totals
store/            cart and wishlist state
```

## Known limits

- If a customer closes the tab before the success page loads, the order stays unpaid.
- Stock is not checked or reduced at checkout.
- A coupon use is counted when the payment is confirmed, so customers paying at the same moment can go slightly over its limit.
