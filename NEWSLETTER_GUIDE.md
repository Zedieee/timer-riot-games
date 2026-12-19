# Newsletter Email System - Setup Guide

## Subscriber privacy (F1-01)

The browser posts to `/api/newsletter/subscribe` and `/api/newsletter/unsubscribe`.
Both routes and the campaign reader use the server's [admin client](lib/supabase-admin.ts).
Keep its credentials on the server. The database contract for
`public.newsletter_subscribers` is as follows.

| Role | Access |
| --- | --- |
| `PUBLIC`, `anon`, `authenticated` | No direct table or column privileges |
| `service_role` | SELECT, INSERT and UPDATE for signup, reactivation, soft unsubscribe and campaigns |

RLS stays enabled with no client policies. Supabase's server role bypasses RLS
and still needs [table privileges](https://supabase.com/docs/guides/database/hardening-data-api).
The [versioned change](supabase/migrations/20261218092930_newsletter_subscriber_access.sql)
and [standalone SQL Editor setup](supabase-newsletter-setup.sql) have the same
statements. Use one installation path. Both preserve rows and remove the
legacy insert policy and either name of the unrestricted read policy.

Supabase recorded F1-01 as `20261218092930_newsletter_subscriber_access`.
The security advisor may flag RLS without policies. This is intentional for
this server-only table. Verify the grants below before changing any policy.

### Local verification

Run `npm run test -- tests/newsletter` with Node 22.14 or a compatible version.
The API tests intercept Supabase requests and mock Resend. To include the
database test, point `TEST_POSTGRES_BIN` to a local PostgreSQL installation.
For example, in PowerShell on Windows with PostgreSQL 17, run

```powershell
$env:TEST_POSTGRES_BIN = 'C:\Program Files\PostgreSQL\17\bin'
npm run test -- tests/newsletter
```

The test creates a temporary password-protected cluster on localhost, tests
fresh and legacy permissions with fictitious subscribers, checks that an
existing opt-out survives, then stops and removes the cluster. Without the
binary directory, Vitest skips the PostgreSQL test. The SQL fixtures in
`tests/newsletter` deliberately recreate insecure legacy grants and belong
only in that disposable cluster.

### Release checks and recovery

Production inspection and rollout each require explicit authorization.
Before applying the change, review the table owner, grants, inherited roles
and policies. Resolve any unexpected access paths separately. Check that
the server client uses the intended Supabase service role. After applying,
verify the following metadata without retrieving any subscriber data.

```sql
SELECT r.rolname, r.rolbypassrls, c.relrowsecurity,
       has_any_column_privilege(r.oid, c.oid, 'SELECT') AS can_read,
       has_any_column_privilege(r.oid, c.oid, 'INSERT') AS can_insert,
       has_any_column_privilege(r.oid, c.oid, 'UPDATE') AS can_update,
       has_table_privilege(r.oid, c.oid, 'DELETE,TRUNCATE') AS can_remove
FROM pg_roles r CROSS JOIN pg_class c
WHERE r.rolname IN ('anon', 'authenticated', 'service_role')
  AND c.oid = 'public.newsletter_subscribers'::regclass;

SELECT policyname, roles, cmd FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'newsletter_subscribers';
```

Expect RLS on for all three roles, only the service role able to bypass RLS
and read, insert or update, no delete or truncate access, and no policies.
If any statement fails before commit, roll back the transaction and resolve
the cause. If server access fails after commit, pause campaigns, check the
admin client and restore only the required service-role grants through an
approved corrective change. Keep RLS enabled and public access revoked.
Repeat the checks and verify signup and signed cancellation in isolation
before resuming campaigns.

## Environment Variables

Add these to your `.env.local`:

```bash
# Resend API Key (from resend.com dashboard)
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxx

# Secret key to protect the send endpoint (generate a random string)
NEWSLETTER_SECRET=your-secret-key-here-make-it-random
```

## How to Send Reminder Emails

### Option 1: Manual API Call (Testing)

Use this to test sending emails manually:

```bash
curl -X POST https://endofseasontracker.com/api/newsletter/send-reminder \
  -H "Content-Type: application/json" \
  -d '{
    "secret": "your-secret-key-here",
    "daysRemaining": 7
  }'
```

### Option 2: Vercel Cron Job (Automated)

Add this to your `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/newsletter/send-reminder",
      "schedule": "0 9 * * *"
    }
  ]
}
```

Then create a cron endpoint that calls send-reminder automatically.

### Option 3: GitHub Actions (Recommended)

Create `.github/workflows/send-reminder.yml`:

```yaml
name: Send Season Reminder

on:
  schedule:
    # Runs at 9 AM UTC when 30, 14, 7, 3, 1 days remain
    - cron: '0 9 9 12 *'  # December 9 (30 days)
    - cron: '0 9 25 12 *' # December 25 (14 days)
    - cron: '0 9 1 1 *'   # January 1 (7 days)
    - cron: '0 9 5 1 *'   # January 5 (3 days)
    - cron: '0 9 7 1 *'   # January 7 (1 day)
  workflow_dispatch:
    inputs:
      daysRemaining:
        description: 'Days remaining'
        required: true
        default: '7'

jobs:
  send-reminder:
    runs-on: ubuntu-latest
    steps:
      - name: Send reminder email
        run: |
          curl -X POST https://endofseasontracker.com/api/newsletter/send-reminder \
            -H "Content-Type: application/json" \
            -d "{\"secret\": \"${{ secrets.NEWSLETTER_SECRET }}\", \"daysRemaining\": ${{ github.event.inputs.daysRemaining || 7 }}}"
```

## Email Schedule Recommendation

Send reminders at these intervals:
- **30 days before** - First reminder
- **14 days before** - Second reminder
- **7 days before** - Week warning
- **3 days before** - Final push
- **1 day before** - Last chance

## Testing

1. First, test locally:
```bash
npm run dev
```

2. Subscribe with your own email

3. Send test email:
```bash
curl -X POST http://localhost:3000/api/newsletter/send-reminder \
  -H "Content-Type: application/json" \
  -d '{"secret": "your-secret", "daysRemaining": 7}'
```

4. Check your email!

## Monitoring

Check results in Resend Dashboard:
- https://resend.com/emails
- See delivery status, opens, clicks

## Unsubscribe

The [unsubscribe page](app/unsubscribe/page.tsx) asks for confirmation before
the [server route](app/api/newsletter/unsubscribe/route.ts) verifies the signed
link and records the opt-out in `unsubscribed_at`. Resend broadcasts use the
provider's unsubscribe link. Cross-provider reconciliation is tracked in F1-19.
## Synchronizing opt-outs (F1-19)

Register `contact.updated` and `contact.topics.updated` in Resend for the
authorized environment's `/api/newsletter/resend-webhook` route. Set
`RESEND_WEBHOOK_SECRET` there using that webhook's signing secret. The route
verifies the raw request and records global opt-outs or opt-outs for the
configured `RESEND_TOPIC_ID`. Older events cannot override a more recent
website signup. Provider opt-in events do not re-enable a local subscription.

Website cancellations persist in Supabase first. A provider failure returns
a retryable error and preserves the local opt-out. Before a campaign the
server checks the dedicated newsletter segment against current local
preferences, removes ineligible members and stops on unexpected provider
errors. Reconciliation never opts a contact in. A deliberate signup is the
only path that can re-enable website consent. Use a dedicated segment and
keep the same topic for signup, cancellation and broadcasts.

Run `npm run test -- tests/newsletter` against the fictitious provider
fixtures before enabling a webhook. No database migration is required.
