// Teste automate pentru F11 - Adaptarea recomandarilor.

// Importam modulele Node.js pentru testare.
const test = require('node:test');
const assert = require('node:assert/strict');

// Importam functiile reale ale algoritmului Libria.
const {
    calculeazaAjustareEvaluari,
    adapteazaScor,
    genereazaRecomandari
} = require('../services/recommendationService');

// Definim o carte demonstrativa.
const carte = {
    id: 1,
    title: 'Hobbitul',
    genre_ids: [1, 2],
    theme_ids: [10],
    pages: 310,
    score: 70
};

// F11 - Pastram scorul initial daca nu exista evaluari.
test('F11 - Pastreaza scorul fara evaluari', () => {

    const rezultat = adapteazaScor(carte, []);

    assert.deepEqual(rezultat, carte);
});

// F11 - Verificam toate regulile de ajustare.
test('F11 - Aplica punctajele corespunzatoare evaluarilor', () => {

    const ajustari = [
        [1, -5],
        [2, -2],
        [3, 0],
        [4, 2],
        [5, 5]
    ];

    for (const [rating, punctaj] of ajustari) {

        const rezultat = adapteazaScor(carte, [
            {
                book_id: 2,
                rating: rating,
                genre_ids: [1]
            }
        ]);

        assert.equal(rezultat.score, 70 + punctaj);
        assert.equal(rezultat.ratingAdjustment, punctaj);
    }
});

// F11 - Ignoram cartile fara genuri comune.
test('F11 - Ignora evaluarile cartilor fara genuri comune', () => {

    const rezultat = calculeazaAjustareEvaluari(carte, [
        {
            book_id: 2,
            rating: 5,
            genre_ids: [9]
        }
    ]);

    assert.equal(rezultat.ajustare, 0);
    assert.equal(rezultat.numarCartiAsemanatoare, 0);
});

// F11 - O carte nu isi poate influenta propriul scor.
test('F11 - Ignora evaluarea proprie a cartii', () => {

    const rezultat = calculeazaAjustareEvaluari(carte, [
        {
            book_id: 1,
            rating: 5,
            genre_ids: [1, 2]
        }
    ]);

    assert.equal(rezultat.ajustare, 0);
    assert.equal(rezultat.numarCartiAsemanatoare, 0);
});

// F11 - Evitam contributiile duplicate.
test('F11 - Nu aplica de doua ori aceeasi evaluare', () => {

    const evaluare = {
        book_id: 2,
        rating: 5,
        genre_ids: [1]
    };

    const rezultat = calculeazaAjustareEvaluari(
        carte,
        [evaluare, evaluare]
    );

    assert.equal(rezultat.ajustare, 5);
    assert.equal(rezultat.numarCartiAsemanatoare, 1);
});

// F11 - Aplicam ajustarea o singura data pentru fiecare carte.
test('F11 - Nu multiplica punctajul pentru mai multe genuri comune', () => {

    const rezultat = calculeazaAjustareEvaluari(carte, [
        {
            book_id: 2,
            rating: 5,
            genre_ids: [1, 2]
        }
    ]);

    assert.equal(rezultat.ajustare, 5);
    assert.equal(rezultat.numarCartiAsemanatoare, 1);
});

// F11 - Ignoram evaluarile invalide.
test('F11 - Ignora evaluarile invalide', () => {

    const rezultat = calculeazaAjustareEvaluari(carte, [
        { book_id: 2, rating: 0, genre_ids: [1] },
        { book_id: 3, rating: 6, genre_ids: [1] },
        { book_id: 4, rating: 2.5, genre_ids: [1] },
        { book_id: -1, rating: 5, genre_ids: [1] },
        null
    ]);

    assert.equal(rezultat.ajustare, 0);
    assert.equal(rezultat.numarCartiAsemanatoare, 0);
});

// F11 - Limitam ajustarile pozitive la 20 de puncte.
test('F11 - Limiteaza ajustarea pozitiva la 20 de puncte', () => {

    const evaluari = Array.from({ length: 6 }, (_, i) => ({
        book_id: i + 2,
        rating: 5,
        genre_ids: [1]
    }));

    const rezultat = calculeazaAjustareEvaluari(
        carte,
        evaluari
    );

    assert.equal(rezultat.ajustare, 20);
    assert.equal(rezultat.numarCartiAsemanatoare, 6);
});

// F11 - Limitam ajustarile negative la -20 de puncte.
test('F11 - Limiteaza ajustarea negativa la -20 de puncte', () => {

    const evaluari = Array.from({ length: 6 }, (_, i) => ({
        book_id: i + 2,
        rating: 1,
        genre_ids: [1]
    }));

    const rezultat = calculeazaAjustareEvaluari(
        carte,
        evaluari
    );

    assert.equal(rezultat.ajustare, -20);
    assert.equal(rezultat.numarCartiAsemanatoare, 6);
});

// F11 - Scorul final nu poate depasi 100.
test('F11 - Scorul final nu depaseste 100', () => {

    const rezultat = adapteazaScor(
        { ...carte, score: 98 },
        [
            { book_id: 2, rating: 5, genre_ids: [1] }
        ]
    );

    assert.equal(rezultat.score, 100);
    assert.equal(rezultat.baseScore, 98);
    assert.equal(rezultat.ratingAdjustmentRequested, 5);
    assert.equal(rezultat.ratingAdjustment, 2);
});

// F11 - Scorul final nu poate fi negativ.
test('F11 - Scorul final nu scade sub zero', () => {

    const rezultat = adapteazaScor(
        { ...carte, score: 2 },
        [
            { book_id: 2, rating: 1, genre_ids: [1] }
        ]
    );

    assert.equal(rezultat.score, 0);
    assert.equal(rezultat.ratingAdjustmentRequested, -5);
    assert.equal(rezultat.ratingAdjustment, -2);
});

// F11 - Ordonam recomandarile dupa scorurile adaptate.
test('F11 - Reordoneaza recomandarile dupa evaluari', () => {

    const carti = [
        {
            id: 1,
            title: 'Alfa',
            genre_ids: [1],
            theme_ids: [10],
            pages: 300
        },
        {
            id: 2,
            title: 'Zeta',
            genre_ids: [2],
            theme_ids: [10],
            pages: 300
        }
    ];

    const preferinte = {
        genres: [1, 2],
        themes: [10],
        bookLength: 'oricare'
    };

    const evaluari = [
        { book_id: 3, rating: 1, genre_ids: [1] },
        { book_id: 4, rating: 5, genre_ids: [2] }
    ];

    // Initial, ambele carti au 75 de puncte.
    const initial = genereazaRecomandari(carti, preferinte);

    assert.equal(initial[0].id, 1);
    assert.equal(initial[0].score, 75);
    assert.equal(initial[1].score, 75);

    // Dupa adaptare, a doua carte devine mai relevanta.
    const rezultat = genereazaRecomandari(
        carti,
        preferinte,
        evaluari
    );

    assert.equal(rezultat[0].id, 2);
    assert.equal(rezultat[0].score, 80);

    assert.equal(rezultat[1].id, 1);
    assert.equal(rezultat[1].score, 70);
});