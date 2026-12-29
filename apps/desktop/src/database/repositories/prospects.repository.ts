import type Database from "better-sqlite3";
import type { Prospect } from "../../models/index.js";

export class ProspectRepository {
  constructor(private readonly db: Database.Database) {}

  // --------------------------------------------------
  // CREATE
  // --------------------------------------------------

  create(prospect: Prospect): Prospect {
    const statement = this.db.prepare(`
      INSERT INTO prospects (
        id,
        nom,
        prenom,
        nomAgence,
        sexe,
        age,
        telephone,
        telephoneSecondaire,
        email,
        pays,
        region,
        ville,
        quartier,
        adresse,
        source,
        type,
        priorite,
        statut,
        besoin,
        nombreBiens,
        typesBiens,
        dernierContact,
        prochainContact,
        createdById,
        assignedToId,
        createdAt,
        updatedAt
      )
      VALUES (
        @id,
        @nom,
        @prenom,
        @nomAgence,
        @sexe,
        @age,
        @telephone,
        @telephoneSecondaire,
        @email,
        @pays,
        @region,
        @ville,
        @quartier,
        @adresse,
        @source,
        @type,
        @priorite,
        @statut,
        @besoin,
        @nombreBiens,
        @typesBiens,
        @dernierContact,
        @prochainContact,
        @createdById,
        @assignedToId,
        @createdAt,
        @updatedAt
      )
    `);

    statement.run({
      ...prospect,
      typesBiens: JSON.stringify(prospect.typesBiens),
    });

    return prospect;
  }

  // --------------------------------------------------
  // FIND BY ID
  // --------------------------------------------------

  findById(id: string): Prospect | null {
    const row = this.db
      .prepare(`
        SELECT *
        FROM prospects
        WHERE id = ?
      `)
      .get(id) as Record<string, unknown> | undefined;

    return row ? this.mapRow(row) : null;
  }

  // --------------------------------------------------
  // FIND ALL
  // --------------------------------------------------

  findAll(): Prospect[] {
    const rows = this.db
      .prepare(`
        SELECT *
        FROM prospects
        ORDER BY createdAt DESC
      `)
      .all() as Record<string, unknown>[];

    return rows.map((row) => this.mapRow(row));
  }

  // --------------------------------------------------
  // UPDATE
  // --------------------------------------------------

  update(prospect: Prospect): Prospect {
    const statement = this.db.prepare(`
      UPDATE prospects SET
        nom = @nom,
        prenom = @prenom,
        nomAgence = @nomAgence,
        sexe = @sexe,
        age = @age,
        telephone = @telephone,
        telephoneSecondaire = @telephoneSecondaire,
        email = @email,
        pays = @pays,
        region = @region,
        ville = @ville,
        quartier = @quartier,
        adresse = @adresse,
        source = @source,
        type = @type,
        priorite = @priorite,
        statut = @statut,
        besoin = @besoin,
        nombreBiens = @nombreBiens,
        typesBiens = @typesBiens,
        dernierContact = @dernierContact,
        prochainContact = @prochainContact,
        createdById = @createdById,
        assignedToId = @assignedToId,
        updatedAt = @updatedAt
      WHERE id = @id
    `);

    statement.run({
      ...prospect,
      typesBiens: JSON.stringify(prospect.typesBiens),
    });

    return prospect;
  }

  // --------------------------------------------------
  // DELETE
  // --------------------------------------------------

    delete(id: string): boolean {
        const run = this.db.transaction((prospectId: string): boolean => {
        this.db
            .prepare("DELETE FROM prospect_calls WHERE prospectId = ?")
            .run(prospectId);

        this.db
            .prepare("DELETE FROM prospect_activities WHERE prospectId = ?")
            .run(prospectId);

        return (
            this.db
            .prepare("DELETE FROM prospects WHERE id = ?")
            .run(prospectId).changes > 0
        );
        });

        return run(id);
  }

  // --------------------------------------------------
  // MAP DATABASE ROW
  // --------------------------------------------------

  private mapRow(row: Record<string, unknown>): Prospect {
    let typesBiens: Prospect["typesBiens"] = [];

    try {
      typesBiens = JSON.parse(
        String(row.typesBiens ?? "[]")
      ) as Prospect["typesBiens"];
    } catch {
      typesBiens = [];
    }

    return {
      ...(row as Omit<Prospect, "typesBiens">),
      typesBiens,
    } as Prospect;
  }
}