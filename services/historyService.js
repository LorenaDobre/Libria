
// Importam modelul pentru gestionarea istoricului recomandarilor.
const RecommendationHistory = require('../Models/RecommendationHistory');

// F12 - Verificam daca identificatorul unui set de recomandari este valid.
function valideazaIdIstoric(historyId) {

    return Number.isSafeInteger(historyId) &&
        historyId > 0 &&
        historyId <= 2147483647;
}

// F12 - Construim o copie a criteriilor utilizate
// la momentul generarii recomandarilor.
function construiesteCriteriiIstoric(
    preferinte,
    genuri = [],
    teme = [],
    evaluari = []
) {

    // Asociem identificatorii genurilor cu denumirile acestora.
    const denumiriGenuri = new Map(
        genuri.map(gen => [
            Number(gen.id),
            gen.name
        ])
    );

    // Asociem identificatorii temelor cu denumirile acestora.
    const denumiriTeme = new Map(
        teme.map(tema => [
            Number(tema.id),
            tema.name
        ])
    );

    // F12 - Salvam atat identificatorii, cat si denumirile
    // genurilor selectate la momentul generarii.
    const genuriSelectate = preferinte.genres.map(id => ({
        id: Number(id),
        name: denumiriGenuri.get(Number(id)) || `ID ${id}`
    }));

    // F12 - Salvam atat identificatorii, cat si denumirile
    // temelor selectate la momentul generarii.
    const temeSelectate = preferinte.themes.map(id => ({
        id: Number(id),
        name: denumiriTeme.get(Number(id)) || `ID ${id}`
    }));

    // Definim valorile acceptate pentru preferintele suplimentare.
    const atmosfereValide = [
        'relaxanta',
        'misterioasa',
        'emotionanta',
        'suspans',
        'oricare'
    ];

    const ritmuriValide = [
        'lent',
        'echilibrat',
        'alert',
        'oricare'
    ];

    const prioritatiValide = [
        'genres',
        'themes',
        'bookLength',
        'egal'
    ];

    // F11/F12 - Retinem daca evaluarile anterioare
    // au fost luate in considerare la generare.
    const numarEvaluari = Array.isArray(evaluari)
        ? evaluari.length
        : 0;

    // Returnam copia criteriilor care va fi salvata in PostgreSQL.
    return {

        // F5 - Criteriile utilizate pentru calcularea scorului initial.
        genres: genuriSelectate,
        themes: temeSelectate,
        bookLength: preferinte.bookLength,

        // F4/F8 - Preferintele suplimentare declarate in chestionar.
        mood: atmosfereValide.includes(preferinte.mood)
            ? preferinte.mood
            : null,

        pace: ritmuriValide.includes(preferinte.pace)
            ? preferinte.pace
            : null,

        priority: prioritatiValide.includes(preferinte.priority)
            ? preferinte.priority
            : null,

        // F11 - Informatii despre adaptarea recomandarilor.
        ratingAdaptation: {
            enabled: numarEvaluari > 0,
            ratingCount: numarEvaluari
        }
    };
}

// F12 - Salvam automat un set de recomandari
// pentru utilizatorul autentificat.
async function salveazaIstoricRecomandari(
    userId,
    preferinte,
    recomandari,
    genuri = [],
    teme = [],
    evaluari = []
) {

    // Construim copia criteriilor de la momentul generarii.
    const criterii = construiesteCriteriiIstoric(
        preferinte,
        genuri,
        teme,
        evaluari
    );

    // Salvam criteriile si clasamentul original prin intermediul modelului.
    const istoric = await RecommendationHistory.create(
        userId,
        criterii,
        recomandari
    );

    // Returnam informatiile despre setul de recomandari salvat.
    return istoric;
}

// F12 - Incarcam toate seturile de recomandari
// asociate utilizatorului autentificat.
async function incarcaIstoricRecomandari(userId) {

    const istoric = await RecommendationHistory.findByUserId(
        userId
    );

    // Returnam lista istoricului in ordine cronologica descrescatoare.
    return istoric;
}

// F12 - Incarcam detaliile unui set anterior de recomandari.
async function incarcaDetaliiIstoric(userId, historyId) {

    // Verificam daca identificatorul primit este valid.
    if (!valideazaIdIstoric(historyId)) {

        return {
            error: 'Identificatorul setului de recomandari este invalid.',
            status: 400
        };
    }

    // Cautam setul de recomandari numai in istoricul
    // utilizatorului autentificat.
    const istoric = await RecommendationHistory.findByIdAndUserId(
        historyId,
        userId
    );

    // Daca setul nu exista sau apartine altui utilizator,
    // returnam acelasi mesaj de eroare.
    if (!istoric) {

        return {
            error: 'Setul de recomandari nu a fost gasit.',
            status: 404
        };
    }

    // Returnam criteriile si cartile recomandate anterior.
    // Scorurile nu sunt recalculate.
    return {
        istoric
    };
}

// Exportam functiile pentru utilizarea in server
// si pentru testarea automata ulterioara.
module.exports = {
    valideazaIdIstoric,
    construiesteCriteriiIstoric,
    salveazaIstoricRecomandari,
    incarcaIstoricRecomandari,
    incarcaDetaliiIstoric
};
