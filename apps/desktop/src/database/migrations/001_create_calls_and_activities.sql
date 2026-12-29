-- =========================================================
-- MIGRATION 001 : APPELS ET ACTIVITÉS DES PROSPECTS
-- =========================================================

-- TABLE : APPELS
CREATE TABLE IF NOT EXISTS prospect_calls (
    id TEXT PRIMARY KEY,
    prospectId TEXT NOT NULL,
    userId TEXT,
    callDate TEXT NOT NULL,
    callTime TEXT NOT NULL,
    duration INTEGER NOT NULL DEFAULT 0,
    subject TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    result TEXT NOT NULL,
    statusAfterCall TEXT NOT NULL,
    importantNote TEXT,
    nextAction TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    FOREIGN KEY (prospectId)
        REFERENCES prospects(id)
        ON DELETE CASCADE,

    CHECK (duration >= 0),
    CHECK (result IN ('positif', 'neutre', 'negatif')),
    CHECK (statusAfterCall IN (
        'nouveau',
        'en_cours',
        'reticent',
        'conclu'
    ))
);

CREATE INDEX IF NOT EXISTS idx_calls_prospect
ON prospect_calls(prospectId);

CREATE INDEX IF NOT EXISTS idx_calls_date
ON prospect_calls(callDate);


-- TABLE : ACTIVITÉS
-- Nouvelle table distincte : ne jamais supprimer les activités historiques.
CREATE TABLE IF NOT EXISTS prospect_followups (
    id TEXT PRIMARY KEY,
    prospectId TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    activityDate TEXT NOT NULL,
    activityTime TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'telephone',
    location TEXT,
    objective TEXT,
    status TEXT NOT NULL DEFAULT 'planifie',
    createdById TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    FOREIGN KEY (prospectId)
        REFERENCES prospects(id)
        ON DELETE CASCADE,

    CHECK (type IN ('appel', 'rendez_vous')),
    CHECK (mode IN ('telephone', 'visio', 'presentiel')),
    CHECK (status IN (
        'planifie',
        'confirme',
        'realise',
        'annule'
    ))
);

CREATE INDEX IF NOT EXISTS idx_followups_prospect
ON prospect_followups(prospectId);

CREATE INDEX IF NOT EXISTS idx_followups_date
ON prospect_followups(activityDate);

CREATE INDEX IF NOT EXISTS idx_followups_status
ON prospect_followups(status);