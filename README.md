# Lead Reliance PPL Client Portal

Multi-tenant pay-per-lead portal for Lead Reliance LLC. Solar installer clients review only their own leads. Lead Reliance admins manage companies, inbound webhooks, and daily Meta ad quality.

This preview runs on sample data.

## Sample logins

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@leadreliance.demo | AdminDemo123! |
| SunPeak Solar | ops@sunpeaksolar.demo | ClientDemo123! |
| BrightHarbor Energy | leads@brightharbor.demo | HarborDemo123! |

The login page also has one-click demo buttons.

## Local run

```bash
npm install
env -u DATABASE_URL npm run dev
```

Local development uses PGlite in `.pglite/`. Published hosting uses Postgres via `DATABASE_URL`.

## Lead review

Clients mark each lead Qualified or Not qualified with multiple-choice answers from the homeowner form: owns home, monthly bill range, roof sun, credit range, and existing solar. Qualified leads also get fit answers such as Homeowner and Monthly bill qualifies. Not qualified leads can take more than one reason, including Not the homeowner and Low energy bill.

## Inbound webhook

`POST /api/webhooks/leads/:clientSlug`

Authenticate with `X-Webhook-Secret` or `Authorization: Bearer <secret>`. The secret can be the client webhook secret or the global admin secret.

## Daily summary API

`GET /api/admin/daily-summary?date=YYYY-MM-DD&clientId=<optional>`

Authenticate with an admin session cookie or `Authorization: Bearer <global admin secret>`.
