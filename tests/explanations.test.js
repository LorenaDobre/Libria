
// Activam modul strict JavaScript pentru identificarea greselilor de programare.
'use strict';

// Teste automate pentru F6 - explicarea recomandarilor.

// Importam modulul Node.js pentru definirea testelor.
const test = require('node:test');

// Importam modulul pentru compararea rezultatelor obtinute cu cele asteptate.
const assert = require('node:assert/strict');

// Importam functiile reale pentru generarea explicatiilor si stabilirea nivelului.
const {
    explicaRecomandare,
    nivelCompatibilitate
} = require('../public/js/recommendationExplanations');

// Importam functia de calculare a scorului din F5.
const {
    calculeazaScor
} = require('../services/recommendationService');

// Definim genurile demonstrative, fara a utiliza baza de date.
const genuri = [
    { id: 1, name: 'Fantasy' },
    { id: 2, name: 'Romance' },
    { id: 3, name: 'Mister' }
];

// Definim temele demonstrative.
const teme = [
    { id: 1, name: 'Prietenie' },
    { id: 2, name: 'Aventura' },
    { id: 3, name: 'Familie' }
];

// Simulam preferintele unui utilizator care a completat chestionarul F4.
const preferinte = {
    // ID-urile genurilor Fantasy si Romance.
    genres: [1, 2],

    // ID-urile temelor Prietenie si Aventura.
    themes: [1, 2],

    // Preferinta pentru carti de lungime medie.
    bookLength: 'medie'
};

// Cream o carte demonstrativa ale carei proprietati pot fi modificate.
function creeazaCarte(modificari = {}) {
    return {
        id: 1,
        title: 'Carte demonstrativa',
        author: 'Autor Test',

        // Genurile asociate cartii.
        genre_ids: [1, 2],

        // Temele asociate cartii.
        theme_ids: [1, 2],

        // Numarul implicit de pagini.
        pages: 300,

        // Operatorul spread permite suprascrierea proprietatilor implicite.
        ...modificari
    };
}

// Functie auxiliara care calculeaza scorul F5 si genereaza explicatia F6.
function genereazaExplicatie(carte, preferinteTest = preferinte) {

    // Calculam scorul folosind algoritmul real de recomandare.
    const carteCuScor = calculeazaScor(carte, preferinteTest);

    // Returnam explicatia generata pe baza scorului si a preferintelor.
    return explicaRecomandare(
        carteCuScor,
        preferinteTest,
        genuri,
        teme
    );
}

// TEST 1 - Verificam potrivirea completa de 100 de puncte.
test('F6 - explica potrivirea completa de 100 de puncte', () => {

    // Generam explicatia pentru cartea cu proprietatile implicite.
    const explicatie = genereazaExplicatie(creeazaCarte());

    // Verificam daca scorul obtinut este egal cu 100.
    assert.equal(explicatie.scor, 100);

    // Verificam nivelul de compatibilitate asociat scorului.
    assert.equal(explicatie.nivel, 'Foarte ridicată');

    // Comparam lista genurilor potrivite cu lista asteptata.
    assert.deepEqual(
        explicatie.potriviriGenuri,
        ['Fantasy', 'Romance']
    );

    // Comparam lista temelor potrivite cu lista asteptata.
    assert.deepEqual(
        explicatie.potriviriTeme,
        ['Prietenie', 'Aventura']
    );

    // Verificam punctajul maxim pentru genuri.
    assert.equal(explicatie.punctaje.genres, 50);

    // Verificam punctajul maxim pentru teme.
    assert.equal(explicatie.punctaje.themes, 30);

    // Verificam punctajul maxim pentru lungime.
    assert.equal(explicatie.punctaje.bookLength, 20);
});

// TEST 2 - Verificam potrivirea partiala a genurilor.
test('F6 - explica potrivirea partiala a genurilor', () => {

    // Cream o carte care apartine doar genului Fantasy.
    const carte = creeazaCarte({
        genre_ids: [1]
    });

    // Generam explicatia pentru cartea modificata.
    const explicatie = genereazaExplicatie(carte);

    // Un gen potrivit din doua primeste 25 de puncte.
    assert.equal(explicatie.punctaje.genres, 25);

    // Verificam identificarea genului potrivit.
    assert.deepEqual(
        explicatie.potriviriGenuri,
        ['Fantasy']
    );

    // Verificam identificarea genului preferat care lipseste.
    assert.deepEqual(
        explicatie.lipsaGenuri,
        ['Romance']
    );

    // Verificam prin expresie regulata daca explicatia contine cuvantul Fantasy.
    assert.match(
        explicatie.explicatieGenuri,
        /Fantasy/
    );
});

// TEST 3 - Verificam lipsa potrivirii temelor.
test('F6 - identifica temele fara potrivire', () => {

    // Cream o carte cu tema Familie, care nu este printre preferinte.
    const carte = creeazaCarte({
        theme_ids: [3]
    });

    // Generam explicatia pentru aceasta carte.
    const explicatie = genereazaExplicatie(carte);

    // Verificam daca punctajul pentru teme este zero.
    assert.equal(explicatie.punctaje.themes, 0);

    // Verificam daca lista temelor potrivite este goala.
    assert.deepEqual(explicatie.potriviriTeme, []);

    // Verificam daca ambele teme preferate sunt identificate ca lipsind.
    assert.deepEqual(
        explicatie.lipsaTeme,
        ['Prietenie', 'Aventura']
    );

    // Verificam daca mesajul explica lipsa potrivirii.
    assert.match(
        explicatie.explicatieTeme,
        /Nicio temă/
    );
});

// TEST 4 - Verificam explicarea lungimii potrivite.
test('F6 - explica lungimea potrivita a cartii', () => {

    // Cream o carte de 350 de pagini, corespunzatoare lungimii medii.
    const carte = creeazaCarte({
        pages: 350
    });

    // Generam explicatia pentru aceasta carte.
    const explicatie = genereazaExplicatie(carte);

    // Verificam acordarea celor 20 de puncte pentru lungime.
    assert.equal(explicatie.punctaje.bookLength, 20);

    // Verificam daca explicatia mentioneaza numarul de pagini.
    assert.match(
        explicatie.explicatieLungime,
        /350 pagini/
    );

    // Verificam daca mesajul confirma respectarea lungimii preferate.
    assert.match(
        explicatie.explicatieLungime,
        /respectă lungimea preferată/
    );
});

// TEST 5 - Verificam explicarea lungimii nepotrivite.
test('F6 - explica lungimea nepotrivita', () => {

    // Cream o carte de 550 de pagini, care depaseste lungimea medie.
    const carte = creeazaCarte({
        pages: 550
    });

    // Generam explicatia pentru aceasta carte.
    const explicatie = genereazaExplicatie(carte);

    // Verificam daca punctajul pentru lungime este zero.
    assert.equal(explicatie.punctaje.bookLength, 0);

    // Verificam daca explicatia mentioneaza numarul de pagini.
    assert.match(
        explicatie.explicatieLungime,
        /550 pagini/
    );

    // Verificam daca mesajul explica nepotrivirea lungimii.
    assert.match(
        explicatie.explicatieLungime,
        /nu se încadrează/
    );
});

// TEST 6 - Verificam tratarea numarului de pagini lipsa.
test('F6 - trateaza lipsa numarului de pagini', () => {

    // Valoarea null simuleaza lipsa informatiei despre numarul de pagini.
    const carte = creeazaCarte({
        pages: null
    });

    // Generam explicatia pentru aceasta carte.
    const explicatie = genereazaExplicatie(carte);

    // Verificam daca lungimea necunoscuta primeste zero puncte.
    assert.equal(explicatie.punctaje.bookLength, 0);

    // Verificam daca mesajul semnaleaza lipsa informatiei.
    assert.match(
        explicatie.explicatieLungime,
        /indisponibil sau invalid/
    );
});

// TEST 7 - Verificam tratarea numarului de pagini invalid.
test('F6 - trateaza numarul de pagini invalid', () => {

    // Introducem intentionat un numar negativ de pagini.
    const carte = creeazaCarte({
        pages: -100
    });

    // Generam explicatia pentru aceasta carte.
    const explicatie = genereazaExplicatie(carte);

    // Verificam daca valoarea invalida primeste zero puncte.
    assert.equal(explicatie.punctaje.bookLength, 0);

    // Verificam daca mesajul semnaleaza valoarea invalida.
    assert.match(
        explicatie.explicatieLungime,
        /indisponibil sau invalid/
    );
});

// TEST 8 - Verificam preferinta pentru orice lungime.
test('F6 - explica acordarea punctelor pentru orice lungime', () => {

    // Copiem preferintele initiale si modificam doar lungimea preferata.
    const preferinteOricare = {
        ...preferinte,
        bookLength: 'oricare'
    };

    // Cream o carte fara informatie despre numarul de pagini.
    const carte = creeazaCarte({
        pages: null
    });

    // Generam explicatia folosind preferintele modificate.
    const explicatie = genereazaExplicatie(
        carte,
        preferinteOricare
    );

    // Verificam acordarea celor 20 de puncte deoarece nu exista restrictii de lungime.
    assert.equal(explicatie.punctaje.bookLength, 20);

    // Verificam daca explicatia mentioneaza acceptarea oricarei lungimi.
    assert.match(
        explicatie.explicatieLungime,
        /orice lungime/
    );
});

// TEST 9 - Verificam pragurile celor patru niveluri de compatibilitate.
test('F6 - clasifica corect nivelurile de compatibilitate', () => {

    // Verificam nivelul redus pentru scorurile sub 40.
    assert.equal(nivelCompatibilitate(0), 'Redusă');
    assert.equal(nivelCompatibilitate(39.99), 'Redusă');

    // Verificam nivelul moderat pentru scorurile de la 40 pana sub 65.
    assert.equal(nivelCompatibilitate(40), 'Moderată');
    assert.equal(nivelCompatibilitate(64.99), 'Moderată');

    // Verificam nivelul ridicat pentru scorurile de la 65 pana sub 85.
    assert.equal(nivelCompatibilitate(65), 'Ridicată');
    assert.equal(nivelCompatibilitate(84.99), 'Ridicată');

    // Verificam nivelul foarte ridicat pentru scorurile de la 85 la 100.
    assert.equal(nivelCompatibilitate(85), 'Foarte ridicată');
    assert.equal(nivelCompatibilitate(100), 'Foarte ridicată');
});

// TEST 10 - Verificam concordanta dintre algoritmul F5 si explicatiile F6.
test('F6 - punctajele explicate corespund algoritmului F5', () => {

    // Cream o carte cu un gen potrivit, o tema potrivita si lungime nepotrivita.
    const carte = creeazaCarte({
        genre_ids: [1],
        theme_ids: [1],
        pages: 500
    });

    // Calculam scorul folosind algoritmul F5.
    const rezultatF5 = calculeazaScor(carte, preferinte);

    // Generam explicatia F6 pe baza rezultatului obtinut prin F5.
    const explicatieF6 = explicaRecomandare(
        rezultatF5,
        preferinte,
        genuri,
        teme
    );

    // Verificam daca scorul total calculat prin F5 este 40.
    assert.equal(rezultatF5.score, 40);

    // Verificam cele 25 de puncte pentru un gen potrivit din doua.
    assert.equal(explicatieF6.punctaje.genres, 25);

    // Verificam cele 15 puncte pentru o tema potrivita din doua.
    assert.equal(explicatieF6.punctaje.themes, 15);

    // Verificam cele zero puncte pentru lungimea nepotrivita.
    assert.equal(explicatieF6.punctaje.bookLength, 0);

    // Calculam suma punctajelor individuale prezentate in explicatia F6.
    const suma =
        explicatieF6.punctaje.genres +
        explicatieF6.punctaje.themes +
        explicatieF6.punctaje.bookLength;

    // Verificam daca suma punctajelor F6 este egala cu scorul F5.
    assert.equal(suma, rezultatF5.score);

    // Verificam daca scorul total din explicatie corespunde scorului F5.
    assert.equal(explicatieF6.scor, rezultatF5.score);
});
