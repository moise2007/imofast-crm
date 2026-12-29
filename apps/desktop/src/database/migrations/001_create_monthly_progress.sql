CREATE TABLE IF NOT EXISTS monthly_progress (
    id TEXT PRIMARY KEY,

    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    monthLabel TEXT NOT NULL,

    completionRate INTEGER NOT NULL DEFAULT 0,

    plannedWeeks INTEGER NOT NULL DEFAULT 0,
    totalWeeks INTEGER NOT NULL DEFAULT 4,

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (month >= 1 AND month <= 12),
    CHECK (completionRate >= 0 AND completionRate <= 100),
    CHECK (plannedWeeks >= 0),
    CHECK (totalWeeks > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_monthly_progress_year_month
ON monthly_progress(year, month);

CREATE INDEX IF NOT EXISTS idx_monthly_progress_year
ON monthly_progress(year);