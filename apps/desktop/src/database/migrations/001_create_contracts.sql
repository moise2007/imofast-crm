CREATE TABLE IF NOT EXISTS contracts (
    id TEXT PRIMARY KEY,

    prospectId TEXT NOT NULL,
    transactionId TEXT,

    reference TEXT NOT NULL,
    montant INTEGER NOT NULL DEFAULT 0,
    devise TEXT NOT NULL DEFAULT 'XAF',

    dateSignature TEXT,
    statut TEXT NOT NULL DEFAULT 'brouillon',

    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,

    CHECK (montant >= 0),
    CHECK (statut IN ('brouillon', 'signe', 'actif', 'resilie', 'termine')),

    FOREIGN KEY (prospectId) REFERENCES prospects(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (transactionId) REFERENCES transactions(id)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_contracts_reference
ON contracts(reference);

CREATE INDEX IF NOT EXISTS idx_contracts_prospect_id
ON contracts(prospectId);