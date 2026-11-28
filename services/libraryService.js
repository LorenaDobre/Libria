
// F9 - Serviciul pentru gestionarea bibliotecii personale.

// Importam modelul care comunica cu baza de date.
const UserBook = require('../Models/UserBook');

// Definim cele trei categorii permise in biblioteca.
const categoriiValide = [
    'want_to_read',
    'reading',
    'read'
];

// Verificam daca identificatorul cartii este valid.
function valideazaIdCarte(bookId) {

    return Number.isSafeInteger(bookId)
        && bookId > 0
        && bookId <= 2147483647;
}

// Verificam daca statusul apartine unei categorii permise.
function valideazaCategorie(status) {

    return categoriiValide.includes(status);
}

// Preluam toate cartile din biblioteca cititorului.
async function incarcaBibliotecaPersonala(userId) {

    const carti = await UserBook.findByUserId(userId);

    return carti;
}

// Verificam daca o carte se afla in biblioteca personala.
async function verificaCarteInBiblioteca(userId, bookId) {

    if (!valideazaIdCarte(bookId)) {

        return {
            error: 'Identificatorul cartii este invalid.',
            status: 400
        };
    }

    const carte = await UserBook.findByUserAndBook(
        userId,
        bookId
    );

    return { carte };
}

// Adaugam o carte sau modificam categoria acesteia.
async function salveazaCarteInBiblioteca(
    userId,
    bookId,
    status
) {

    // Validam identificatorul cartii.
    if (!valideazaIdCarte(bookId)) {

        return {
            error: 'Identificatorul cartii este invalid.',
            status: 400
        };
    }

    // Validam categoria selectata de utilizator.
    if (!valideazaCategorie(status)) {

        return {
            error: 'Categoria selectata este invalida.',
            status: 400
        };
    }

    // Modelul adauga cartea sau actualizeaza categoria.
    const carte = await UserBook.save(
        userId,
        bookId,
        status
    );

    // Verificam daca titlul exista si este activ in catalog.
    if (!carte) {

        return {
            error: 'Cartea nu este disponibila in catalog.',
            status: 404
        };
    }

    return { carte };
}

// Eliminam o carte din biblioteca personala.
async function eliminaCarteDinBiblioteca(userId, bookId) {

    if (!valideazaIdCarte(bookId)) {

        return {
            error: 'Identificatorul cartii este invalid.',
            status: 400
        };
    }

    const eliminata = await UserBook.remove(
        userId,
        bookId
    );

    // Verificam daca utilizatorul avea cartea in biblioteca.
    if (!eliminata) {

        return {
            error: 'Cartea nu se afla in biblioteca personala.',
            status: 404
        };
    }

    return {
        message: 'Cartea a fost eliminata din biblioteca personala.'
    };
}

// Exportam functiile pentru utilizarea lor in server.js.
module.exports = {

    valideazaIdCarte,
    valideazaCategorie,
    incarcaBibliotecaPersonala,
    verificaCarteInBiblioteca,
    salveazaCarteInBiblioteca,
    eliminaCarteDinBiblioteca
};
