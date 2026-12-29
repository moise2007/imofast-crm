CREATE TABLE IF NOT EXISTS prospects (
    id TEXT PRIMARY KEY,

    nom TEXT NOT NULL,
    prenom TEXT NOT NULL,
    nomAgence TEXT,

    sexe TEXT,
    age INTEGER,

    telephone TEXT NOT NULL,
    telephoneSecondaire TEXT,
    email TEXT,

    pays TEXT NOT NULL,
    region TEXT NOT NULL,
    ville TEXT NOT NULL,
    quartier TEXT,
    adresse TEXT,

    source TEXT NOT NULL,
    type TEXT NOT NULL,
    priorite TEXT NOT NULL DEFAULT 'medium',
    statut TEXT NOT NULL DEFAULT 'nouveau',

    besoin TEXT,

    nombreBiens INTEGER NOT NULL DEFAULT 0,
    typesBiens TEXT NOT NULL DEFAULT '[]',

    dernierContact TEXT,
    prochainContact TEXT,

    createdById TEXT,
    assignedToId TEXT,

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (age IS NULL OR (age >= 0 AND age <= 120)),
    CHECK (nombreBiens >= 0),

    CHECK (sexe IS NULL OR sexe IN ('male', 'female', 'other')),

    CHECK (source IN ('terrain', 'social_media', 'other')),

    CHECK (
        type IN (
            'individual',
            'agency',
            'landlord',
            'investor',
            'business',
            'other'
        )
    ),

    CHECK (priorite IN ('low', 'medium', 'high', 'urgent')),

    CHECK (
        statut IN (
            'nouveau',
            'en_cours',
            'reticent',
            'conclu'
        )
    )
);

CREATE INDEX IF NOT EXISTS idx_prospects_telephone
ON prospects(telephone);

CREATE INDEX IF NOT EXISTS idx_prospects_statut
ON prospects(statut);

CREATE INDEX IF NOT EXISTS idx_prospects_type
ON prospects(type);

CREATE INDEX IF NOT EXISTS idx_prospects_priorite
ON prospects(priorite);

CREATE INDEX IF NOT EXISTS idx_prospects_source
ON prospects(source);

CREATE INDEX IF NOT EXISTS idx_prospects_created_at
ON prospects(createdAt);

CREATE INDEX IF NOT EXISTS idx_prospects_assigned_to
ON prospects(assignedToId);

CREATE INDEX IF NOT EXISTS idx_prospects_location
ON prospects(pays, region, ville);