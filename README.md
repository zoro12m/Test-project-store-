# iPhone World

Online shop for iPhones and accessories, with a dashboard for the owner. Next.js, React and Postgres.

## Try it

```
npm install
npm run dev
```

With no database set, it opens as a sample shop kept in memory. Go to `/account` and press **Sign in** to open the dashboard. Everything resets when the server stops.

## Put it online

1. Create a Postgres database (Supabase, Neon or any other) and a hosting project that runs Next.js, such as Vercel.
2. Set the variables from `.env.example` in the hosting project. `DATABASE_URL`, `SITE_URL`, `OWNER_EMAIL` and `OWNER_PASSWORD` are needed the first time.
3. Deploy. The build creates the tables in a schema of their own, called `store`, then the owner account. It touches nothing else in the database.
4. Sign in at `/account`, open **Settings**, and fill in the WhatsApp number, delivery areas and policies.
5. Remove `OWNER_PASSWORD` from the hosting project.

The site refuses to start on a live server without `DATABASE_URL`, because orders kept in memory would be lost.

## What to know before changing it

- Money is whole cents. `priceCart` in `src/lib/catalog.ts` is the only place totals are worked out; the browser shows what it returns.
- `createOrder` in `src/lib/store.ts` locks the stock, prices the cart again, and accepts each order once however many times it is sent.
- Anything sent to a customer goes through `publicProduct`, which removes cost prices.
- Every function in `src/actions/admin.ts` checks who is signed in. Pages under `/admin` check again.
- Until a product has a photo, the shop shows a drawing from `src/components/Art.tsx`.
- `db/schema.sql` runs on every build, so it must stay safe to run twice.

## Commands

| | |
|---|---|
| `npm test` | Prices, codes, search, stock and orders |
| `npm run typecheck` | Types |
| `npm run db:migrate` | Create or update the tables |
| `npm run demo:build` | One static page with the whole shop, for showing the design (see `demo/`) |
