// Teste automate pentru F10 - Evaluarea cartilor.

// Importam modulele necesare pentru testare.
const test = require('node:test');
const assert = require('node:assert/strict');

// Importam modelul si functiile reale ale aplicatiei.
const Rating = require('../Models/Rating');

const {
    valideazaIdCarte,
    valideazaEvaluare,
    incarcaEvaluare,
    salveazaEvaluare
} = require('../services/ratingService');

// Verificam identificatorii valizi ai cartilor.
test('F10 - Accepta identificatori valizi', () => {

    assert.equal(valideazaIdCarte(1), true);
    assert.equal(valideazaIdCarte(100), true);
    assert.equal(valideazaIdCarte(2147483647), true);
});

// Verificam identificatorii invalizi.
test('F10 - Respinge identificatori invalizi', () => {

    const valori = [0, -1, 1.5, '5', null, 2147483648];

    for (const valoare of valori) {
        assert.equal(valideazaIdCarte(valoare), false);
    }
});

// Verificam toate evaluarile permise.
test('F10 - Accepta evaluarile intre 1 si 5', () => {

    for (let rating = 1; rating <= 5; rating++) {
        assert.equal(valideazaEvaluare(rating), true);
    }
});

// Verificam evaluarile care nu respecta regulile.
test('F10 - Respinge evaluarile invalide', () => {

    const valori = [0, 6, -1, 2.5, '4', null, undefined];

    for (const valoare of valori) {
        assert.equal(valideazaEvaluare(valoare), false);
    }
});

// Verificam incarcarea evaluarii pentru un ID invalid.
test('F10 - Respinge incarcarea pentru o carte invalida', async (t) => {

    const cautare = t.mock.method(
        Rating,
        'findByUserAndBook',
        async () => null
    );

    const rezultat = await incarcaEvaluare(1, -5);

    assert.equal(rezultat.status, 400);
    assert.equal(cautare.mock.callCount(), 0);
});

// Verificam respingerea datelor invalide la salvare.
test('F10 - Respinge salvarea datelor invalide', async (t) => {

    const salvare = t.mock.method(
        Rating,
        'save',
        async () => null
    );

    const rezultat1 = await salveazaEvaluare(1, -5, 4);
    const rezultat2 = await salveazaEvaluare(1, 10, 6);

    assert.equal(rezultat1.status, 400);
    assert.equal(rezultat2.status, 400);
    assert.equal(salvare.mock.callCount(), 0);
});

// Simulam incarcarea unei evaluari existente.
test('F10 - Incarca evaluarea personala a cartii', async (t) => {

    const evaluare = {
        book_id: 10,
        rating: 4
    };

    const cautare = t.mock.method(
        Rating,
        'findByUserAndBook',
        async () => evaluare
    );

    const rezultat = await incarcaEvaluare(1, 10);

    assert.deepEqual(rezultat.evaluare, evaluare);

    assert.deepEqual(
        cautare.mock.calls[0].arguments,
        [1, 10]
    );
});

// Verificam situatia in care cartea nu a fost evaluata.
test('F10 - Returneaza null daca evaluarea nu exista', async (t) => {

    t.mock.method(
        Rating,
        'findByUserAndBook',
        async () => null
    );

    const rezultat = await incarcaEvaluare(1, 10);

    assert.equal(rezultat.evaluare, null);
});

// Simulam salvarea si actualizarea unei evaluari.
test('F10 - Salveaza si modifica evaluarea unei carti', async (t) => {

    const salvare = t.mock.method(
        Rating,
        'save',
        async (userId, bookId, rating) => ({
            book_id: bookId,
            rating: rating
        })
    );

    const rezultatInitial = await salveazaEvaluare(1, 10, 3);

    assert.equal(rezultatInitial.evaluare.rating, 3);

    const rezultatModificat = await salveazaEvaluare(1, 10, 5);

    assert.equal(rezultatModificat.evaluare.rating, 5);
    assert.equal(salvare.mock.callCount(), 2);

    assert.deepEqual(
        salvare.mock.calls[0].arguments,
        [1, 10, 3]
    );

    assert.deepEqual(
        salvare.mock.calls[1].arguments,
        [1, 10, 5]
    );
});

// Simulam refuzul evaluarii unei carti care nu este eligibila.
test('F10 - Respinge evaluarea unei carti neeligibile', async (t) => {

    t.mock.method(
        Rating,
        'save',
        async () => null
    );

    const rezultat = await salveazaEvaluare(1, 10, 5);

    assert.equal(rezultat.status, 409);
});