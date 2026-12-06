---
name: session-lifecycle-reliability
description: "Use when diagnosing or changing session attendance, duration, termination, or refund classification in the Waeyuk platform (LiveKit webhooks, SessionLifecycleService, RealTimeSessionEngine). Covers UTC timestamp invariants, evidence-based duration fallback, webhook idempotency, and safe production rollout."
license: MIT
metadata:
  author: Waeyuk Engineering
---

# Session Lifecycle Reliability

Server-authoritative truth for "did this session happen, and for how long?".
One wrong timestamp or one fabricated duration creates real money movement
(refunds, payouts), so every rule below is a money rule.

## Non-negotiable invariants

1. **All session time columns are UTC.** `scheduled_at`, `client_joined_at`,
   `specialist_joined_at`, `first_joined_at`, `ended_at` are naive UTC
   `DATETIME`. `NOW()` is *not* UTC on this host (MySQL `time_zone = SYSTEM`,
   +02:00), so writing `NOW()` into them creates an unrecoverable 2h skew.
   Use `UTC_TIMESTAMP()` in SQL and `gmdate('Y-m-d H:i:s')` in PHP — never
   `date()` (php-fpm runs `Africa/Cairo`, CLI runs UTC: two different bugs).
2. **`ended_at` is the only trusted end of a session.** A cron that runs after
   the window closed must never use `time()` as the end: that inflates the
   duration and can flip an interrupted call into `completed`.
3. **`actual_duration` is an observed fact, not a guess.** Only write it when
   derived from evidence (recorded egress, or join timestamps + a trusted
   `ended_at`). Never fall back to `duration_minutes`; that fabricates a
   completed session and silently removes refund eligibility.
4. **Attendance is proven by join timestamps, not by booking status.** Both
   sides joined = the session happened. `noshow`/`missed`/`expired` are for
   genuine absence only.
5. **Every terminal transition is a compare-and-set** (`WHERE id = ? AND
   status = ?`) plus exactly one idempotent audit event.
6. **Webhooks must be idempotent and must not throw into the provider.**
   LiveKit re-delivers events; guard writes with `... IS NULL` and use a
   unique idempotency key per logical event.

## Duration fallback (when `actual_duration` is 0/NULL)

The only acceptable derivation:

```
start = max(utc(client_joined_at), utc(specialist_joined_at))   # both present
end   = ended_at            # cron path: require it; never substitute now()
end   = now                 # live teardown path: the room just finished
duration_minutes = (end - start) / 60
```

Skew repair: a join timestamp that lands **after** `ended_at` is impossible in
UTC, which proves the writer used the local clock. Subtract the database's
UTC offset (`TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW())`) once; if it is
still after the end, clamp to the end. Never shift a timestamp that is already
before the end — a genuinely late joiner must keep their late timestamp.

Clamp the result to `3 × scheduled_minutes` to contain corrupt data, and treat
`start >= end` as "unmeasured" rather than as zero.

Classification then follows the existing policy: `>= 70%` → `completed`,
`< 70%` → `interrupted` (refund policy keys off the derived percentage).

## Diagnosis checklist (read-only first)

```sql
-- 1. Mixed-clock joins: a join after ended_at is proof of a local-time write
SELECT id, scheduled_at, duration_minutes, client_joined_at,
       specialist_joined_at, ended_at, actual_duration, status, ended_reason
FROM sessions
WHERE client_joined_at IS NOT NULL AND specialist_joined_at IS NOT NULL
ORDER BY id DESC LIMIT 40;

-- 2. Sessions stuck non-terminal past their window
SELECT id, status, scheduled_at FROM sessions
WHERE status IN ('pending','confirmed','active','calling')
  AND scheduled_at < UTC_TIMESTAMP() - INTERVAL 3 HOUR;

-- 3. Audit trail for one session
SELECT event_type, from_state, to_state, source, created_at, detail
FROM session_events WHERE session_id = ? ORDER BY id;
```

`session_recordings.duration_sec` is independent evidence; if it contradicts a
derived duration, trust the recording for "how long media existed" and the
joins for "how long both parties were present".

## Safe change protocol

1. Back up every file you touch (`file.php.orig-YYYYMMDD-HHMMSS`) outside the
   webroot, plus a DB dump of the affected tables.
2. Write the change behind the existing service boundary; do not add inline
   SQL to controllers or webhooks beyond the minimal column fix.
3. Run the disposable-MySQL suites before deploying:
   `tests/SessionLifecycleEnforcementTest.php` and
   `tests/SessionFailureScenarioTest.php` with
   `APPROVED_DISPOSABLE_DB=true` against a throwaway database.
4. Run `php -l` on every touched file.
5. Deploy, then run the lifecycle runner **dry** (`bin/session_lifecycle.php`)
   and confirm the overdue set is exactly what you expect.
6. Historical rows are **not** reclassified automatically. Present the list and
   the derived numbers to the owner; only the owner may approve a backfill.
7. Delete any test account / disposable database created during the work.

## Known traps in this codebase

- `sessions` has **no** `started_at` column. Code that reads it silently gets
  `null` and falls back to nonsense durations.
- `app/Api/livekit_webhook.php` historically wrote joins with `NOW()` while
  `RealTimeSessionEngine::handleParticipantJoined()` writes `UTC_TIMESTAMP()`.
- The lifecycle runner only sees non-terminal rows; a row with `ended_at` set
  but `status='active'` is normal and must be classified from `ended_at`.
- `SessionLifecycleService::terminate()` used to leave `actual_duration`
  untouched, so every cron-terminated session reported 0 minutes forever.
