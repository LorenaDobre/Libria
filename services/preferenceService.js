
const db = require('../config/database');
const UserPreference = require('../Models/UserPreference');

// F8/F13 - Validam preferintele personale primite de la client.
function valideazaPreferintePersonale(preferinte) {

    if (!preferinte || typeof preferinte !== 'object') {
        return 'Preferintele introduse sunt invalide.';
    }

    // Verificam genurile literare selectate.
    if (
        !Array.isArray(preferinte.genres) ||
        preferinte.genres.length === 0 ||
        !preferinte.genres.every(
            id => Number.isSafeInteger(id) && id > 0
        )
    ) {
        return 'Selecteaza cel putin un gen literar valid.';
    }

    // Verificam temele selectate.
    if (
        !Array.isArray(preferinte.themes) ||
        preferinte.themes.length === 0 ||
        !preferinte.themes.every(
            id => Number.isSafeInteger(id) && id > 0
        )
    ) {
        return 'Selecteaza cel putin o tema valida.';
    }

    // Stabilim valorile permise pentru celelalte preferinte.
    const lungimiValide = [
        'scurta', 'medie', 'lunga', 'oricare'
    ];

    const atmosfereValide = [
        'relaxanta', 'misterioasa',
        'emotionanta', 'suspans', 'oricare'
    ];

    const ritmuriValide = [
        'lent', 'echilibrat', 'alert', 'oricare'
    ];

    const prioritatiValide = [
        'genres', 'themes', 'bookLength', 'egal'
    ];

    if (!lungimiValide.includes(preferinte.bookLength)) {
        return 'Lungimea selectata este invalida.';
    }

    if (
        preferinte.mood != null &&
        !atmosfereValide.includes(preferinte.mood)
    ) {
        return 'Atmosfera selectata este invalida.';
    }

    if (
        preferinte.pace != null &&
        !ritmuriValide.includes(preferinte.pace)
    ) {
        return 'Ritmul selectat este invalid.';
    }

    if (!prioritatiValide.includes(preferinte.priority)) {
        return 'Prioritatea selectata este invalida.';
    }

    return null;
}


// F8/F13 - Pregatim preferintele pentru salvare sau actualizare.
// Reutilizam aceeasi validare pentru ambele operatii.
async function pregatestePreferintePersonale(preferinte) {

    const eroare = valideazaPreferintePersonale(preferinte);

    if (eroare) {
        return {
            error: eroare,
            status: 400
        };
    }

    // Eliminam eventualele ID-uri duplicate.
    const preferinteNormalizate = {

        genres: [...new Set(preferinte.genres)],

        themes: [...new Set(preferinte.themes)],

        bookLength: preferinte.bookLength,

        mood: preferinte.mood ?? null,

        pace: preferinte.pace ?? null,

        priority: preferinte.priority
    };

    // Verificam existenta genurilor si temelor in baza de date.
    const [rezultatGenuri, rezultatTeme] =
        await Promise.all([

            db.query('SELECT id FROM genres'),

            db.query('SELECT id FROM themes')
        ]);

    const genuriValide = new Set(
        rezultatGenuri.rows.map(gen => Number(gen.id))
    );

    const temeValide = new Set(
        rezultatTeme.rows.map(tema => Number(tema.id))
    );

    if (
        !preferinteNormalizate.genres.every(
            id => genuriValide.has(id)
        )
    ) {
        return {
            error: 'Genurile selectate nu sunt valide.',
            status: 400
        };
    }

    if (
        !preferinteNormalizate.themes.every(
            id => temeValide.has(id)
        )
    ) {
        return {
            error: 'Temele selectate nu sunt valide.',
            status: 400
        };
    }

    // Returnam preferintele validate si normalizate.
    return {
        preferinte: preferinteNormalizate
    };
}


// F8 - Salvam pentru prima data preferintele cititorului.
async function salveazaPreferintePersonale(userId, preferinte) {

    // Validam si pregatim preferintele primite.
    const rezultat = await pregatestePreferintePersonale(
        preferinte
    );

    if (rezultat.error) {
        return rezultat;
    }

    // Salvam preferintele prin intermediul modelului.
    const salvate = await UserPreference.create(
        userId,
        rezultat.preferinte
    );

    // F8 - Nu suprascriem preferintele existente.
    // Pentru modificarea acestora utilizam functia F13.
    if (!salvate) {
        return {
            error: 'Exista deja preferinte salvate pentru acest cont.',
            status: 409
        };
    }

    return {
        preferinte: rezultat.preferinte
    };
}


// F13 - Actualizam preferintele existente ale cititorului.
async function actualizeazaPreferintePersonale(userId, preferinte) {

    // Aplicam aceleasi reguli de validare utilizate la F8.
    const rezultat = await pregatestePreferintePersonale(
        preferinte
    );

    if (rezultat.error) {
        return rezultat;
    }

    // Actualizam preferintele prin intermediul modelului.
    // Modelul executa modificarile intr-o tranzactie SQL.
    const actualizate = await UserPreference.update(
        userId,
        rezultat.preferinte
    );

    // F13 - Actualizarea este posibila numai daca
    // utilizatorul are deja preferinte salvate.
    if (!actualizate) {
        return {
            error: 'Nu exista preferinte salvate pentru acest cont.',
            status: 404
        };
    }

    // Returnam noile preferinte dupa actualizarea cu succes.
    return {
        preferinte: rezultat.preferinte
    };
}


// F8/F13 - Incarcam preferintele personale ale cititorului.
async function incarcaPreferintePersonale(userId) {

    const preferinte = await UserPreference.findByUserId(userId);

    return preferinte;
}


// Exportam functiile utilizate de server.
module.exports = {
    valideazaPreferintePersonale,
    salveazaPreferintePersonale,
    actualizeazaPreferintePersonale,
    incarcaPreferintePersonale
};
