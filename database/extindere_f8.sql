-- F8 - Salvarea preferintelor personale ale cititorilor.

BEGIN;

-- Preferintele generale asociate contului utilizatorului.
CREATE TABLE user_preferences (
    user_id INTEGER PRIMARY KEY,

    book_length VARCHAR(20) NOT NULL,
    mood VARCHAR(30),
    pace VARCHAR(20),
    priority VARCHAR(20) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT chk_preference_length
        CHECK (book_length IN (
            'scurta', 'medie', 'lunga', 'oricare'
        )),

    CONSTRAINT chk_preference_mood
        CHECK (mood IN (
            'relaxanta', 'misterioasa',
            'emotionanta', 'suspans', 'oricare'
        )),

    CONSTRAINT chk_preference_pace
        CHECK (pace IN (
            'lent', 'echilibrat', 'alert', 'oricare'
        )),

    CONSTRAINT chk_preference_priority
        CHECK (priority IN (
            'genres', 'themes', 'bookLength', 'egal'
        ))
);

-- Genurile literare preferate de utilizator.
CREATE TABLE user_preference_genres (
    user_id INTEGER NOT NULL,
    genre_id INTEGER NOT NULL,

    PRIMARY KEY (user_id, genre_id),

    FOREIGN KEY (user_id)
        REFERENCES user_preferences(user_id)
        ON DELETE CASCADE,

    FOREIGN KEY (genre_id)
        REFERENCES genres(id)
        ON DELETE CASCADE
);

-- Temele de interes ale utilizatorului.
CREATE TABLE user_preference_themes (
    user_id INTEGER NOT NULL,
    theme_id INTEGER NOT NULL,

    PRIMARY KEY (user_id, theme_id),

    FOREIGN KEY (user_id)
        REFERENCES user_preferences(user_id)
        ON DELETE CASCADE,

    FOREIGN KEY (theme_id)
        REFERENCES themes(id)
        ON DELETE CASCADE
);

COMMIT;