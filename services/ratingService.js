
// F10/F11 - Serviciul pentru gestionarea evaluarilor.

// Importam modelul pentru gestionarea evaluarilor.
const Rating = require('../Models/Rating');

// F10 - Verificam daca identificatorul cartii este valid.
function valideazaIdCarte(bookId) {

    return Number.isSafeInteger(bookId)
        && bookId > 0
        && bookId <= 2147483647;
}

// F10 - Verificam daca evaluarea este un numar intreg
// cuprins intre 1 si 5.
function valideazaEvaluare(rating) {

    return Number.isInteger(rating)
        && rating >= 1
        && rating <= 5;
}

// F10 - Incarcam evaluarea personala a unei carti.
async function incarcaEvaluare(userId, bookId) {

    // Validam identificatorul cartii.
    if (!valideazaIdCarte(bookId)) {

        return {
            error: 'Identificatorul cartii este invalid.',
            status: 400
        };
    }

    // Obtinem evaluarea asociata utilizatorului si cartii.
    const evaluare = await Rating.findByUserAndBook(
        userId,
        bookId
    );

    return {
        evaluare
    };
}

// F10 - Salvam sau modificam evaluarea unei carti.
async function salveazaEvaluare(userId, bookId, rating) {

    // Verificam identificatorul cartii.
    if (!valideazaIdCarte(bookId)) {

        return {
            error: 'Identificatorul cartii este invalid.',
            status: 400
        };
    }

    // Acceptam numai evaluari numerice intregi intre 1 si 5.
    if (!valideazaEvaluare(rating)) {

        return {
            error: 'Evaluarea trebuie sa fie un numar intreg intre 1 si 5.',
            status: 400
        };
    }

    // Salvam evaluarea folosind modelul Rating.
    // Modelul verifica daca volumul este activ
    // si marcat drept citit de utilizator.
    const evaluare = await Rating.save(
        userId,
        bookId,
        rating
    );

    // Daca evaluarea nu a fost salvata,
    // cartea nu indeplineste conditiile necesare.
    if (!evaluare) {

        return {
            error: 'Poti evalua numai cartile disponibile in catalog si marcate drept citite.',
            status: 409
        };
    }

    // Returnam evaluarea confirmata de baza de date.
    return {
        evaluare
    };
}

// F11 - Incarcam evaluarile necesare adaptarii recomandarilor.
async function incarcaEvaluariPentruRecomandari(userId) {

    // Preluam evaluarile asociate utilizatorului autentificat,
    // impreuna cu genurile literare ale cartilor evaluate.
    const evaluari = await Rating.findByUserId(userId);

    // Returnam lista de evaluari catre algoritmul de recomandare.
    // Daca utilizatorul nu a evaluat nicio carte,
    // lista returnata va fi goala.
    return evaluari;
}

// Exportam functiile utilizate de server si de testele automate.
module.exports = {
    valideazaIdCarte,
    valideazaEvaluare,
    incarcaEvaluare,
    salveazaEvaluare,
    incarcaEvaluariPentruRecomandari
};
