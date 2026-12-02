
// F5/F11 - Algoritmul de recomandare personalizata Libria.

// Stabilim punctajul maxim pentru fiecare criteriu.
// Scorul total maxim este 100 de puncte.
const PONDERI = {
    genuri: 50,
    teme: 30,
    lungime: 20
};

// Valorile acceptate pentru lungimea cartilor.
const LUNGIMI_VALIDE = ['scurta', 'medie', 'lunga', 'oricare'];

// F11 - Regulile de ajustare a scorului in functie de evaluari.
// Evaluarile pozitive cresc compatibilitatea cartilor asemanatoare.
// Evaluarile negative reduc compatibilitatea acestora.
const AJUSTARI_EVALUARI = {
    1: -5,
    2: -2,
    3: 0,
    4: 2,
    5: 5
};

// F11 - Limitam influenta evaluarilor asupra scorului initial.
const LIMITA_AJUSTARE = 20;

// F5 - Calculam scorul de compatibilitate dintre o carte si preferintele utilizatorului.
function calculeazaScor(carte, preferinte) {

    // Preluam ID-urile genurilor si temelor asociate cartii.
    const genuriCarte = carte.genre_ids || [];
    const temeCarte = carte.theme_ids || [];

    // Preluam genurile si temele selectate in chestionar.
    const genuriSelectate = preferinte.genres;
    const temeSelectate = preferinte.themes;

    // Identificam genurile selectate care se regasesc in carte.
    const genuriPotrivite = genuriSelectate.filter(id =>
        genuriCarte.includes(id)
    );

    // Identificam temele selectate care se regasesc in carte.
    const temePotrivite = temeSelectate.filter(id =>
        temeCarte.includes(id)
    );

    // F5 - Calculam punctajul pentru genuri, maximum 50 de puncte.
    // Exemplu: 1 gen potrivit din 2 selectate = 25 de puncte.
    const scorGenuri =
        (genuriPotrivite.length / genuriSelectate.length) *
        PONDERI.genuri;

    // F5 - Calculam punctajul pentru teme, maximum 30 de puncte.
    const scorTeme =
        (temePotrivite.length / temeSelectate.length) *
        PONDERI.teme;

    // Citim numarul de pagini al cartii.
    const pagini = carte.pages == null
        ? null
        : Number(carte.pages);

    let scorLungime = 0;

    // F5 - Acordam 20 de puncte daca lungimea respecta preferinta.
    if (preferinte.bookLength === 'oricare') {

        // Daca utilizatorul nu are preferinta, acordam toate cele 20 de puncte.
        scorLungime = PONDERI.lungime;

    } else if (pagini !== null &&
        Number.isFinite(pagini) &&
        pagini > 0) {

        // Carti scurte: maximum 200 de pagini.
        if (preferinte.bookLength === 'scurta' && pagini <= 200) {

            scorLungime = PONDERI.lungime;

            // Carti medii: intre 201 si 400 de pagini.
        } else if (
            preferinte.bookLength === 'medie' &&
            pagini >= 201 && pagini <= 400
        ) {

            scorLungime = PONDERI.lungime;

            // Carti lungi: peste 400 de pagini.
        } else if (
            preferinte.bookLength === 'lunga' &&
            pagini > 400
        ) {

            scorLungime = PONDERI.lungime;
        }
    }

    // F5 - Adunam cele trei punctaje si rotunjim la doua zecimale.
    const scorTotal = Math.round(
        (scorGenuri + scorTeme + scorLungime) * 100
    ) / 100;

    // Returnam cartea impreuna cu scorul total si punctajele separate.
    // scoreDetails va fi folosit si pentru explicatiile F6.
    return {
        ...carte,
        score: scorTotal,
        scoreDetails: {
            genres: Math.round(scorGenuri * 100) / 100,
            themes: Math.round(scorTeme * 100) / 100,
            bookLength: scorLungime
        }
    };
}

// F11 - Calculam ajustarea scorului pe baza evaluarilor anterioare.
function calculeazaAjustareEvaluari(carte, evaluari = []) {

    // Preluam genurile literare ale cartii analizate.
    const genuriCarte = carte.genre_ids || [];

    // Initializam ajustarea si numarul cartilor asemanatoare evaluate.
    let ajustare = 0;
    let numarCartiAsemanatoare = 0;

    // Retinem cartile deja analizate pentru a evita contributiile duplicate.
    const cartiAnalizate = new Set();

    // Daca nu exista evaluari sau genuri, scorul nu este ajustat.
    if (
        !Array.isArray(evaluari) ||
        evaluari.length === 0 ||
        genuriCarte.length === 0
    ) {

        return {
            ajustare: 0,
            numarCartiAsemanatoare: 0
        };
    }

    // Analizam fiecare evaluare acordata anterior de utilizator.
    for (const evaluare of evaluari) {

        // Ignoram evaluarile care nu contin date valide.
        if (
            !evaluare ||
            !Number.isSafeInteger(evaluare.book_id) ||
            evaluare.book_id <= 0 ||
            !Number.isInteger(evaluare.rating) ||
            evaluare.rating < 1 ||
            evaluare.rating > 5
        ) {

            continue;
        }

        // O carte nu isi poate influenta propriul scor
        // prin evaluarea pe care a primit-o anterior.
        if (evaluare.book_id === carte.id) {

            continue;
        }

        // Fiecare carte evaluata poate contribui o singura data.
        if (cartiAnalizate.has(evaluare.book_id)) {

            continue;
        }

        cartiAnalizate.add(evaluare.book_id);

        // Preluam genurile literare ale cartii evaluate.
        const genuriCarteEvaluata =
            Array.isArray(evaluare.genre_ids)
                ? evaluare.genre_ids
                : [];

        // Verificam daca cele doua carti au cel putin un gen comun.
        const existaGenComun = genuriCarteEvaluata.some(id =>
            genuriCarte.includes(id)
        );

        // Daca nu exista genuri comune, evaluarea nu influenteaza scorul.
        if (!existaGenComun) {

            continue;
        }

        // Retinem numarul cartilor asemanatoare evaluate anterior.
        numarCartiAsemanatoare++;

        // Aplicam regula corespunzatoare evaluarii acordate.
        // Chiar daca exista mai multe genuri comune,
        // ajustarea se aplica o singura data pentru fiecare carte.
        ajustare += AJUSTARI_EVALUARI[evaluare.rating];
    }

    // Limitam ajustarea intre -20 si +20 de puncte.
    ajustare = Math.max(
        -LIMITA_AJUSTARE,
        Math.min(LIMITA_AJUSTARE, ajustare)
    );

    // Returnam ajustarea si numarul cartilor asemanatoare.
    return {
        ajustare,
        numarCartiAsemanatoare
    };
}

// F11 - Adaptam scorul initial calculat pe baza chestionarului.
function adapteazaScor(carte, evaluari = []) {

    // Daca utilizatorul nu are evaluari, pastram rezultatul F5.
    if (
        !Array.isArray(evaluari) ||
        evaluari.length === 0
    ) {

        return carte;
    }

    // Retinem scorul calculat initial prin algoritmul F5.
    const scorInitial = carte.score;

    // Calculam ajustarea pe baza evaluarilor anterioare.
    const rezultatAjustare = calculeazaAjustareEvaluari(
        carte,
        evaluari
    );

    // Adunam ajustarea la scorul initial.
    const scorAjustat =
        scorInitial + rezultatAjustare.ajustare;

    // Scorul final trebuie sa ramana intre 0 si 100 de puncte.
    const scorLimitat = Math.max(
        0,
        Math.min(100, scorAjustat)
    );

    // Rotunjim scorul final la doua zecimale.
    const scorFinal = Math.round(
        scorLimitat * 100
    ) / 100;

    // Calculam ajustarea aplicata efectiv.
    // Exemplu: un scor de 95 si o ajustare de +10
    // vor produce un scor final de 100 si o ajustare efectiva de +5.
    const ajustareEfectiva = Math.round(
        (scorFinal - scorInitial) * 100
    ) / 100;

    // Returnam cartea cu scorul final si informatiile
    // necesare pentru explicarea adaptarii in interfata.
    return {
        ...carte,

        // Scorul initial obtinut din preferintele declarate.
        baseScore: scorInitial,

        // Ajustarea calculata conform regulilor F11.
        ratingAdjustmentRequested: rezultatAjustare.ajustare,

        // Ajustarea aplicata efectiv scorului.
        ratingAdjustment: ajustareEfectiva,

        // Numarul cartilor evaluate care au genuri comune.
        ratingMatchCount: rezultatAjustare.numarCartiAsemanatoare,

        // Scorul final de compatibilitate.
        score: scorFinal
    };
}

// F5 - Verificam daca preferintele primite sunt valide.
function valideazaPreferinte(preferinte) {

    // Preferintele trebuie sa existe si sa fie un obiect.
    if (!preferinte || typeof preferinte !== 'object') {

        return false;
    }

    const { genres, themes, bookLength } = preferinte;

    // Genurile si temele trebuie sa contina ID-uri intregi pozitive.
    const iduriValide = lista =>
        Array.isArray(lista) &&
        lista.length > 0 &&
        lista.every(id =>
            Number.isSafeInteger(id) && id > 0
        );

    // Verificam genurile, temele si lungimea selectata.
    return (
        iduriValide(genres) &&
        iduriValide(themes) &&
        LUNGIMI_VALIDE.includes(bookLength)
    );
}

// F5/F11 - Generam lista finala de recomandari pentru utilizator.
// Parametrul evaluari este optional, pentru a permite utilizarea
// algoritmului si de catre vizitatorii neautentificati.
function genereazaRecomandari(carti, preferinte, evaluari = []) {

    // Oprim calculul daca preferintele sunt invalide.
    if (!valideazaPreferinte(preferinte)) {

        throw new Error('Preferintele sunt invalide.');
    }

    return carti

        // F5 - Calculam scorul initial pentru fiecare carte.
        .map(carte => calculeazaScor(carte, preferinte))

        // F11 - Adaptam scorul pe baza evaluarilor anterioare.
        .map(carte => adapteazaScor(carte, evaluari))

        // Pastram doar cartile care au obtinut un scor final pozitiv.
        .filter(carte => carte.score > 0)

        // Ordonam cartile descrescator dupa scorul final.
        // La scor egal, le ordonam alfabetic dupa titlu.
        .sort((a, b) =>
            b.score - a.score ||
            String(a.title).localeCompare(String(b.title), 'ro')
        );
}

// Exportam functiile pentru a fi folosite de server si de testele automate.
module.exports = {
    calculeazaScor,
    valideazaPreferinte,
    genereazaRecomandari,
    calculeazaAjustareEvaluari,
    adapteazaScor
};
