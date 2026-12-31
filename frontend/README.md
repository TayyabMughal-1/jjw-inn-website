# Frontend

Next.js App Router frontend for The Jonathan Jasper Wright Inn. Existing hotel pages remain available alongside the Stitch-based public blog and blog admin screens.

## Run locally

Start the Laravel API in a separate terminal first. Follow the setup in [`../backend/README.md`](../backend/README.md), including setting `BLOG_ADMIN_TOKEN` in `backend/api/.env` and running the API on `http://127.0.0.1:8000`.

Then run Next.js:

```powershell
cd C:\Users\conne\Desktop\jjw-inn-website\frontend
Copy-Item .env.local.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`. Sign in at `/admin/blogs` with the backend `BLOG_ADMIN_TOKEN` value.

## Routes

- `/` — Home
- `/about`
- `/accommodations`
- `/cannonborough-suite`
- `/elliotborough-apartment`
- `/contact`
- `/policies`
- `/sister-properties`
- `/blog` — Public blog listing, dynamically loaded from Laravel with a bundled fallback.
- `/blog/[slug]` — Public article page.
- `/admin` — Redirects to the blog admin dashboard.
- `/admin/blogs` — Search, filter, feature, publish, and manage posts.
- `/admin/blogs/new` — Create a post.
- `/admin/blogs/[id]/edit` — Edit and preview a post.

The Categories, Media Library, and Settings entries in the admin sidebar are marked Soon. Blog category, tag, SEO, cover, and inline-image controls are available in the post editor.
