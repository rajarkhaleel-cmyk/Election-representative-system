# Elected Representative Transparency System

Public register of MNAs and MPAs: constituencies, development funds and projects, asset declarations, promise tracking, attendance and citizen feedback. DBMS course project (Bahria University Islamabad), ported from MySQL to PostgreSQL on Supabase with a Next.js portal.

Full documentation: [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)

## Quick start

1. Create a Supabase project. In **SQL Editor**, run `supabase/schema.sql`, then `supabase/seed.sql`.
2. `cp .env.example .env.local` and paste the project URL and anon key (Project Settings → API).
3. `npm install && npm run dev`, open http://localhost:3000, and press **Fill random citizen** to sign in.

## Deploy on Vercel

Import the repository, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables, deploy.

## Pages

| Route | What it does |
|---|---|
| `/login` | Demo sign-in with any 11-digit CNIC and a name; one-click random citizen |
| `/` | KPIs, MNA/MPA directory with assembly, province and party filters, funds by constituency, seats by party |
| `/representatives/[id]` | Full record: projects and audits, promises, assets, offices and hours, portfolios, business interests, bills |
| `/queries` | Query Explorer: run Q1–Q18, the 10 views, transaction T3 and the trigger checks live |
| `/feedback` | Citizen issues with office replies, and a form to report a new one |

All names, parties and figures in the sample data are fictional.
