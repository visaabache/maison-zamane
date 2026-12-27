# Maison Zmane

Online store for vintage watches, with a WordPress-style dashboard. It runs on Cloudflare Workers with one D1 database.

- `public/` the store. `public/data.js` holds the sample watches and default texts.
- `public/admin/` the dashboard screens. `worker/` the server: shop data, orders, photos, login.

## Deploy

From this folder: `npx wrangler@latest deploy`. Watches, orders, photos and texts stay in the database.

If the file upload is refused (some cloud workspaces replace the login header), use `npx wrangler@latest deploy -c wrangler.pack.jsonc`. It packs `public/` inside the Worker and gives the same store.

## Admin password

In Cloudflare: Workers & Pages, maison-zmane, Settings, Variables and Secrets, Add. Type Secret, name `ADMIN_PASSWORD`. Then log in at `/admin/` as `admin` and set your own password in Settings. Never put a password in a file or a chat.

## Forgot the password

`npx wrangler@latest d1 execute maison-zmane --remote --command "DELETE FROM store WHERE k = 'admin'"`
then log in with the `ADMIN_PASSWORD` secret again (or set a new one in Cloudflare).

## Backup

`npx wrangler@latest d1 export maison-zmane --remote --output backup.sql` saves everything, customer details included. Keep the file private.

## Try it on your computer

Put `ADMIN_PASSWORD=anything` in a file named `.dev.vars`, then run `npx wrangler@latest dev`.

## How an order works

The customer orders in the store and the order is saved in the dashboard (nothing is sent by WhatsApp). Prices include delivery.
New: contact the customer with the ready message. Waiting for deposit: the watch is reserved. Deposit paid: ship it. Shipped: the rest is paid on delivery. Completed: sold.
The deposit (30%) and the bank details are in Settings. The bank details are never sent to the store.

## Browsers

`boot.js` starts the store, then `app.js`. The 3D part (`vendor/three.js`, `watch.js`) loads after it and needs Safari 15 or later; without 3D the store shows photos or drawings instead. `tools/three.mjs` rebuilds `vendor/three.js`: run it when the store uses a new part of three.js.
