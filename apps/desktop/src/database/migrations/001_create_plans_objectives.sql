CREATE TABLE IF NOT EXISTS plan_objectives (
    id TEXT PRIMARY KEY,

    planId TEXT NOT NULL,

    category TEXT NOT NULL,
    label TEXT NOT NULL,
    target INTEGER NOT NULL DEFAULT 0,
    current INTEGER NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'count',

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (target >= 0),
    CHECK (current >= 0),
    CHECK (unit IN ('count', 'amount')),

    CHECK (
        category IN (
            'transactions',
            'commissions',
            'prospections',
            'visites',
            'relances',
            'contrats'
        )
    ),

    FOREIGN KEY (planId) REFERENCES weekly_plans(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_plan_objectives_plan_id
ON plan_objectives(planId);

CREATE INDEX IF NOT EXISTS idx_plan_objectives_category
ON plan_objectives(category);

CREATE UNIQUE INDEX IF NOT EXISTS idx_plan_objectives_plan_category
ON plan_objectives(planId, category);