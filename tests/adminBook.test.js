// F14 - Teste automate pentru administrarea catalogului.

const test = require('node:test');
const assert = require('node:assert/strict');

// Importam functia de validare a datelor cartilor.
const {
    valideazaDateCarte
} = require('../services/adminBookService');

// Construim un set de date valide pentru testare.
function creeazaDateValide() {

    return {
        title: 'Carte de test',
        author: 'Autor de test',
        description: 'Descrierea cartii de test.',
        publication_year: 2020,
        pages: 250,
        cover_url: 'https://example.com/coperta.jpg',
        isbn13: '9781234567897',
        genre_ids: [1, 2],
        theme_ids: [1, 3]
    };
}

// F14 - Verificam acceptarea datelor valide.
test('F14 - Accepta datele valide ale unei carti', () => {

    const date = creeazaDateValide();

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.error, undefined);
    assert.deepEqual(rezultat.carte, date);
});

// F14 - Verificam respingerea datelor inexistente.
test('F14 - Respinge datele inexistente', () => {

    const rezultat = valideazaDateCarte(null);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam obligativitatea titlului.
test('F14 - Respinge titlul necompletat', () => {

    const date = creeazaDateValide();

    date.title = '   ';

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam lungimea maxima a titlului.
test('F14 - Respinge titlul mai lung de 200 de caractere', () => {

    const date = creeazaDateValide();

    date.title = 'A'.repeat(201);

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam obligativitatea autorului.
test('F14 - Respinge autorul necompletat', () => {

    const date = creeazaDateValide();

    date.author = '';

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam obligativitatea descrierii.
test('F14 - Respinge descrierea necompletata', () => {

    const date = creeazaDateValide();

    date.description = '';

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam validarea anului aparitiei.
test('F14 - Respinge anul aparitiei invalid', () => {

    const valoriInvalide = [
        0,
        -2020,
        2020.5,
        '2020',
        2147483648
    ];

    for (const valoare of valoriInvalide) {

        const date = creeazaDateValide();

        date.publication_year = valoare;

        const rezultat = valideazaDateCarte(date);

        assert.equal(rezultat.status, 400);
        assert.ok(rezultat.error);
    }
});

// F14 - Verificam validarea numarului de pagini.
test('F14 - Respinge numarul de pagini invalid', () => {

    const valoriInvalide = [
        0,
        -100,
        250.5,
        '250',
        2147483648
    ];

    for (const valoare of valoriInvalide) {

        const date = creeazaDateValide();

        date.pages = valoare;

        const rezultat = valideazaDateCarte(date);

        assert.equal(rezultat.status, 400);
        assert.ok(rezultat.error);
    }
});

// F14 - Verificam obligativitatea genurilor.
test('F14 - Respinge lista goala de genuri', () => {

    const date = creeazaDateValide();

    date.genre_ids = [];

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam identificatorii genurilor.
test('F14 - Respinge identificatorii de gen invalizi', () => {

    const date = creeazaDateValide();

    date.genre_ids = [1, -2];

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam obligativitatea temelor.
test('F14 - Respinge lista goala de teme', () => {

    const date = creeazaDateValide();

    date.theme_ids = [];

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam identificatorii temelor.
test('F14 - Respinge identificatorii de tema invalizi', () => {

    const date = creeazaDateValide();

    date.theme_ids = [1, 0];

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam formatul adresei copertei.
test('F14 - Respinge adresa URL invalida', () => {

    const date = creeazaDateValide();

    date.cover_url = 'adresa-invalida';

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam protocolul adresei copertei.
test('F14 - Respinge protocoalele diferite de HTTP si HTTPS', () => {

    const date = creeazaDateValide();

    date.cover_url = 'ftp://example.com/coperta.jpg';

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.status, 400);
    assert.ok(rezultat.error);
});

// F14 - Verificam formatul ISBN-ului.
test('F14 - Respinge ISBN-ul invalid', () => {

    const valoriInvalide = [
        '123456789',
        '12345678901234',
        '978123456789A',
        9781234567897
    ];

    for (const valoare of valoriInvalide) {

        const date = creeazaDateValide();

        date.isbn13 = valoare;

        const rezultat = valideazaDateCarte(date);

        assert.equal(rezultat.status, 400);
        assert.ok(rezultat.error);
    }
});

// F14 - Verificam campurile optionale.
test('F14 - Accepta lipsa copertei si a ISBN-ului', () => {

    const date = creeazaDateValide();

    delete date.cover_url;
    delete date.isbn13;

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.error, undefined);
    assert.equal(rezultat.carte.cover_url, null);
    assert.equal(rezultat.carte.isbn13, null);
});

// F14 - Verificam normalizarea datelor.
test('F14 - Elimina spatiile inutile si identificatorii duplicati', () => {

    const date = creeazaDateValide();

    date.title = '  Carte de test  ';
    date.author = '  Autor de test  ';
    date.description = '  Descriere de test.  ';
    date.genre_ids = [1, 1, 2, 2];
    date.theme_ids = [1, 3, 3];

    const rezultat = valideazaDateCarte(date);

    assert.equal(rezultat.error, undefined);

    assert.equal(rezultat.carte.title, 'Carte de test');
    assert.equal(rezultat.carte.author, 'Autor de test');
    assert.equal(rezultat.carte.description, 'Descriere de test.');

    assert.deepEqual(rezultat.carte.genre_ids, [1, 2]);
    assert.deepEqual(rezultat.carte.theme_ids, [1, 3]);
});