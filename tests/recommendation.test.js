
// Teste automate pentru F5 - algoritmul de recomandare.

// Importam modulul Node.js pentru definirea testelor.
const test = require('node:test');

// Importam modulul pentru compararea rezultatelor obtinute cu cele asteptate.
const assert = require('node:assert/strict');

// Importam functiile reale ale algoritmului de recomandare.
const {
    calculeazaScor,
    valideazaPreferinte,
    genereazaRecomandari
} = require('../services/recommendationService');

// Preferinte demonstrative pentru verificarea algoritmului.
const preferinte = {
    // ID-urile celor doua genuri preferate.
    genres: [1, 2],

    // ID-urile celor doua teme preferate.
    themes: [3, 4],

    // Preferinta pentru carti de lungime medie.
    bookLength: 'medie'
};

// Functie ajutatoare pentru crearea cartilor utilizate in teste.
function carte(id, genuri, teme, pagini) {

    // Returnam un obiect reprezentand o carte demonstrativa.
    return {
        id,

        // Generam titlul cartii folosind identificatorul primit.
        title: `Carte ${id}`,

        author: 'Autor test',

        // Asociem cartii genurile primite ca parametru.
        genre_ids: genuri,

        // Asociem cartii temele primite ca parametru.
        theme_ids: teme,

        // Stabilim numarul de pagini al cartii.
        pages: pagini
    };
}

// TEST 1 - Verificam calcularea scorului maxim de 100 de puncte.
test('Scor maxim de 100 de puncte', () => {

    // Calculam scorul unei carti care respecta toate preferintele.
    const rezultat = calculeazaScor(
        carte(1, [1, 2], [3, 4], 300),
        preferinte
    );

    // Verificam daca scorul total este 100.
    assert.equal(rezultat.score, 100);

    // Verificam acordarea celor 50 de puncte pentru genuri.
    assert.equal(rezultat.scoreDetails.genres, 50);

    // Verificam acordarea celor 30 de puncte pentru teme.
    assert.equal(rezultat.scoreDetails.themes, 30);

    // Verificam acordarea celor 20 de puncte pentru lungime.
    assert.equal(rezultat.scoreDetails.bookLength, 20);
});

// TEST 2 - Verificam calcularea scorului pentru o potrivire partiala.
test('Scor partial pentru un gen si o tema', () => {

    // Calculam scorul unei carti cu un gen potrivit, o tema potrivita si lungime medie.
    const rezultat = calculeazaScor(
        carte(2, [1], [3], 300),
        preferinte
    );

    // Verificam scorul total: 25 pentru gen + 15 pentru tema + 20 pentru lungime.
    assert.equal(rezultat.score, 60);
});

// TEST 3 - Verificam calcularea scorului pentru o lungime nepotrivita.
test('Nu acorda puncte pentru lungime nepotrivita', () => {

    // Calculam scorul unei carti cu genuri si teme potrivite, dar cu 600 de pagini.
    const rezultat = calculeazaScor(
        carte(3, [1, 2], [3, 4], 600),
        preferinte
    );

    // Verificam scorul total: 50 pentru genuri + 30 pentru teme + 0 pentru lungime.
    assert.equal(rezultat.score, 80);
});

// TEST 4 - Verificam respingerea preferintelor incomplete.
test('Respinge preferintele incomplete', () => {

    // Verificam daca functia de validare returneaza false atunci cand lipsesc genurile.
    assert.equal(
        valideazaPreferinte({
            genres: [],
            themes: [3],
            bookLength: 'medie'
        }),
        false
    );
});

// TEST 5 - Verificam ordonarea descrescatoare a recomandarilor.
test('Ordoneaza recomandarile descrescator', () => {

    // Cream trei carti demonstrative cu scorurile asteptate 0, 60 si 100.
    const carti = [
        carte(1, [], [], 600),
        carte(2, [1], [3], 300),
        carte(3, [1, 2], [3, 4], 300)
    ];

    // Generam recomandarile folosind algoritmul real si preferintele demonstrative.
    const rezultate = genereazaRecomandari(carti, preferinte);

    // Extragem ID-urile cu map si verificam ordinea descrescatoare a cartilor recomandate.
    assert.deepEqual(
        rezultate.map(carte => carte.id),
        [3, 2]
    );
});

// TEST 6 - Verificam incadrarea scorurilor recomandarilor intre 0 si 100.
test('Scorurile raman intre 0 si 100', () => {

    // Cream trei carti cu niveluri diferite de compatibilitate.
    const carti = [
        carte(1, [], [], 100),
        carte(2, [1], [3], 300),
        carte(3, [1, 2], [3, 4], 500)
    ];

    // Generam lista recomandarilor personalizate.
    const rezultate = genereazaRecomandari(carti, preferinte);

    // assert.ok verifica daca expresia transmisa este adevarata.
    assert.ok(
        // Metoda every verifica daca toate cartile recomandate respecta conditia.
        rezultate.every(carte =>
            carte.score >= 0 && carte.score <= 100
        )
    );
});

// TEST 7 - Verificam excluderea cartilor cu scor zero.
test('Exclude cartile cu scor zero din recomandari', () => {

    // Cream doua carti cu scor zero si o carte cu scor pozitiv.
    const carti = [
        carte(1, [], [], 600),
        carte(2, [1], [3], 300),
        carte(3, [], [], 500)
    ];

    // Generam recomandarile folosind preferintele demonstrative.
    const rezultate = genereazaRecomandari(carti, preferinte);

    // Verificam daca este returnata doar cartea cu ID-ul 2.
    assert.deepEqual(
        rezultate.map(carte => carte.id),
        [2]
    );

    // Verificam daca toate cartile recomandate au scorul strict mai mare decat zero.
    assert.ok(rezultate.every(carte => carte.score > 0));
});
