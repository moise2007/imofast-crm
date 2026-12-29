import type Database from "better-sqlite3";
import type {
  ProspectCall,
} from "../../models/index.js";

export class CallRepository {
  constructor(private readonly db: Database.Database) {}

  create(call: ProspectCall): ProspectCall {
    this.db
      .prepare(`
        INSERT INTO prospect_calls (
          id, prospectId, userId,
          date, time, duration,
          subject, summary,
          result, statusAfterCall,
          importantNote, nextAction,
          createdAt, updatedAt
        )
        VALUES (
          @id, @prospectId, @userId,
          @date, @time, @duration,
          @subject, @summary,
          @result, @statusAfterCall,
          @importantNote, @nextAction,
          @createdAt, @updatedAt
        )
      `)
      .run(call);

    return call;
  }

  findById(id: string): ProspectCall | null {
    const row = this.db
      .prepare("SELECT * FROM prospect_calls WHERE id = ?")
      .get(id) as ProspectCall | undefined;

    return row ?? null;
  }

  findByProspectId(prospectId: string): ProspectCall[] {
    return this.db
      .prepare(`
        SELECT *
        FROM prospect_calls
        WHERE prospectId = ?
        ORDER BY date DESC, time DESC, createdAt DESC
      `)
      .all(prospectId) as ProspectCall[];
  }

  delete(id: string): boolean {
    return (
      this.db.prepare("DELETE FROM prospect_calls WHERE id = ?").run(id)
        .changes > 0
    );
  }
}