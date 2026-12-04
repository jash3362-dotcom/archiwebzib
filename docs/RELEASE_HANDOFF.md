# ARCHIWEBZIB — Release handoff

## What this repository is
This is the branded React + TypeScript + Vite front-end prototype and an initial Supabase schema. It is suitable for developer handoff, local review, and a clearly labelled public demo. It is **not yet a production community platform**.

## Current functional boundary
- The UI renders sample opportunities and fictional sample profiles.
- Search, category filters, detail views, save/join/request/create interactions are local browser state only.
- No real account is created, no email is sent, no connection request is transmitted, and no data persists to a server.
- The Supabase client is an optional connection helper; the current UI is not wired to the database for live member workflows.
- The SQL migration is a starting schema, not a security-certified backend. It explicitly leaves several workflows to trusted server-side functions and needs a security review before use.

## Recommended release sequence

### Release A — public demo (safe first release)
1. Keep the preview notice visible and retain the fictional-data disclaimer.
2. Do not enable member registration, messaging, document upload, or public user-generated content.
3. Do not collect personal information in the demo.
4. Deploy the static frontend to a hosting provider over HTTPS.
5. Add a working contact address and an operator identity before publishing the site.
6. Publish a short demo disclaimer and a privacy notice explaining that the demo does not accept accounts or submissions.

### Release B — closed beta (only after backend work)
1. Configure a Supabase project and apply reviewed migrations to a non-production project first.
2. Implement Supabase Auth with email confirmation and account deletion.
3. Connect profile and opportunity forms to authenticated database operations.
4. Implement server-side validation, rate limiting, abuse controls, moderation queue, report/block flows and audit logging.
5. Test Row Level Security with at least two ordinary accounts and an administrator account.
6. Complete privacy notice, terms, community rules, retention/deletion process, grievance contact and incident response procedure.
7. Run dependency, application, access-control and backup-restore tests.
8. Invite a small group of testers; do not collect government identity documents in the first beta.

### Release C — public member launch
Proceed only after the closed beta passes security and operational checks, moderation coverage exists, and legal/privacy review is complete.

## Local development
Requirements: Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

The build output is `dist/`. Deploy that directory to a static host (for example, Vercel, Netlify, Cloudflare Pages, or a suitable web server). Set the build command to `npm run build` and output directory to `dist`.

## Supabase configuration
1. Create a Supabase project in your own account.
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` and the public/publishable anon key.
4. Never put the Supabase `service_role` key in any `VITE_` variable or browser code.
5. Review and test `supabase/migrations/0001_initial_schema.sql` before applying it.
6. Configure Auth redirect URLs for localhost and the final HTTPS domain.
7. Do not activate verification evidence uploads until reviewer roles, private storage access, deletion and retention are tested.

The frontend currently does not implement live Auth or data workflows. Adding environment variables alone will not make the prototype a live platform.

## Required owner-supplied items
- Final domain name and registrar account
- Hosting account and deployment authorisation
- Supabase project and keys
- Official support / grievance email
- Legal operator name and address for policy publication
- Final decisions on minimum age, countries served, data retention and verification policy

## Before you announce it
- [ ] Replace all fictional sample members/opportunities or label them clearly as illustrative
- [ ] Verify brand/domain/trademark clearance
- [ ] Add real contact and grievance details
- [ ] Check mobile, desktop, keyboard and screen-reader basics
- [ ] Confirm HTTPS and correct domain redirects
- [ ] Verify no secrets are committed
- [ ] Confirm privacy/terms/community documents match actual product behaviour
- [ ] Run production build and smoke tests in the deployment environment

## Do not claim
Do not describe this package as a fully operational social network, secure identity-verification service, production matching engine, or live messaging platform. Those capabilities are not implemented in this repository.
