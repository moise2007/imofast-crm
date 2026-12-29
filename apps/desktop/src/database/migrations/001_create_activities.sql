CREATE TABLE IF NOT EXISTS prospect_activities (
    id TEXT PRIMARY KEY,

    prospectId TEXT,
    planId TEXT,

    type TEXT NOT NULL,
    contenu TEXT,

    dateActivite TEXT NOT NULL,
    statut TEXT NOT NULL DEFAULT 'planifiee',

    createdById TEXT,

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (type IN ('appel', 'visite', 'relance', 'email', 'reunion', 'autre')),
    CHECK (statut IN ('planifiee', 'terminee', 'annulee')),

    FOREIGN KEY (prospectId) REFERENCES prospects(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (planId) REFERENCES weekly_plans(id)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_prospect_activities_plan_id
ON prospect_activities(planId);

CREATE INDEX IF NOT EXISTS idx_prospect_activities_prospect_id
ON prospect_activities(prospectId);

CREATE INDEX IF NOT EXISTS idx_prospect_activities_date
ON prospect_activities(dateActivite);

CREATE INDEX IF NOT EXISTS idx_prospect_activities_type
ON prospect_activities(type);