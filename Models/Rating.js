
// Importam conexiunea la baza de date PostgreSQL.
const db = require('../config/database');

// F10 - Modelul pentru gestionarea evaluarilor cartilor.
class Rating {

    // Obtinem evaluarea acordata unei carti de catre un utilizator.
    static async findByUserAndBook(userId, bookId) {

        const rezultat = await db.query(
            `
            SELECT
                book_id,
                rating,
                created_at,
                updated_at
            FROM ratings
            WHERE user_id = $1
                AND book_id = $2
            `,
            [userId, bookId]
        );

        // Returnam evaluarea existenta sau null.
        return rezultat.rows[0] || null;
    }

    // F10 - Salvam sau actualizam evaluarea unei carti.
    static async save(userId, bookId, rating) {

        const rezultat = await db.query(
            `
            WITH carte_citita AS (

                SELECT
                    ub.user_id,
                    ub.book_id

                FROM user_books ub

                INNER JOIN books b
                    ON ub.book_id = b.id

                WHERE ub.user_id = $1
                    AND ub.book_id = $2
                    AND ub.status = 'read'
                    AND b.is_active = TRUE

                FOR UPDATE OF ub
            )

            INSERT INTO ratings (
                user_id,
                book_id,
                rating
            )

            SELECT
                user_id,
                book_id,
                $3

            FROM carte_citita

            WHERE TRUE

            ON CONFLICT (user_id, book_id)

            DO UPDATE SET
                rating = EXCLUDED.rating,
                updated_at = CURRENT_TIMESTAMP

            RETURNING
                book_id,
                rating,
                created_at,
                updated_at
            `,
            [userId, bookId, rating]
        );

        // Returnam evaluarea salvata.
        // Daca volumul nu este marcat drept citit
        // sau nu este activ, returnam null.
        return rezultat.rows[0] || null;
    }
}

// Exportam modelul pentru utilizarea in serviciul de evaluare.
module.exports = Rating;
