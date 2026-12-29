import type Database from "better-sqlite3";
import type {
  ActivityStatus,
  ProspectActivity,
} from "../../models/index.js";

export class ActivityProspectsRepository {
  constructor(private readonly db: Database.Database) {}

  create(activity: ProspectActivity): ProspectActivity {
    this.db
      .prepare(`
        INSERT INTO prospect_activities (
          id, prospectId,
          type, title,
          date, time,
          mode, location, objective,
          status,
          createdById, createdAt, updatedAt
        )
        VALUES (
          @id, @prospectId,
          @type, @title,
          @date, @time,
          @mode, @location, @objective,
          @status,
          @createdById, @createdAt, @updatedAt
        )
      `)
      .run(activity);

    return activity;
  }

  findById(id: string): ProspectActivity | null {
    const row = this.db
      .prepare("SELECT * FROM prospect_activities WHERE id = ?")
      .get(id) as ProspectActivity | undefined;

    return row ?? null;
  }

  findByProspectId(prospectId: string): ProspectActivity[] {
    return this.db
      .prepare(`
        SELECT *
        FROM prospect_activities
        WHERE prospectId = ?
        ORDER BY date ASC, time ASC
      `)
      .all(prospectId) as ProspectActivity[];
  }

  /** Date de la prochaine activité encore à venir (ou null). */
  findNextDate(prospectId: string, today: string): string | null {
    const row = this.db
      .prepare(`
        SELECT MIN(date) AS nextDate
        FROM prospect_activities
        WHERE prospectId = ?
          AND status IN ('planifie', 'confirme')
          AND date >= ?
      `)
      .get(prospectId, today) as { nextDate: string | null } | undefined;

    return row?.nextDate ?? null;
  }

  updateStatus(
    id: string,
    status: ActivityStatus,
    updatedAt: string
  ): boolean {
    return (
      this.db
        .prepare(
          "UPDATE prospect_activities SET status = ?, updatedAt = ? WHERE id = ?"
        )
        .run(status, updatedAt, id).changes > 0
    );
  }

  delete(id: string): boolean {
    return (
      this.db.prepare("DELETE FROM prospect_activities WHERE id = ?").run(id)
        .changes > 0
    );
  }
}