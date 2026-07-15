# Budget Tracker

A static, no-build multi-page budget tracker: Dashboard, Transactions, Categories, and Export. Data is stored per-browser in `localStorage` — nothing goes to a server.

## Run locally

No build step, no dependencies. Just serve the folder statically, e.g.:

```
npx serve .
```

or open `index.html` directly in a browser.

## Deploy to Vercel (via GitHub)

1. Create a new empty repository on GitHub (no README/license, so it stays empty).
2. In this folder, add the remote and push:
   ```
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
3. Go to [vercel.com/new](https://vercel.com/new), import that GitHub repository.
4. Framework preset: **Other** (static site, no build command, no output directory needed — `vercel.json` is already configured for clean URLs).
5. Click **Deploy**. Vercel will give you a live URL, and every future push to `main` redeploys automatically.

## Project structure

```
index.html          Dashboard (stats + pie/bar charts + recent transactions)
transactions.html    Add/edit/delete transactions, filter by month
categories.html      Create/delete custom categories
export.html          Export filtered transactions to CSV
css/style.css        Shared styles (light/dark aware)
js/store.js          localStorage data layer shared by every page
js/dashboard.js       js/transactions.js      js/categories.js      js/export.js
```
