CREATE TABLE IF NOT EXISTS weekly_plans (
    id TEXT PRIMARY KEY,

    weekOffset INTEGER NOT NULL UNIQUE,
    startDate TEXT NOT NULL,
    endDate TEXT NOT NULL,

    isLocked INTEGER NOT NULL DEFAULT 0,

    createdById TEXT,
    assignedToId TEXT,

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (weekOffset >= 0),
    CHECK (isLocked IN (0, 1)),
    CHECK (startDate < endDate)
);

CREATE INDEX IF NOT EXISTS idx_weekly_plans_week_offset
ON weekly_plans(weekOffset);

CREATE INDEX IF NOT EXISTS idx_weekly_plans_start_date
ON weekly_plans(startDate);

CREATE INDEX IF NOT EXISTS idx_weekly_plans_locked
ON weekly_plans(isLocked);