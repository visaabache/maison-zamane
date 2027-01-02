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

## Emails

`worker/mail.js` sends them through Brevo, from contact@maisonzmane.store: a notice to the owner for each new order, a confirmation to the customer, then a message when the owner changes the status (a tick box on the order). The words are in `public/letters.js`, shared with the WhatsApp message of the order screen. Each order lists its emails and says why one failed.
To turn them on: 1. in Brevo, add and verify the domain maisonzmane.store (it gives DNS records for Cloudflare); 2. in Brevo, make an API key and turn off the blocking of unknown IP addresses for API keys, because Cloudflare has many; 3. in Cloudflare, add it to this Worker as the secret `BREVO_KEY`; 4. in the dashboard, Settings, Emails, write your address and send a test.
Answers go to contact@maisonzmane.store: turn on Email Routing for the domain in Cloudflare and send this address to your mailbox.
Without the secret or your address nothing is sent and the order form does not ask for an email. Limits against abuse: 3 confirmations a day for one address, 100 a day in all.

## Blog, search engines and tracking

`worker/home.js` holds the store’s address (maisonzmane.store) and sends the first address and www to it.

`worker/watch.js` makes the page of each watch: `/montres/alex-max` in French, `/en/watches/alex-max` in English. It fills `public/index.html` with the watch, so that Google and WhatsApp can read it, then `app.js` takes over. `public/page.js` holds the address and title rules for both. A new published watch gets its page and its line in the sitemap by itself; the address does not change when the watch is renamed.

`worker/blog.js` makes the blog (`/blog/`), the privacy page, `sitemap.xml` and `robots.txt`. They use the address the store is visited at, so nothing changes in the code when the domain changes. The first articles are in `worker/articles.js` and are copied to the database once; edit them in the dashboard. `public/post.js` turns the text of an article into a page.
`public/track.js` loads the Meta pixel, the Google tag and the TikTok pixel set in the dashboard (Tracking), only after the visitor accepts cookies. The outside addresses they need are in `public/_headers` and in `worker/blog.js`; both must be the same.

## Browsers

`boot.js` starts the store, then `app.js`. The 3D part (`vendor/three.js`, `watch.js`) loads after it and needs Safari 15 or later; without 3D the store shows photos or drawings instead. `tools/three.mjs` rebuilds `vendor/three.js`: run it when the store uses a new part of three.js.
