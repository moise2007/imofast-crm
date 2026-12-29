CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,

    prospectId TEXT,
    planId TEXT,

    montant INTEGER NOT NULL DEFAULT 0,
    commission INTEGER NOT NULL DEFAULT 0,
    devise TEXT NOT NULL DEFAULT 'XAF',

    statut TEXT NOT NULL DEFAULT 'en_attente',
    dateTransaction TEXT NOT NULL,

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (montant >= 0),
    CHECK (commission >= 0),
    CHECK (statut IN ('en_attente', 'validee', 'annulee', 'echouee')),

    FOREIGN KEY (prospectId) REFERENCES prospects(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (planId) REFERENCES weekly_plans(id)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_transactions_plan_id
ON transactions(planId);

CREATE INDEX IF NOT EXISTS idx_transactions_prospect_id
ON transactions(prospectId);

CREATE INDEX IF NOT EXISTS idx_transactions_date
ON transactions(dateTransaction);