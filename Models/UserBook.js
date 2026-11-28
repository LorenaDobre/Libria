
// F9 - Modelul pentru gestionarea bibliotecii personale.

// Importam conexiunea la baza de date PostgreSQL.
const db = require('../config/database');

class UserBook {

    // Preluam toate cartile din biblioteca unui utilizator,
    // impreuna cu informatiile necesare pentru afisare.
    static async findByUserId(userId) {

        const rezultat = await db.query(
            `
            SELECT
                ub.book_id,
                ub.status,
                ub.created_at,
                ub.updated_at,
                b.title,
                b.author,
                b.pages,
                b.cover_url,
                b.is_active,
                r.rating

            FROM user_books ub

            INNER JOIN books b
                ON ub.book_id = b.id

            LEFT JOIN ratings r
                ON ub.user_id = r.user_id
                AND ub.book_id = r.book_id

            WHERE ub.user_id = $1

            ORDER BY ub.updated_at DESC, b.title ASC
            `,
            [userId]
        );

        // F10 - Fiecare carte include si evaluarea personala.
        // Daca nu exista o evaluare, rating va avea valoarea null.
        return rezultat.rows;
    }

    // Verificam daca o anumita carte se afla deja
    // in biblioteca utilizatorului autentificat.
    static async findByUserAndBook(userId, bookId) {

        const rezultat = await db.query(
            `
            SELECT
                book_id,
                status,
                created_at,
                updated_at

            FROM user_books

            WHERE user_id = $1
                AND book_id = $2
            `,
            [userId, bookId]
        );

        return rezultat.rows[0] || null;
    }

    // Adaugam o carte in biblioteca personala.
    // Daca aceasta exista deja, actualizam categoria.
    static async save(userId, bookId, status) {

        const rezultat = await db.query(
            `
            INSERT INTO user_books (
                user_id,
                book_id,
                status
            )

            SELECT $1, b.id, $3

            FROM books b

            WHERE b.id = $2
                AND b.is_active = TRUE

            ON CONFLICT (user_id, book_id)

            DO UPDATE SET
                status = EXCLUDED.status,
                updated_at = CURRENT_TIMESTAMP

            RETURNING
                book_id,
                status,
                created_at,
                updated_at
            `,
            [userId, bookId, status]
        );

        return rezultat.rows[0] || null;
    }

    // Eliminam o carte numai din biblioteca utilizatorului,
    // fara sa modificam catalogul general al aplicatiei.
    static async remove(userId, bookId) {

        const rezultat = await db.query(
            `
            DELETE FROM user_books

            WHERE user_id = $1
                AND book_id = $2
            `,
            [userId, bookId]
        );

        return rezultat.rowCount > 0;
    }
}

// Exportam modelul pentru utilizarea in serviciul backend.
module.exports = UserBook;
