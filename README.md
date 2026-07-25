# WEBGENZ ANTRIAN - Queue Management SaaS

Built By Gen Z, For Everyone.

## Tech Stack
- **Framework:** Next.js 16 (App Router)
- **Styling:** Tailwind CSS + shadcn/ui + lucide-react
- **Database & Auth:** Supabase (Postgres + Auth + RLS)
- **Charts:** Recharts
- **QR:** qrcode.react
- **CSV:** Papaparse

## Setup

1. Clone repo
2. Copy `.env.example` to `.env.local` and fill Supabase credentials
3. Run SQL migrations in Supabase SQL Editor
4. `npm install`
5. `npm run dev`

## Features
- Multi-tenant queue management
- Role-based access (Super Admin / Admin Outlet)
- Real-time queue updates (Supabase Realtime)
- QR Code for each outlet
- TV Display mode
- Reports & CSV export
- Text-to-Speech on queue call

## Routes
- `/` - Landing page
- `/login` - Auth
- `/dashboard` - Admin dashboard
- `/queue/take/[slug]` - Take queue number (public)
- `/queue/status/[slug]` - Check queue status (public)
- `/queue/display/[slug]` - TV Display (public)
