
// F14 - Serviciul pentru administrarea catalogului de carti.

const Book = require('../Models/Book');
const db = require('../config/database');

// Valoarea maxima acceptata de tipul INTEGER din PostgreSQL.
const MAX_INTEGER = 2147483647;

// Verificam daca o valoare este un numar intreg pozitiv valid.
function esteIntregPozitiv(valoare) {

    return Number.isSafeInteger(valoare) &&
        valoare > 0 &&
        valoare <= MAX_INTEGER;
}

// Construim un rezultat de eroare pentru validarea datelor.
function eroareValidare(mesaj) {

    return {
        error: mesaj,
        status: 400
    };
}

// F14 - Validam informatiile introduse de Administrator.
function valideazaDateCarte(date) {

    // Verificam daca datele primite formeaza un obiect.
    if (
        !date ||
        typeof date !== 'object' ||
        Array.isArray(date)
    ) {
        return eroareValidare(
            'Datele cartii sunt invalide.'
        );
    }

    // Validam titlul cartii.
    if (
        typeof date.title !== 'string' ||
        !date.title.trim() ||
        Array.from(date.title.trim()).length > 200
    ) {
        return eroareValidare(
            'Titlul este obligatoriu si poate avea maximum 200 de caractere.'
        );
    }

    // Validam autorul cartii.
    if (
        typeof date.author !== 'string' ||
        !date.author.trim() ||
        Array.from(date.author.trim()).length > 150
    ) {
        return eroareValidare(
            'Autorul este obligatoriu si poate avea maximum 150 de caractere.'
        );
    }

    // Validam descrierea cartii.
    if (
        typeof date.description !== 'string' ||
        !date.description.trim()
    ) {
        return eroareValidare(
            'Descrierea cartii este obligatorie.'
        );
    }

    // Validam anul aparitiei.
    if (!esteIntregPozitiv(date.publication_year)) {

        return eroareValidare(
            'Anul aparitiei trebuie sa fie un numar intreg pozitiv.'
        );
    }

    // Validam numarul de pagini.
    if (!esteIntregPozitiv(date.pages)) {

        return eroareValidare(
            'Numarul de pagini trebuie sa fie un numar intreg pozitiv.'
        );
    }

    // Verificam selectarea a cel putin unui gen literar.
    if (
        !Array.isArray(date.genre_ids) ||
        date.genre_ids.length === 0 ||
        !date.genre_ids.every(esteIntregPozitiv)
    ) {
        return eroareValidare(
            'Selecteaza cel putin un gen literar valid.'
        );
    }

    // Verificam selectarea a cel putin unei teme literare.
    if (
        !Array.isArray(date.theme_ids) ||
        date.theme_ids.length === 0 ||
        !date.theme_ids.every(esteIntregPozitiv)
    ) {
        return eroareValidare(
            'Selecteaza cel putin o tema literara valida.'
        );
    }

    // Coperta este optionala.
    let coverUrl = null;

    if (
        date.cover_url !== undefined &&
        date.cover_url !== null
    ) {

        if (typeof date.cover_url !== 'string') {

            return eroareValidare(
                'Adresa URL a copertei este invalida.'
            );
        }

        coverUrl = date.cover_url.trim() || null;

        // Acceptam numai adrese HTTP sau HTTPS.
        if (coverUrl) {

            try {

                const url = new URL(coverUrl);

                if (
                    url.protocol !== 'http:' &&
                    url.protocol !== 'https:'
                ) {
                    return eroareValidare(
                        'Adresa copertei trebuie sa utilizeze HTTP sau HTTPS.'
                    );
                }

            } catch (eroare) {

                return eroareValidare(
                    'Introdu o adresa URL valida pentru coperta.'
                );
            }
        }
    }

    // ISBN-ul este optional.
    let isbn13 = null;

    if (
        date.isbn13 !== undefined &&
        date.isbn13 !== null
    ) {

        if (typeof date.isbn13 !== 'string') {

            return eroareValidare(
                'ISBN-ul trebuie introdus sub forma de text.'
            );
        }

        isbn13 = date.isbn13.trim() || null;

        // Daca este completat, ISBN-ul trebuie sa contina 13 cifre.
        if (isbn13 && !/^\d{13}$/.test(isbn13)) {

            return eroareValidare(
                'ISBN-ul trebuie sa contina exact 13 cifre.'
            );
        }
    }

    // Normalizam datele inainte de salvare.
    // Eliminam spatiile inutile si ID-urile duplicate.
    const carte = {

        title: date.title.trim(),

        author: date.author.trim(),

        description: date.description.trim(),

        publication_year: date.publication_year,

        pages: date.pages,

        cover_url: coverUrl,

        isbn13: isbn13,

        genre_ids: [...new Set(date.genre_ids)],

        theme_ids: [...new Set(date.theme_ids)]
    };

    return {
        carte: carte
    };
}

// F14 - Verificam existenta genurilor si temelor selectate.
async function pregatesteDateCarte(date) {

    // Validam mai intai structura informatiilor primite.
    const rezultat = valideazaDateCarte(date);

    if (rezultat.error) {

        return rezultat;
    }

    const carte = rezultat.carte;

    // Verificam in paralel genurile si temele din PostgreSQL.
    const [genuri, teme] = await Promise.all([

        db.query(`
            SELECT id
            FROM genres
            WHERE id = ANY($1::integer[])
        `, [carte.genre_ids]),

        db.query(`
            SELECT id
            FROM themes
            WHERE id = ANY($1::integer[])
        `, [carte.theme_ids])
    ]);

    // Toate genurile selectate trebuie sa existe.
    if (genuri.rowCount !== carte.genre_ids.length) {

        return eroareValidare(
            'Unul sau mai multe genuri selectate nu exista.'
        );
    }

    // Toate temele selectate trebuie sa existe.
    if (teme.rowCount !== carte.theme_ids.length) {

        return eroareValidare(
            'Una sau mai multe teme selectate nu exista.'
        );
    }

    return {
        carte: carte
    };
}

// F14 - Tratam erorile de integritate returnate de PostgreSQL.
function gestioneazaEroareCarte(eroare) {

    // Codul 23505 indica incalcarea unei constrangeri UNIQUE.
    if (eroare.code === '23505') {

        // Verificam daca exista deja combinatia titlu-autor.
        if (eroare.constraint === 'uq_book_title_author') {

            return {
                error:
                    'Exista deja o carte cu acest titlu si autor, ' +
                    'inclusiv printre cartile eliminate.',
                status: 409
            };
        }

        // Verificam daca ISBN-ul este deja utilizat.
        if (eroare.constraint === 'books_isbn13_key') {

            return {
                error:
                    'ISBN-ul este deja asociat unei carti din baza de date.',
                status: 409
            };
        }

        return {
            error: 'Cartea contine informatii care exista deja.',
            status: 409
        };
    }

    // Codul 23503 indica incalcarea unei chei externe.
    if (eroare.code === '23503') {

        return {
            error: 'Genurile sau temele selectate nu mai sunt disponibile.',
            status: 400
        };
    }

    // Erorile neprevazute vor fi tratate in server.js.
    throw eroare;
}

// F14 - Incarcam toate cartile pentru Administrator.
async function incarcaCartiAdministrare() {

    const carti = await Book.getAllForAdmin();

    return {
        carti: carti
    };
}

// F14 - Incarcam informatiile unei carti pentru administrare.
async function incarcaCarteAdministrare(id) {

    // Validam identificatorul primit.
    if (!esteIntregPozitiv(id)) {

        return eroareValidare(
            'Identificatorul cartii este invalid.'
        );
    }

    // Preluam cartea inclusiv daca aceasta este inactiva.
    const carte = await Book.getByIdForAdmin(id);

    if (!carte) {

        return {
            error: 'Cartea nu a fost gasita.',
            status: 404
        };
    }

    return {
        carte: carte
    };
}

// F14 - Adaugam o carte noua in catalog.
async function adaugaCarte(date) {

    // Validam si pregatim informatiile cartii.
    const rezultat = await pregatesteDateCarte(date);

    if (rezultat.error) {

        return rezultat;
    }

    try {

        // Modelul salveaza cartea si asocierile intr-o tranzactie.
        const id = await Book.create(rezultat.carte);

        return {
            message: 'Cartea a fost adaugata cu succes.',
            id: id
        };

    } catch (eroare) {

        return gestioneazaEroareCarte(eroare);
    }
}

// F14 - Modificam informatiile unei carti existente.
async function modificaCarte(id, date) {

    // Validam identificatorul cartii.
    if (!esteIntregPozitiv(id)) {

        return eroareValidare(
            'Identificatorul cartii este invalid.'
        );
    }

    // Aplicam aceleasi reguli ca la adaugarea unei carti.
    const rezultat = await pregatesteDateCarte(date);

    if (rezultat.error) {

        return rezultat;
    }

    try {

        // Actualizam cartea si relatiile sale cu genurile si temele.
        const idActualizat = await Book.update(
            id,
            rezultat.carte
        );

        // Modelul returneaza null daca volumul nu mai este activ.
        if (idActualizat === null) {

            return {
                error:
                    'Cartea nu exista sau a fost eliminata din catalog.',
                status: 404
            };
        }

        return {
            message: 'Informatiile cartii au fost actualizate cu succes.',
            id: idActualizat
        };

    } catch (eroare) {

        return gestioneazaEroareCarte(eroare);
    }
}

// F14 - Eliminam logic o carte din catalog.
async function eliminaCarte(id) {

    // Validam identificatorul cartii.
    if (!esteIntregPozitiv(id)) {

        return eroareValidare(
            'Identificatorul cartii este invalid.'
        );
    }

    // Actualizam is_active fara stergerea fizica a cartii.
    const eliminata = await Book.deactivate(id);

    if (!eliminata) {

        return {
            error:
                'Cartea nu exista sau a fost deja eliminata.',
            status: 404
        };
    }

    return {
        message: 'Cartea a fost eliminata din catalog.'
    };
}

// Exportam functiile utilizate de endpointurile F14
// si functia de validare pentru testarea automata.
module.exports = {

    valideazaDateCarte,

    incarcaCartiAdministrare,

    incarcaCarteAdministrare,

    adaugaCarte,

    modificaCarte,

    eliminaCarte
};
