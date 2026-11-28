
// Selectam zona dedicata contului utilizatorului.
const meniuCont = document.getElementById('meniu-cont');

// F8 - Selectam butonul pentru accesarea chestionarului.
const butonDescopera = document.getElementById(
    'buton-descopera'
);

// Cream un link pentru meniul de navigare.
function creeazaLinkNavigare(text, adresa, principal = false) {

    const link = document.createElement('a');

    link.href = adresa;
    link.textContent = text;
    link.className = 'btn';

    link.style.borderRadius = '10px';
    link.style.padding = '10px 16px';
    link.style.fontWeight = '600';
    link.style.border = '1px solid #58406f';

    link.style.backgroundColor =
        principal ? '#58406f' : 'transparent';

    link.style.color =
        principal ? '#ffffff' : '#58406f';

    return link;
}

// F8 - Gestionam vizibilitatea butonului pentru chestionar.
function afiseazaButonDescopera(vizibil) {

    if (butonDescopera) {

        butonDescopera.classList.toggle(
            'd-none',
            !vizibil
        );
    }
}

// Afisam meniul pentru vizitatorii neautentificati.
function afiseazaMeniuVizitator() {

    meniuCont.replaceChildren();

    // Vizitatorii pot completa chestionarul temporar.
    afiseazaButonDescopera(true);

    const autentificare = creeazaLinkNavigare(
        'Autentificare',
        '/autentificare.html'
    );

    const inregistrare = creeazaLinkNavigare(
        'Înregistrare',
        '/inregistrare.html',
        true
    );

    meniuCont.append(autentificare, inregistrare);
}

// F7 - Afisam fereastra de confirmare a deconectarii.
function confirmaDeconectarea() {

    // Evitam deschiderea mai multor ferestre simultan.
    if (document.getElementById('dialog-deconectare')) {
        return;
    }

    // Adaugam stilurile ferestrei de confirmare.
    const stil = document.createElement('style');

    stil.textContent = `
        #dialog-deconectare {
            border: none;
            border-radius: 20px;
            padding: 32px;
            width: 420px;
            max-width: calc(100% - 32px);
            background: #ffffff;
            color: #30253c;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.20);
        }

        #dialog-deconectare::backdrop {
            background: rgba(48, 37, 60, 0.45);
            backdrop-filter: blur(3px);
        }

        #dialog-deconectare h2 {
            color: #58406f;
            font-size: 23px;
            font-weight: 700;
            margin-bottom: 16px;
        }

        #dialog-deconectare p {
            font-size: 16px;
            margin-bottom: 26px;
        }

        #dialog-deconectare .actiuni-dialog {
            display: flex;
            justify-content: center;
            gap: 12px;
        }

        #dialog-deconectare button {
            min-width: 105px;
            padding: 10px 20px;
            border-radius: 10px;
            font-weight: 600;
            transition: background-color 0.2s;
        }

        #confirmare-da {
            background: #58406f;
            color: #ffffff;
            border: 1px solid #58406f;
        }

        #confirmare-da:hover {
            background: #49345f;
        }

        #confirmare-cancel {
            background: #f7efe3;
            color: #58406f;
            border: 1px solid #e5d8c6;
        }

        #confirmare-cancel:hover {
            background: #eee2d2;
        }
    `;

    document.head.appendChild(stil);

    // Cream fereastra modala.
    const dialog = document.createElement('dialog');

    dialog.id = 'dialog-deconectare';

    dialog.setAttribute(
        'aria-labelledby',
        'titlu-deconectare'
    );

    dialog.setAttribute(
        'aria-describedby',
        'mesaj-deconectare'
    );

    // Adaugam mesajul si butoanele de confirmare.
    dialog.innerHTML = `
        <h2 id="titlu-deconectare">
            Confirmare deconectare
        </h2>

        <p id="mesaj-deconectare">
            Ești sigur că dorești să te deconectezi?
        </p>

        <div class="actiuni-dialog">

            <button type="button" id="confirmare-da">
                Da
            </button>

            <button type="button"
                    id="confirmare-cancel"
                    autofocus>
                Cancel
            </button>

        </div>
    `;

    document.body.appendChild(dialog);

    const butonDa =
        dialog.querySelector('#confirmare-da');

    const butonCancel =
        dialog.querySelector('#confirmare-cancel');

    // Daca utilizatorul confirma, realizam deconectarea.
    butonDa.addEventListener('click', function() {

        dialog.close();

        deconecteazaUtilizator();
    });

    // Daca utilizatorul anuleaza, pastram sesiunea activa.
    butonCancel.addEventListener('click', function() {

        dialog.close();
    });

    // Eliminam fereastra si stilurile dupa inchidere.
    dialog.addEventListener('close', function() {

        dialog.remove();
        stil.remove();
    });

    // Afisam fereastra de confirmare.
    dialog.showModal();
}

// F7 - Deconectam utilizatorul autentificat.
async function deconecteazaUtilizator() {

    try {

        const raspuns = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (!raspuns.ok) {
            throw new Error('Deconectarea nu a reusit.');
        }

        // Eliminam preferintele temporare din browser.
        // F8 - Preferintele personale raman salvate in PostgreSQL.
        sessionStorage.removeItem('libriaPreferinte');

        // Revenim la catalog.
        window.location.href = '/';

    } catch (eroare) {

        alert('Deconectarea nu a putut fi realizată.');

        console.error(eroare);
    }
}

// F7/F8 - Afisam meniul utilizatorului autentificat.
function afiseazaMeniuUtilizator(
    utilizator,
    arePreferinte = false
) {

    meniuCont.replaceChildren();

    // Afisam numele utilizatorului conectat.
    const salut = document.createElement('span');

    salut.className = 'fw-semibold';
    salut.style.color = '#58406f';
    salut.textContent = 'Bună, ' + utilizator.name + '!';

    meniuCont.appendChild(salut);

    // F8 - Gestionam meniul cititorului in functie
    // de existenta preferintelor personale.
    if (utilizator.role === 'reader') {

        if (arePreferinte === true) {

            // Cititorul a completat deja chestionarul.
            // Ascundem accesul la completarea initiala.
            afiseazaButonDescopera(false);

            // Afisam accesul la profilul personal.
            const preferintePersonale = creeazaLinkNavigare(
                'Preferințele mele',
                '/preferinte-personale.html'
            );

            meniuCont.appendChild(preferintePersonale);

        } else if (arePreferinte === false) {

            // Cititorul nu are inca preferinte salvate.
            // Afisam butonul pentru completarea chestionarului.
            afiseazaButonDescopera(true);

            // Pe paginile fara butonul static,
            // cream un link catre chestionar.
            if (!butonDescopera) {

                const descopera = creeazaLinkNavigare(
                    'Descoperă cărți pentru tine',
                    '/preferinte.html'
                );

                meniuCont.appendChild(descopera);
            }

        } else {

            // Nu afisam optiuni incorecte daca API-ul
            // nu a putut verifica preferintele.
            afiseazaButonDescopera(false);

            const informare = document.createElement('span');

            informare.className = 'text-muted small';

            informare.textContent =
                'Preferințele nu pot fi verificate momentan.';

            meniuCont.appendChild(informare);
        }

    } else {

        // Administratorul poate utiliza chestionarul temporar.
        afiseazaButonDescopera(true);
    }

    // Cream butonul de deconectare.
    const butonDeconectare = document.createElement('button');

    butonDeconectare.type = 'button';
    butonDeconectare.className = 'btn';
    butonDeconectare.textContent = 'Deconectare';

    butonDeconectare.style.color = '#58406f';
    butonDeconectare.style.border = '1px solid #58406f';
    butonDeconectare.style.borderRadius = '10px';
    butonDeconectare.style.padding = '10px 16px';
    butonDeconectare.style.fontWeight = '600';

    // Solicitam confirmarea inainte de deconectare.
    butonDeconectare.addEventListener(
        'click',
        confirmaDeconectarea
    );

    meniuCont.appendChild(butonDeconectare);
}

// F7/F8 - Verificam sesiunea si preferintele personale.
async function incarcaMeniuCont() {

    if (!meniuCont) {
        return;
    }

    // Ascundem butonul pana la verificarea contului.
    afiseazaButonDescopera(false);

    try {

        const raspuns = await fetch('/api/auth/me', {
            cache: 'no-store'
        });

        // Daca utilizatorul nu este autentificat.
        if (raspuns.status === 401) {

            afiseazaMeniuVizitator();
            return;
        }

        if (!raspuns.ok) {
            throw new Error('Nu s-a putut verifica sesiunea.');
        }

        // Preluam datele utilizatorului autentificat.
        const rezultat = await raspuns.json();

        const utilizator = rezultat.utilizator;

        let arePreferinte = false;

        // F8 - Verificam preferintele numai pentru cititori.
        if (utilizator.role === 'reader') {

            try {

                const raspunsPreferinte = await fetch(
                    '/api/preferences',
                    {
                        cache: 'no-store'
                    }
                );

                if (!raspunsPreferinte.ok) {

                    throw new Error(
                        'Nu s-au putut verifica preferintele.'
                    );
                }

                const rezultatPreferinte =
                    await raspunsPreferinte.json();

                // Verificam daca exista preferinte in PostgreSQL.
                arePreferinte =
                    rezultatPreferinte.preferinte != null;

            } catch (eroare) {

                // Pastram accesul la deconectare chiar daca
                // verificarea preferintelor a esuat.
                arePreferinte = null;

                console.error(eroare);
            }
        }

        // Afisam meniul corespunzator situatiei utilizatorului.
        afiseazaMeniuUtilizator(
            utilizator,
            arePreferinte
        );

    } catch (eroare) {

        meniuCont.textContent =
            'Contul nu poate fi verificat momentan.';

        console.error(eroare);
    }
}

// Actualizam meniul la deschiderea paginii.
incarcaMeniuCont();
