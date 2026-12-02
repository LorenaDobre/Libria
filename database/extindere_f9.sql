
-- F9 - Gestionarea bibliotecii personale a cititorilor.

BEGIN;

-- Tabelul asociaza cartile din catalog cu utilizatorii
-- si categoria in care se afla fiecare carte.

CREATE TABLE user_books (

    user_id INTEGER NOT NULL,

    book_id INTEGER NOT NULL,

    status VARCHAR(20) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    -- O carte poate aparea o singura data
    -- in biblioteca aceluiasi utilizator.
    PRIMARY KEY (user_id, book_id),

    -- Asocierea cu utilizatorul autentificat.
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    -- Asocierea cu o carte din catalog.
    FOREIGN KEY (book_id)
        REFERENCES books(id)
        ON DELETE CASCADE,

    -- Sunt permise numai cele trei categorii de lectura.
    CONSTRAINT chk_user_book_status
        CHECK (status IN (
            'want_to_read',
            'reading',
            'read'
        ))
);

COMMIT;
