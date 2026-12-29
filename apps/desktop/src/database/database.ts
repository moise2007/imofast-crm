import Database from "better-sqlite3";
import { app } from "electron";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: Database.Database | null = null;

/**
 * Résout le dossier des migrations selon l'environnement.
 *
 * - En dev (non packagé) : remonte depuis dist/ vers src/database/migrations.
 * - En prod (packagé) : lit depuis process.resourcesPath, où
 *   electron-builder copie le dossier via extraResources.
 */
function getMigrationsDir(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "database", "migrations");
  }

  return path.resolve(__dirname, "../../src/database/migrations");
}

/**
 * Exécute les migrations non encore appliquées.
 *
 * Chaque fichier .sql est enregistré dans la table `migrations`
 * après exécution réussie. Au prochain démarrage, il est ignoré.
 */
function runMigrations(connection: Database.Database): void {
  const migrationsDir = getMigrationsDir();

  if (!fs.existsSync(migrationsDir)) {
    throw new Error(
      `Dossier des migrations introuvable : ${migrationsDir}\n` +
        `Vérifie que le dossier existe en source (dev) ou dans ` +
        `process.resourcesPath (prod).`
    );
  }

  // Table de tracking (créée hors migration pour être toujours là)
  connection.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      executedAt TEXT NOT NULL
    );
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  if (files.length === 0) {
    console.warn(`[DB] Aucun fichier .sql trouvé dans ${migrationsDir}`);
    return;
  }

  const isExecuted = connection.prepare(
    "SELECT 1 FROM migrations WHERE name = ?"
  );
  const recordMigration = connection.prepare(
    "INSERT INTO migrations (name, executedAt) VALUES (?, ?)"
  );

  let executedCount = 0;

  for (const file of files) {
    if (isExecuted.get(file)) {
      console.log(`[DB] ↷ ${file} (déjà exécutée)`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");

    const execute = connection.transaction(() => {
      connection.exec(sql);
      recordMigration.run(file, new Date().toISOString());
    });

    try {
      execute();
      executedCount++;
      console.log(`[DB] ✓ ${file}`);
    } catch (err) {
      console.error(`[DB] ✗ ${file}`, err);
      throw err;
    }
  }

  console.log(
    `[DB] Migrations : ${executedCount} exécutée(s), ${
      files.length - executedCount
    } déjà à jour`
  );
}

/**
 * Initialise la base de données SQLite (singleton).
 * À appeler une seule fois au démarrage du main process.
 */
export function initializeDatabase(): Database.Database {
  if (db) {
    return db;
  }

  const databaseDirectory = path.join(app.getPath("userData"), "database");
  fs.mkdirSync(databaseDirectory, { recursive: true });

  const databasePath = path.join(databaseDirectory, "imofast.db");
  console.log("Chemin de la base de données :", databasePath);

  const connection = new Database(databasePath);

  connection.pragma("journal_mode = WAL");
  connection.pragma("busy_timeout = 5000");

  db = connection;

  // FK désactivées pendant la création (ordre des fichiers non garanti).
  // Réactivées dans le finally, même en cas d'erreur.
  connection.pragma("foreign_keys = OFF");

  try {
    runMigrations(connection);
  } finally {
    connection.pragma("foreign_keys = ON");
  }

  return db;
}

/**
 * Retourne la connexion active. Lève une erreur si non initialisée.
 */
export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error(
      "La base de données n'est pas initialisée. " +
        "Appelle initializeDatabase() avant d'utiliser les repositories."
    );
  }

  return db;
}

/**
 * Ferme proprement la connexion (à appeler avant app.quit()).
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    console.log("Connexion à la base de données fermée.");
  }
}