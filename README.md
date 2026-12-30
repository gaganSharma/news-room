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

## Local Setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `AUTH_SECRET` (optionally add `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` for Google sign-in):
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL (e.g., via Docker):
   ```bash
   docker compose up -d
   ```
3. Push the Prisma schema and seed sample local news & accounts:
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
