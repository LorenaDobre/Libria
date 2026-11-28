-- F10 - Evaluarea cartilor de catre cititorii autentificati.

BEGIN;

-- Cream tabelul pentru stocarea evaluarilor personale.
CREATE TABLE ratings (

    user_id INTEGER NOT NULL,

    book_id INTEGER NOT NULL,

    rating INTEGER NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    -- Un utilizator poate evalua o carte o singura data.
    PRIMARY KEY (user_id, book_id),

    -- Asociem evaluarea cu utilizatorul.
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    -- Asociem evaluarea cu volumul evaluat.
    FOREIGN KEY (book_id)
        REFERENCES books(id)
        ON DELETE CASCADE,

    -- Acceptam numai evaluari intre 1 si 5.
    CONSTRAINT chk_rating_value
        CHECK (rating BETWEEN 1 AND 5)

);

COMMIT;