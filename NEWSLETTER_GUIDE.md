# Newsletter Email System - Setup Guide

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

You'll need to create an unsubscribe page later at `/unsubscribe`
