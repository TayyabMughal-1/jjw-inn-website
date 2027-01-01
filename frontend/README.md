# Frontend

Next.js App Router frontend for The Jonathan Jasper Wright Inn. Existing hotel pages remain available alongside the Stitch-based public blog and blog admin screens.

## Run locally

Follow the steps in the [main README](../README.md). Start the Laravel API first, then run this from the `frontend` folder:

```powershell
npm.cmd run dev -- --port 3001
```

Open `http://localhost:3001`. Open `/admin` to create the first admin account or to sign in.

## Routes

- `/` — Home
- `/about`
- `/accommodations`
- `/cannonborough-suite`
- `/elliotborough-apartment`
- `/contact`
- `/policies`
- `/sister-properties`
- `/blog` — Public blog listing, dynamically loaded from Laravel.
- `/blog/[slug]` — Public article page.
- `/admin` — Overview.
- `/admin/blogs` — Search, filter, feature, publish, and manage posts.
- `/admin/blogs/new` — Create a post.
- `/admin/blogs/[id]/edit` — Edit and preview a post, and check its Google index status.
- `/admin/categories`, `/admin/authors`, `/admin/reviews`, `/admin/settings`
- `/admin/users` — Accounts and roles, for admins only.

The Media Library entry in the admin sidebar is marked Soon.
