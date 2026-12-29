import { getDatabase } from "../database.js";

export interface SessionToken {
  id: number;
  refreshToken: string;
  accessToken: string;
  createdAt: string;
  updatedAt: string;
}

export class SessionTokenRepository {

  /**
   * Récupérer la dernière session enregistrée.
   */
  getLastSession(): SessionToken | undefined {
    return getDatabase()
      .prepare(`
        SELECT *
        FROM sessionToken
        ORDER BY id DESC
        LIMIT 1
      `)
      .get() as SessionToken | undefined;
  }

  /**
   * Vider entièrement la table sessionToken.
   */
  clear(): void {
    getDatabase()
      .prepare("DELETE FROM sessionToken")
      .run();
  }

  /**
   * Ajouter une nouvelle session.
   */
  create(accessToken: string, refreshToken: string): number {
    const result = getDatabase()
      .prepare(`
        INSERT INTO sessionToken (accessToken, refreshToken)
        VALUES (?, ?)
      `)
      .run(accessToken, refreshToken);

    return Number(result.lastInsertRowid);
  }

  /**
   * Modifier uniquement l'accessToken.
   * On modifie celui de la dernière session.
   */
  updateAccessToken(accessToken: string): boolean {
    const result = getDatabase()
      .prepare(`
        UPDATE sessionToken
        SET accessToken = ?,
            updatedAt = CURRENT_TIMESTAMP
        WHERE id = (
          SELECT id
          FROM sessionToken
          ORDER BY id DESC
          LIMIT 1
        )
      `)
      .run(accessToken);

    return result.changes > 0;
  }

  /**
   * Modifier uniquement le refreshToken.
   * On modifie celui de la dernière session.
   */
  updateRefreshToken(refreshToken: string): boolean {
    const result = getDatabase()
      .prepare(`
        UPDATE sessionToken
        SET refreshToken = ?,
            updatedAt = CURRENT_TIMESTAMP
        WHERE id = (
          SELECT id
          FROM sessionToken
          ORDER BY id DESC
          LIMIT 1
        )
      `)
      .run(refreshToken);

    return result.changes > 0;
  }
}

export const sessionTokenRepository = new SessionTokenRepository();