
// Teste automate pentru F3 - cautarea si filtrarea cartilor.

// Importam modulul Node.js pentru definirea testelor.
const test = require('node:test');

// Importam modulul pentru verificarea rezultatelor.
const assert = require('node:assert/strict');

// Importam functia reala de filtrare din aplicatie.
const { filtreazaCarti } = require('../public/js/bookFilters');

// Definim patru carti demonstrative, fara a folosi baza de date.
const carti = [
    {
        id: 1,
        title: 'Hobbitul',
        author: 'J.R.R. Tolkien',
        genres: 'Fantasy, Aventură',
        pages: 310
    },
    {
        id: 2,
        title: '1984',
        author: 'George Orwell',
        genres: 'Distopie, Science Fiction',
        pages: 328
    },
    {
        id: 3,
        title: 'Mândrie și prejudecată',
        author: 'Jane Austen',
        genres: 'Romance, Clasic',
        pages: 432
    },
    {
        id: 4,
        title: 'O poveste scurtă',
        author: 'Autor Exemplu',
        genres: 'Fantasy',
        pages: 180
    }
];

// TEST 1 - Verificam afisarea tuturor cartilor fara filtre.
test('Afiseaza toate cartile fara filtre', () => {

    // Apelam functia fara criterii de filtrare.
    const rezultat = filtreazaCarti(carti);

    // Verificam daca sunt returnate toate cele patru carti.
    assert.equal(rezultat.length, 4);
});

// TEST 2 - Verificam cautarea dupa titlu.
test('Cauta dupa titlu', () => {

    // Cautam un fragment din titlu, scris cu majuscule.
    const rezultat = filtreazaCarti(carti, {
        termen: 'HOBBIT'
    });

    // Extragem ID-urile cu map si verificam daca obtinem doar cartea 1.
    assert.deepEqual(rezultat.map(c => c.id), [1]);
});

// TEST 3 - Verificam cautarea dupa autor.
test('Cauta dupa autor', () => {

    // Cautam cartile care au autorul Orwell.
    const rezultat = filtreazaCarti(carti, {
        termen: 'orwell'
    });

    // Verificam daca este returnata doar cartea cu ID-ul 2.
    assert.deepEqual(rezultat.map(c => c.id), [2]);
});

// TEST 4 - Verificam filtrarea dupa genul literar.
test('Filtreaza dupa gen', () => {

    // Selectam genul Fantasy.
    const rezultat = filtreazaCarti(carti, {
        gen: 'Fantasy'
    });

    // Verificam daca sunt returnate doar cartile 1 si 4.
    assert.deepEqual(rezultat.map(c => c.id), [1, 4]);
});

// TEST 5 - Verificam filtrarea dupa numarul maxim de pagini.
test('Filtreaza dupa numarul de pagini', () => {

    // Stabilim limita maxima la 320 de pagini.
    const rezultat = filtreazaCarti(carti, {
        maximPagini: '320'
    });

    // Verificam daca sunt returnate doar cartile 1 si 4.
    assert.deepEqual(rezultat.map(c => c.id), [1, 4]);
});

// TEST 6 - Verificam aplicarea simultana a tuturor filtrelor.
test('Combina toate filtrele', () => {

    // Aplicam simultan cautarea, genul si limita de pagini.
    const rezultat = filtreazaCarti(carti, {
        termen: 'poveste',
        gen: 'Fantasy',
        maximPagini: '200'
    });

    // Verificam daca doar cartea 4 respecta toate criteriile.
    assert.deepEqual(rezultat.map(c => c.id), [4]);
});

// TEST 7 - Verificam tratarea unui numar invalid de pagini.
test('Respinge un numar invalid de pagini', () => {

    // Introducem intentionat o limita negativa de pagini.
    const rezultat = filtreazaCarti(carti, {
        maximPagini: '-5'
    });

    // Verificam daca rezultatul este o lista goala.
    assert.equal(rezultat.length, 0);
});

// TEST 8 - Verificam cautarea unui termen inexistent.
test('Nu gaseste carti pentru un termen inexistent', () => {

    // Cautam un termen care nu apare in cartile demonstrative.
    const rezultat = filtreazaCarti(carti, {
        termen: 'Carte inexistenta'
    });

    // Verificam daca nu este returnata nicio carte.
    assert.equal(rezultat.length, 0);
});
