
// F8/F13 - Modelul pentru preferintele personale ale cititorilor.

// Importam conexiunea la baza de date.
const db = require('../config/database');

class UserPreference {

    // F8 - Preluam preferintele salvate pentru un utilizator.
    static async findByUserId(userId) {

        const rezultat = await db.query(`
            SELECT
                up.book_length AS "bookLength",
                up.mood,
                up.pace,
                up.priority,

                COALESCE(
                    (
                        SELECT json_agg(genre_id ORDER BY genre_id)
                        FROM user_preference_genres
                        WHERE user_id = up.user_id
                    ),
                    '[]'::json
                ) AS genres,

                COALESCE(
                    (
                        SELECT json_agg(theme_id ORDER BY theme_id)
                        FROM user_preference_themes
                        WHERE user_id = up.user_id
                    ),
                    '[]'::json
                ) AS themes

            FROM user_preferences up
            WHERE up.user_id = $1
        `, [userId]);

        return rezultat.rows[0] || null;
    }

    // F8 - Salvam pentru prima data preferintele cititorului.
    static async create(userId, preferinte) {

        // Obtinem o conexiune dedicata pentru tranzactie.
        const client = await db.connect();

        try {

            // Incepem tranzactia.
            await client.query('BEGIN');

            // Salvam preferintele generale.
            const rezultat = await client.query(`
                INSERT INTO user_preferences (
                    user_id,
                    book_length,
                    mood,
                    pace,
                    priority
                )
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (user_id) DO NOTHING
                RETURNING user_id
            `, [
                userId,
                preferinte.bookLength,
                preferinte.mood,
                preferinte.pace,
                preferinte.priority
            ]);

            // F8 - Nu suprascriem preferintele deja salvate.
            // Pentru actualizare utilizam metoda update din F13.
            if (rezultat.rowCount === 0) {

                await client.query('ROLLBACK');

                return false;
            }

            // Salvam genurile literare preferate.
            for (const genreId of preferinte.genres) {

                await client.query(`
                    INSERT INTO user_preference_genres (
                        user_id,
                        genre_id
                    )
                    VALUES ($1, $2)
                `, [userId, genreId]);
            }

            // Salvam temele de interes.
            for (const themeId of preferinte.themes) {

                await client.query(`
                    INSERT INTO user_preference_themes (
                        user_id,
                        theme_id
                    )
                    VALUES ($1, $2)
                `, [userId, themeId]);
            }

            // Confirmam salvarea tuturor preferintelor.
            await client.query('COMMIT');

            return true;

        } catch (eroare) {

            // Anulam toate modificarile daca apare o eroare.
            await client.query('ROLLBACK');

            throw eroare;

        } finally {

            // Eliberam conexiunea utilizata.
            client.release();
        }
    }


    // F13 - Actualizam preferintele existente ale cititorului.
    static async update(userId, preferinte) {

        // Obtinem o conexiune dedicata pentru tranzactie.
        const client = await db.connect();

        try {

            // Incepem tranzactia de actualizare.
            await client.query('BEGIN');

            // Actualizam preferintele generale si data modificarii.
            // Data salvarii initiale ramane neschimbata.
            const rezultat = await client.query(`
                UPDATE user_preferences
                SET
                    book_length = $2,
                    mood = $3,
                    pace = $4,
                    priority = $5,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = $1
                RETURNING user_id
            `, [
                userId,
                preferinte.bookLength,
                preferinte.mood,
                preferinte.pace,
                preferinte.priority
            ]);

            // F13 se aplica numai utilizatorilor care au
            // deja preferinte salvate prin F8.
            if (rezultat.rowCount === 0) {

                await client.query('ROLLBACK');

                return false;
            }

            // Eliminam asocierile cu genurile selectate anterior.
            await client.query(`
                DELETE FROM user_preference_genres
                WHERE user_id = $1
            `, [userId]);

            // Salvam noua selectie de genuri literare.
            for (const genreId of preferinte.genres) {

                await client.query(`
                    INSERT INTO user_preference_genres (
                        user_id,
                        genre_id
                    )
                    VALUES ($1, $2)
                `, [userId, genreId]);
            }

            // Eliminam asocierile cu temele selectate anterior.
            await client.query(`
                DELETE FROM user_preference_themes
                WHERE user_id = $1
            `, [userId]);

            // Salvam noua selectie de teme de interes.
            for (const themeId of preferinte.themes) {

                await client.query(`
                    INSERT INTO user_preference_themes (
                        user_id,
                        theme_id
                    )
                    VALUES ($1, $2)
                `, [userId, themeId]);
            }

            // Confirmam toate modificarile.
            await client.query('COMMIT');

            return true;

        } catch (eroare) {

            // Daca apare o eroare, revenim la preferintele
            // existente inaintea inceperii tranzactiei.
            await client.query('ROLLBACK');

            throw eroare;

        } finally {

            // Eliberam conexiunea utilizata.
            client.release();
        }
    }
}

// Exportam modelul pentru serviciile F8 si F13.
module.exports = UserPreference;
