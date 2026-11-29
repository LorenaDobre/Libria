
// F6/F11 - Explicam utilizatorului de ce a fost recomandata o carte.

'use strict';

// Punctajele maxime folosite de algoritmul F5.
const PONDERI_EXPLICATII = {
    genres: 50,
    themes: 30,
    bookLength: 20
};

// F6 - Transformam scorul numeric intr-un nivel de compatibilitate.
function nivelCompatibilitate(scor) {
    if (scor >= 85) return 'Foarte ridicată';
    if (scor >= 65) return 'Ridicată';
    if (scor >= 40) return 'Moderată';
    return 'Redusă';
}

// F11 - Construim explicatia adaptarii scorului
// pe baza evaluarilor anterioare ale cititorului.
function explicaAdaptareEvaluari(carte) {

    // Verificam daca serverul a returnat informatiile F11.
    // Pentru vizitatori, administrator si cititori fara evaluari,
    // aceste informatii nu sunt disponibile.
    if (
        !Number.isFinite(carte.baseScore) ||
        !Number.isFinite(carte.ratingAdjustmentRequested) ||
        !Number.isFinite(carte.ratingAdjustment) ||
        !Number.isInteger(carte.ratingMatchCount) ||
        carte.ratingMatchCount < 0 ||
        !Number.isFinite(carte.score)
    ) {

        return null;
    }

    // Preluam scorul initial calculat pe baza chestionarului.
    const scorInitial = carte.baseScore;

    // Preluam ajustarea calculata conform regulilor F11.
    const ajustareCalculata = carte.ratingAdjustmentRequested;

    // Preluam ajustarea aplicata efectiv scorului final.
    const ajustareAplicata = carte.ratingAdjustment;

    // Preluam numarul cartilor evaluate care au genuri comune.
    const numarCartiAsemanatoare = carte.ratingMatchCount;

    // Preluam scorul final de compatibilitate.
    const scorFinal = carte.score;

    let explicatie;

    // F11 - Explicam situatia in care nu exista carti evaluate
    // cu genuri literare comune.
    if (numarCartiAsemanatoare === 0) {

        explicatie =
            'Nu ai evaluat anterior alte cărți cu genuri literare ' +
            'comune cu acest titlu. Scorul inițial a fost păstrat.';

        // F11 - Explicam cresterea scorului.
    } else if (ajustareCalculata > 0) {

        explicatie =
            'Evaluările acordate anterior unor cărți din genuri ' +
            'literare asemănătoare indică o apreciere favorabilă ' +
            'și contribuie pozitiv la compatibilitatea acestui titlu.';

        // F11 - Explicam scaderea scorului.
    } else if (ajustareCalculata < 0) {

        explicatie =
            'Evaluările acordate anterior unor cărți din genuri ' +
            'literare asemănătoare indică o apreciere mai redusă ' +
            'și contribuie negativ la compatibilitatea acestui titlu.';

        // F11 - Explicam situatia in care evaluarile au efect neutru.
    } else {

        explicatie =
            'Evaluările anterioare ale cărților asemănătoare ' +
            'au un efect cumulat neutru asupra compatibilității. ' +
            'Scorul inițial a fost păstrat.';
    }

    // F11 - Explicam limitarea scorului la intervalul 0-100.
    let explicatieLimitare = '';

    if (ajustareCalculata !== ajustareAplicata) {

        if (scorFinal === 100) {

            explicatieLimitare =
                'Ajustarea a fost aplicată parțial sau nu a modificat ' +
                'scorul, deoarece compatibilitatea maximă este de 100%.';

        } else if (scorFinal === 0) {

            explicatieLimitare =
                'Ajustarea a fost limitată, deoarece compatibilitatea ' +
                'nu poate fi mai mică de 0%.';
        }
    }

    // Returnam informatiile necesare afisarii adaptarii in interfata.
    return {
        scorInitial,
        ajustareCalculata,
        ajustareAplicata,
        numarCartiAsemanatoare,
        scorFinal,
        explicatie,
        explicatieLimitare
    };
}

// F6/F11 - Construim explicatia recomandarii pe baza scorului calculat.
function explicaRecomandare(carte, preferinte, genuri = [], teme = []) {

    // Preluam punctajele separate pentru genuri, teme si lungime.
    const detalii = carte.scoreDetails || {};

    // Citim genurile si temele asociate cartii.
    const genuriCarte = (carte.genre_ids || []).map(Number);
    const temeCarte = (carte.theme_ids || []).map(Number);

    // Citim genurile si temele selectate in chestionar.
    const genuriSelectate = preferinte.genres.map(Number);
    const temeSelectate = preferinte.themes.map(Number);

    // Transformam ID-ul unui gen sau al unei teme in denumirea sa.
    const nume = (id, lista) =>
        lista.find(element => Number(element.id) === id)?.name ||
        `ID ${id}`;

    // F6 - Identificam genurile preferate care se regasesc in carte.
    const potriviriGenuri = genuriSelectate
        .filter(id => genuriCarte.includes(id))
        .map(id => nume(id, genuri));

    // Identificam genurile preferate care lipsesc din carte.
    const lipsaGenuri = genuriSelectate
        .filter(id => !genuriCarte.includes(id))
        .map(id => nume(id, genuri));

    // F6 - Identificam temele preferate care se regasesc in carte.
    const potriviriTeme = temeSelectate
        .filter(id => temeCarte.includes(id))
        .map(id => nume(id, teme));

    // Identificam temele preferate care lipsesc din carte.
    const lipsaTeme = temeSelectate
        .filter(id => !temeCarte.includes(id))
        .map(id => nume(id, teme));

    // F6 - Pregatim punctajele individuale pentru afisarea explicatiei.
    const punctaje = {
        genres: Number(detalii.genres || 0),
        themes: Number(detalii.themes || 0),
        bookLength: Number(detalii.bookLength || 0)
    };

    let explicatieLungime;

    // Verificam numarul de pagini al cartii.
    const pagini = carte.pages == null
        ? null
        : Number(carte.pages);

    const paginiValide =
        pagini !== null &&
        Number.isFinite(pagini) &&
        pagini > 0;

    // F6 - Explicam daca lungimea cartii respecta preferinta utilizatorului.
    if (preferinte.bookLength === 'oricare') {

        explicatieLungime =
            'Ai acceptat orice lungime, astfel că se acordă 20 de puncte.';

    } else if (!paginiValide) {

        explicatieLungime =
            'Numărul de pagini este indisponibil sau invalid. ' +
            'Nu se acordă puncte pentru lungime.';

    } else if (punctaje.bookLength === 20) {

        explicatieLungime =
            `Cartea are ${pagini} pagini și respectă lungimea preferată.`;

    } else {

        explicatieLungime =
            `Cartea are ${pagini} pagini, dar nu se încadrează ` +
            'în intervalul de lungime preferat.';
    }

    // F6 - Generam mesajul care explica potrivirea genurilor.
    const explicatieGenuri = potriviriGenuri.length
        ? `Genuri potrivite: ${potriviriGenuri.join(', ')}.`
        : 'Niciun gen selectat nu se regăsește în carte.';

    // F6 - Generam mesajul care explica potrivirea temelor.
    const explicatieTeme = potriviriTeme.length
        ? `Teme potrivite: ${potriviriTeme.join(', ')}.`
        : 'Nicio temă selectată nu se regăsește în carte.';

    // F11 - Construim explicatia adaptarii pe baza evaluarilor.
    const adaptareEvaluari = explicaAdaptareEvaluari(carte);

    // Returnam toate informatiile necesare afisarii explicatiei in pagina.
    // Nivelul de compatibilitate este stabilit pe baza scorului final.
    return {
        nivel: nivelCompatibilitate(carte.score),
        scor: carte.score,
        punctaje,
        potriviriGenuri,
        lipsaGenuri,
        potriviriTeme,
        lipsaTeme,
        explicatieGenuri,
        explicatieTeme,
        explicatieLungime,

        // F11 - Adaugam informatiile despre adaptare numai daca exista.
        // Astfel, pastram structura initiala F6 pentru ceilalti utilizatori.
        ...(adaptareEvaluari !== null
            ? { adaptareEvaluari }
            : {})
    };
}

// Exportam functiile pentru a putea fi testate automat cu Node.js.
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        explicaRecomandare,
        nivelCompatibilitate,
        explicaAdaptareEvaluari
    };
}
