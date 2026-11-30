
// Importam conexiunea la baza de date PostgreSQL.
const db = require('../config/database');

// F14 - Interogarea comuna pentru administrarea catalogului.
// Preluam inclusiv cartile inactive si ID-urile genurilor si temelor.
const SELECT_ADMIN = `
    SELECT
        b.id,
        b.title,
        b.author,
        b.description,
        b.publication_year,
        b.pages,
        b.cover_url,
        b.isbn13,
        b.is_active,
        b.created_at,
        b.updated_at,

        COALESCE((
            SELECT STRING_AGG(g.name, ', ' ORDER BY g.name)
            FROM book_genres bg
            JOIN genres g ON g.id = bg.genre_id
            WHERE bg.book_id = b.id
        ), 'Nespecificat') AS genres,

        COALESCE((
            SELECT STRING_AGG(t.name, ', ' ORDER BY t.name)
            FROM book_themes bt
            JOIN themes t ON t.id = bt.theme_id
            WHERE bt.book_id = b.id
        ), 'Nespecificat') AS themes,

        COALESCE((
            SELECT json_agg(bg.genre_id ORDER BY bg.genre_id)
            FROM book_genres bg
            WHERE bg.book_id = b.id
        ), '[]'::json) AS genre_ids,

        COALESCE((
            SELECT json_agg(bt.theme_id ORDER BY bt.theme_id)
            FROM book_themes bt
            WHERE bt.book_id = b.id
        ), '[]'::json) AS theme_ids

    FROM books b
`;

class Book {

    // F1 - Preluam toate cartile active pentru afisarea catalogului.
    static async getAll() {

        // Executam o interogare SQL pentru carti si genurile asociate.
        const result = await db.query(`
            SELECT
                b.id,
                b.title,
                b.author,
                b.description,
                b.pages,
                b.cover_url,
                COALESCE(
                    STRING_AGG(DISTINCT g.name, ', '),
                    'Nespecificat'
                ) AS genres
            FROM books b
            LEFT JOIN book_genres bg ON bg.book_id = b.id
            LEFT JOIN genres g ON g.id = bg.genre_id
            WHERE b.is_active = TRUE
            GROUP BY b.id
            ORDER BY b.title
        `);

        // Returnam lista cartilor catre endpoint-ul GET /api/books.
        return result.rows;
    }

    // F2 - Preluam informatiile complete ale unei carti dupa ID.
    static async getById(id) {

        // Citim cartea, genurile si temele asociate din PostgreSQL.
        const result = await db.query(`
            SELECT
                b.id,
                b.title,
                b.author,
                b.description,
                b.publication_year,
                b.pages,
                b.cover_url,
                COALESCE(
                    (
                        SELECT STRING_AGG(g.name, ', ' ORDER BY g.name)
                        FROM book_genres bg
                        JOIN genres g ON g.id = bg.genre_id
                        WHERE bg.book_id = b.id
                    ),
                    'Nespecificat'
                ) AS genres,
                COALESCE(
                    (
                        SELECT STRING_AGG(t.name, ', ' ORDER BY t.name)
                        FROM book_themes bt
                        JOIN themes t ON t.id = bt.theme_id
                        WHERE bt.book_id = b.id
                    ),
                    'Nespecificat'
                ) AS themes
            FROM books b
            WHERE b.id = $1
              AND b.is_active = TRUE
        `, [id]);

        // $1 este parametrul SQL care primeste ID-ul in siguranta.
        // Returnam cartea gasita sau null daca nu exista.
        return result.rows[0] || null;
    }

    // F14 - Preluam toate cartile pentru panoul Administratorului.
    // Spre deosebire de F1, includem si cartile eliminate logic.
    static async getAllForAdmin() {

        const result = await db.query(`
            ${SELECT_ADMIN}
            ORDER BY
                b.is_active DESC,
                b.title ASC,
                b.id ASC
        `);

        return result.rows;
    }

    // F14 - Preluam informatiile complete pentru administrarea unei carti.
    // ID-urile genurilor si temelor permit precompletarea formularului.
    static async getByIdForAdmin(id) {

        const result = await db.query(`
            ${SELECT_ADMIN}
            WHERE b.id = $1
        `, [id]);

        return result.rows[0] || null;
    }

    // F14 - Salvam asocierile dintre carte si genurile literare.
    // Utilizam aceeasi conexiune ca tranzactia principala.
    static async salveazaAsocieri(client, bookId, carte) {

        // Asociem fiecare gen literar selectat cu noua carte.
        for (const genreId of carte.genre_ids) {

            await client.query(`
                INSERT INTO book_genres (
                    book_id,
                    genre_id
                )
                VALUES ($1, $2)
            `, [
                bookId,
                genreId
            ]);
        }

        // Asociem fiecare tema selectata cu noua carte.
        for (const themeId of carte.theme_ids) {

            await client.query(`
                INSERT INTO book_themes (
                    book_id,
                    theme_id
                )
                VALUES ($1, $2)
            `, [
                bookId,
                themeId
            ]);
        }
    }

    // F14 - Adaugam o carte noua in catalog.
    static async create(carte) {

        // Obtinem o conexiune dedicata pentru tranzactie.
        const client = await db.connect();

        try {

            // Incepem tranzactia PostgreSQL.
            await client.query('BEGIN');

            // Salvam informatiile generale ale cartii.
            // O carte noua este activa implicit in catalog.
            const result = await client.query(`
                INSERT INTO books (
                    title,
                    author,
                    description,
                    publication_year,
                    pages,
                    cover_url,
                    isbn13,
                    is_active
                )
                VALUES (
                    $1, $2, $3, $4,
                    $5, $6, $7, TRUE
                )
                RETURNING id
            `, [
                carte.title,
                carte.author,
                carte.description,
                carte.publication_year,
                carte.pages,
                carte.cover_url,
                carte.isbn13
            ]);

            // Preluam ID-ul generat de PostgreSQL.
            const bookId = result.rows[0].id;

            // Salvam genurile si temele asociate cartii.
            await Book.salveazaAsocieri(
                client,
                bookId,
                carte
            );

            // Confirmam toate modificarile efectuate.
            await client.query('COMMIT');

            // Returnam identificatorul cartii adaugate.
            return bookId;

        } catch (eroare) {

            // Anulam intreaga operatie daca apare o eroare.
            await client.query('ROLLBACK');

            throw eroare;

        } finally {

            // Eliberam conexiunea indiferent de rezultat.
            client.release();
        }
    }

    // F14 - Modificam informatiile unei carti existente.
    static async update(id, carte) {

        // Obtinem o conexiune dedicata pentru tranzactie.
        const client = await db.connect();

        try {

            await client.query('BEGIN');

            // Actualizam informatiile generale ale cartii.
            // Permitem modificarea numai a cartilor active.
            const result = await client.query(`
                UPDATE books
                SET
                    title = $2,
                    author = $3,
                    description = $4,
                    publication_year = $5,
                    pages = $6,
                    cover_url = $7,
                    isbn13 = $8,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $1
                  AND is_active = TRUE
                RETURNING id
            `, [
                id,
                carte.title,
                carte.author,
                carte.description,
                carte.publication_year,
                carte.pages,
                carte.cover_url,
                carte.isbn13
            ]);

            // Verificam daca exista o carte activa cu ID-ul primit.
            if (result.rowCount === 0) {

                await client.query('ROLLBACK');

                return null;
            }

            // Eliminam asocierile anterioare cu genurile literare.
            await client.query(`
                DELETE FROM book_genres
                WHERE book_id = $1
            `, [id]);

            // Eliminam asocierile anterioare cu temele literare.
            await client.query(`
                DELETE FROM book_themes
                WHERE book_id = $1
            `, [id]);

            // Salvam noile genuri si teme selectate.
            await Book.salveazaAsocieri(
                client,
                id,
                carte
            );

            // Confirmam actualizarea cartii si a asocierilor.
            await client.query('COMMIT');

            return result.rows[0].id;

        } catch (eroare) {

            // Restauram datele anterioare daca actualizarea esueaza.
            await client.query('ROLLBACK');

            throw eroare;

        } finally {

            client.release();
        }
    }

    // F14 - Eliminam logic o carte din catalog.
    static async deactivate(id) {

        // Nu stergem fizic inregistrarea din tabela books.
        // Pastram astfel relatiile cu bibliotecile personale,
        // evaluarile cititorilor si istoricul recomandarilor.
        const result = await db.query(`
            UPDATE books
            SET
                is_active = FALSE,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
              AND is_active = TRUE
            RETURNING id
        `, [id]);

        // Returnam true daca o carte activa a fost eliminata.
        // Returnam false daca aceasta nu exista sau este deja inactiva.
        return result.rowCount > 0;
    }
}

// Exportam modelul pentru a fi folosit in server.js
// si in serviciul de administrare a catalogului.
module.exports = Book;
