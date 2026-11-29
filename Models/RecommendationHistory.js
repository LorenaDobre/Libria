
// Importam conexiunea la baza de date PostgreSQL.
const db = require('../config/database');

// F12 - Modelul pentru gestionarea istoricului recomandarilor.
class RecommendationHistory {

    // F12 - Salvam un set nou de recomandari.
    static async create(userId, criterii, recomandari) {

        // Obtinem o conexiune dedicata pentru tranzactie.
        const client = await db.connect();

        try {

            // Incepem tranzactia.
            await client.query('BEGIN');

            // Salvam informatiile generale despre setul de recomandari.
            const rezultat = await client.query(
                `
                INSERT INTO recommendation_history (
                    user_id,
                    criteria
                )

                VALUES ($1, $2::jsonb)

                RETURNING
                    id,
                    generated_at
                `,
                [
                    userId,
                    JSON.stringify(criterii)
                ]
            );

            // Preluam identificatorul setului nou creat.
            const istoric = rezultat.rows[0];

            // Salvam fiecare carte recomandata,
            // respectand ordinea initiala a clasamentului.
            for (let i = 0; i < recomandari.length; i++) {

                const carte = recomandari[i];

                await client.query(
                    `
                    INSERT INTO recommendation_history_books (
                        history_id,
                        rank_position,
                        book_id,
                        title,
                        author,
                        score
                    )

                    VALUES ($1, $2, $3, $4, $5, $6)
                    `,
                    [
                        istoric.id,
                        i + 1,
                        carte.id,
                        carte.title,
                        carte.author,
                        carte.score
                    ]
                );
            }

            // Confirmam tranzactia numai daca toate datele
            // au fost salvate cu succes.
            await client.query('COMMIT');

            // Returnam informatiile despre setul salvat.
            return istoric;

        } catch (eroare) {

            // Anulam toate modificarile daca apare o eroare.
            await client.query('ROLLBACK');

            throw eroare;

        } finally {

            // Eliberam conexiunea utilizata pentru tranzactie.
            client.release();
        }
    }

    // F12 - Obtinem istoricul recomandarilor unui utilizator.
    static async findByUserId(userId) {

        const rezultat = await db.query(
            `
            SELECT
                rh.id,
                rh.generated_at,
                rh.criteria,

                (
                    SELECT COUNT(*)::integer

                    FROM recommendation_history_books rhb

                    WHERE rhb.history_id = rh.id

                ) AS book_count

            FROM recommendation_history rh

            WHERE rh.user_id = $1

            ORDER BY
                rh.generated_at DESC,
                rh.id DESC
            `,
            [userId]
        );

        // Returnam toate seturile de recomandari ale contului,
        // de la cel mai recent la cel mai vechi.
        return rezultat.rows;
    }

    // F12 - Obtinem detaliile unui set anterior de recomandari.
    static async findByIdAndUserId(historyId, userId) {

        const rezultat = await db.query(
            `
            SELECT
                rh.id,
                rh.generated_at,
                rh.criteria,

                COALESCE(

                    (
                        SELECT json_agg(

                            json_build_object(
                                'book_id', rhb.book_id,
                                'rank_position', rhb.rank_position,
                                'title', rhb.title,
                                'author', rhb.author,
                                'score', rhb.score,
                                'is_active', COALESCE(b.is_active, FALSE)
                            )

                            ORDER BY rhb.rank_position ASC
                        )

                        FROM recommendation_history_books rhb

                        LEFT JOIN books b
                            ON rhb.book_id = b.id

                        WHERE rhb.history_id = rh.id
                    ),

                    '[]'::json

                ) AS books

            FROM recommendation_history rh

            WHERE rh.id = $1
                AND rh.user_id = $2
            `,
            [
                historyId,
                userId
            ]
        );

        // Returnam setul de recomandari numai daca
        // acesta apartine utilizatorului autentificat.
        // Daca nu exista sau apartine altui cont,
        // returnam null.
        return rezultat.rows[0] || null;
    }
}

// Exportam modelul pentru utilizarea in serviciul de istoric.
module.exports = RecommendationHistory;
