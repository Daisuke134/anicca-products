# Anicca iOS API Server

Backend API server for Anicca iOS app, deployed on Railway.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` file:
   ```
   DATABASE_URL=postgresql://...
   OPENAI_API_KEY=...
   MEM0_API_KEY=...
   REVENUECAT_REST_API_KEY=...
   ```

3. Run locally:
   ```bash
   npm run dev:railway
   ```

## Deployment (Railway)

Railway auto-deploys from the `dev` branch.

### Prisma Migration (Important!)

For **existing databases**, run the following command before first deploy:

```bash
npx prisma migrate resolve --applied 0_init
```

This marks the baseline migration as already applied (since tables already exist).

For **new databases**, migrations run automatically via `prisma migrate deploy`.

## API Endpoints

### Apple sign-in (`POST /api/auth/apple`)

On sign-in or refresh-token storage failure, log only the operation and a fixed error category. Never log exception details, SQL, or account identifiers. Keep the existing HTTP 500 responses (`internal_error` and `failed_to_issue_token`, respectively).

### Mobile API (`/api/mobile/`)
- `/profile` - User profile CRUD
- `/entitlement` - Subscription status
- `/account` - Account management (deletion)
- `/nudge` - Nudge generation and feedback

### Admin API (`/api/admin/`)
- `/tiktok` - TikTok post management
- `/hook-candidates` - Hook candidate CRUD
- `/trigger-nudges` - Manual cron trigger

## Deprecated Endpoints (v1.6.0)

The following endpoints return `410 Gone`:
- `/api/mobile/behavior`
- `/api/mobile/feeling`
- `/api/mobile/daily_metrics`
- `/api/mobile/sensors`
- `/api/mobile/user-type`
- `/api/mobile/realtime`

These were removed as they were not called by the iOS app.
## APNs 通信の終了条件

送信ごとの HTTP/2 接続は最大10秒で破棄する。2xx が届いた後の切断は受理、拒否理由は本文完了時のみ採用する。応答が分からない場合は `APNS_ACCEPTANCE_UNKNOWN` とし、送信ジョブは本人・枠の予約を保持し、端末を無効にせず、同じ通知を再送しない。表示や本人の操作は受理から推定しない。
