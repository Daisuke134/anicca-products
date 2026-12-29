-- 2026-12-29: STUDIO CHERIE photo try-on spending ledger.
--
-- Durable, shared across relay restarts/instances. One row per JST day keeps
-- the global hard cap (default 100 generations = $7.50/day); a second counter
-- keeps the per-device free quota (default 3/day). Reservations are written
-- before the provider call; only explicit non-billable failures are released.

CREATE TABLE IF NOT EXISTS tryon_daily_counters (
  jst_day date PRIMARY KEY,
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0)
);

CREATE TABLE IF NOT EXISTS tryon_device_daily_counters (
  jst_day date NOT NULL,
  device_id text NOT NULL,
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0),
  PRIMARY KEY (jst_day, device_id)
);

CREATE TABLE IF NOT EXISTS tryon_daily_reservations (
  id uuid PRIMARY KEY,
  jst_day date NOT NULL,
  device_id text NOT NULL,
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'succeeded', 'released')),
  created_at timestamptz NOT NULL DEFAULT now(),
  succeeded_at timestamptz,
  released_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_tryon_daily_reservations_day_status
  ON tryon_daily_reservations (jst_day, status);
