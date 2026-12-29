
import { CreateUserInput, User } from "../../models/index.js";
import { getDatabase } from "../database.js";

export const userRepository = {
  save(input: CreateUserInput): User {
    // 1. Vérification des données reçues
    console.log("Données reçues dans userRepository.save :", input);

    if (!input) {
      throw new Error("Aucune donnée utilisateur reçue.");
    }

    if (
      typeof input.codeAccess !== "string" ||
      !/^\d{6}$/.test(input.codeAccess)
    ) {
      throw new Error(
        `Code d'accès invalide : ${String(input.codeAccess)}`
      );
    }

    // 2. Préparation de la base de données
    const db = getDatabase();

    // 3. Insertion
    const statement = db.prepare(`
      INSERT INTO users (
        name,
        email,
        codeAccess,
        idPublic,
        role,
        createdAt,
        updatedAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = statement.run(
      input.name,
      input.email,
      input.codeAccess,
      input.idPublic,
      input.role || "user",
      input.createdAt,
      input.updatedAt
    );

    // 4. Récupération de l'utilisateur créé
    const user = db.prepare(`
      SELECT *
      FROM users
      WHERE id = ?
    `).get(Number(result.lastInsertRowid)) as User | undefined;

    if (!user) {
      throw new Error(
        "L'utilisateur a été enregistré, mais sa récupération a échoué."
      );
    }

    return user;
  },

  updateApproval(idPublic: string, isApproved: boolean): User | undefined {
      const db = getDatabase();

      db.prepare(`
          UPDATE users
          SET isApproved = ?, updatedAt = ?
          WHERE idPublic = ?
      `).run(
          isApproved ? 1 : 0,
          new Date().toISOString(),
          idPublic
      );

      const user = db.prepare(`
          SELECT *
          FROM users
          WHERE idPublic = ?
          LIMIT 1
      `).get(idPublic) as User | undefined;

      if (!user) return undefined;

      return {
          ...user,
          isApproved: Boolean(user.isApproved)
      };
  },


  get(): User | undefined {
    return getDatabase()
      .prepare(`
        SELECT *
        FROM users
        ORDER BY id DESC
        LIMIT 1
      `)
      .get() as User | undefined;
  },

  delete(): boolean {
    const result = getDatabase()
      .prepare("DELETE FROM users")
      .run();

    return result.changes > 0;
  },
};
