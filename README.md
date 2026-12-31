# The Civic Chronicle (`news-room`)

An online local news platform built with **Next.js 16 (App Router)**, **Tailwind CSS v4**, **Prisma + PostgreSQL**, and **Auth.js v5**.

## Core Features

- **Zero-Friction Public Reading**: Loads immediately like a social news feed—visitors can browse newspaper-style article containers and expand full stories without logging in.
- **Newspaper-Style Feed Containers**: Each feed item displays the news desk, locality, **editor name**, **posted time**, headline, and the **editor-selected article section** (`feedExcerpt`).
- **Quick-Expand & Standalone Articles**: Clicking an article expands it over the feed (`@modal/(.)articles/[slug]`) while maintaining a shareable `/articles/[slug]` full page.
- **Auth-Gated Engagement**: Liking, disliking, commenting, reporting, and subscribing prompt unauthenticated visitors with an inline login/signup gate.
- **Three Roles (RBAC)**:
  - `READER`: Vote, comment/reply, report, subscribe to editors, and receive priority notifications.
  - `EDITOR`: Author/publish articles in `/studio`, choose which section of the article appears on the front-page feed, and notify subscribers.
  - `ADMIN`: Moderate reported articles/comments (`/admin/reports`), manage user roles and suspensions (`/admin/users`), and configure news sections (`/admin/sections`).
- **Priority Editor Notifications**: Subscribing to an editor triggers high-priority notifications in `/notifications` whenever that editor publishes a new article.

## Setup with Supabase PostgreSQL

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. In the [Supabase Dashboard](https://supabase.com/dashboard), open your project → **Connect** → **ORMs** → **Prisma**, and copy both connection strings into `.env`:
   - `DATABASE_URL`: **Transaction pooler** (port `6543`, with `?pgbouncer=true`) for Next.js runtime queries.
   - `DIRECT_URL`: **Direct connection** or **Session pooler** (port `5432`) for Prisma schema pushes and migrations.
   - Also set `AUTH_SECRET` (generate via `npx auth secret`) and optionally `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.
3. Generate the Prisma Client, push the schema to Supabase, and seed sample local news & accounts:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### Seeded Demo Accounts (Password: `Newsroom123!`)
- **Admin**: `admin@civicchronicle.local`
- **Editors**: `maya@civicchronicle.local`, `marcus@civicchronicle.local`
- **Reader**: `reader@civicchronicle.local`
