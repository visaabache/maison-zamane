# Maison Zmane

Online store for vintage watches, with a WordPress-style dashboard. It runs on Cloudflare Workers with one D1 database.

- `public/` the store. `public/data.js` holds the sample watches and default texts.
- `public/admin/` the dashboard screens. `worker/` the server: shop data, orders, photos, login.

## First deploy (on your computer, in this folder)

1. `npx wrangler@latest deploy` creates the Worker and its database. If Wrangler offers to write the database id into `wrangler.jsonc`, say yes.
2. `npx wrangler@latest secret put ADMIN_PASSWORD` then type a long password when it asks. Never put it in a file or a chat.
3. Open `/admin/`, log in as `admin`, and set your own password in Settings.

Next updates: `npx wrangler@latest deploy`. Watches, orders, photos and texts stay in the database.

## Forgot the password

`npx wrangler@latest d1 execute maison-zmane --remote --command "DELETE FROM store WHERE k = 'admin'"`
then log in with the `ADMIN_PASSWORD` secret again (or set a new one with step 2).

## Backup

`npx wrangler@latest d1 export maison-zmane --remote --output backup.sql` saves everything, customer details included. Keep the file private.

## Try it on your computer

Put `ADMIN_PASSWORD=anything` in a file named `.dev.vars`, then run `npx wrangler@latest dev`.
