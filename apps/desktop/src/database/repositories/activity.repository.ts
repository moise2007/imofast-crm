import { getDatabase } from "../database.js";


export const activityRepository = {

    // Enregistrer ou actualiser la dernière activité
    updateLastActivity(idPublic: string) {
        const db = getDatabase();

        const lastActivity = new Date().toISOString();

        db.prepare(`
            INSERT INTO activites (idPublic, lastActivity)
            VALUES (?, ?)
            ON CONFLICT(idPublic)
            DO UPDATE SET lastActivity = excluded.lastActivity
        `).run(idPublic, lastActivity);

        return this.getLastActivity(idPublic);
    },

    // Récupérer la dernière activité
    getLastActivity(idPublic: string) {
        const db = getDatabase();

        return db.prepare(`
            SELECT idPublic, lastActivity
            FROM activites
            WHERE idPublic = ?
        `).get(idPublic);
    },

    // Supprimer l'activité d'un utilisateur
    deleteActivity(idPublic: string) {
        const db = getDatabase();

        return db.prepare(`
            DELETE FROM activites
            WHERE idPublic = ?
        `).run(idPublic);
    },


    deleteAll() {
        const db = getDatabase();

        return db.prepare(`
            DELETE FROM activites
        `).run();
    },

};