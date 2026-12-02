
// Selectam zona dedicata contului utilizatorului.
const meniuCont = document.getElementById('meniu-cont');

// F8 - Selectam butonul pentru accesarea chestionarului.
const butonDescopera = document.getElementById('buton-descopera');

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

// F7 - Afisam meniul pentru vizitatorii neautentificati.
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

// F7/F9 - Cream o fereastra de confirmare reutilizabila.
// Aceasta este folosita pentru deconectare si eliminarea cartilor.
function afiseazaDialogConfirmare(titlu, mesaj) {

    return new Promise(resolve => {

        // Evitam deschiderea mai multor ferestre simultan.
        if (document.getElementById('dialog-confirmare')) {

            resolve(false);
            return;
        }

        // Definim stilurile ferestrei de confirmare.
        const stil = document.createElement('style');

        stil.textContent = `
            #dialog-confirmare {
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

            #dialog-confirmare::backdrop {
                background: rgba(48, 37, 60, 0.45);
                backdrop-filter: blur(3px);
            }

            #dialog-confirmare h2 {
                color: #58406f;
                font-size: 23px;
                font-weight: 700;
                margin-bottom: 16px;
            }

            #dialog-confirmare p {
                font-size: 16px;
                margin-bottom: 26px;
            }

            #dialog-confirmare .actiuni-dialog {
                display: flex;
                justify-content: center;
                flex-wrap: wrap;
                gap: 12px;
            }

            #dialog-confirmare button {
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

        dialog.id = 'dialog-confirmare';

        dialog.setAttribute(
            'aria-labelledby',
            'titlu-confirmare'
        );

        dialog.setAttribute(
            'aria-describedby',
            'mesaj-confirmare'
        );

        // Construim structura ferestrei.
        dialog.innerHTML = `
            <h2 id="titlu-confirmare"></h2>

            <p id="mesaj-confirmare"></p>

            <div class="actiuni-dialog">

                <button type="button"
                        id="confirmare-da">
                    Da
                </button>

                <button type="button"
                        id="confirmare-cancel"
                        autofocus>
                    Cancel
                </button>

            </div>
        `;

        // Introducem titlul si mesajul in siguranta.
        dialog.querySelector(
            '#titlu-confirmare'
        ).textContent = titlu;

        dialog.querySelector(
            '#mesaj-confirmare'
        ).textContent = mesaj;

        document.body.appendChild(dialog);

        const butonDa = dialog.querySelector(
            '#confirmare-da'
        );

        const butonCancel = dialog.querySelector(
            '#confirmare-cancel'
        );

        // Utilizatorul confirma operatia.
        butonDa.addEventListener('click', () => {

            dialog.close('da');
        });

        // Utilizatorul anuleaza operatia.
        butonCancel.addEventListener('click', () => {

            dialog.close('cancel');
        });

        // Permitem anularea operatiei prin tasta Escape.
        dialog.addEventListener('cancel', event => {

            event.preventDefault();

            dialog.close('cancel');
        });

        // Returnam rezultatul si eliminam fereastra.
        dialog.addEventListener('close', () => {

            const confirmat =
                dialog.returnValue === 'da';

            dialog.remove();

            stil.remove();

            resolve(confirmat);
        });

        // Afisam fereastra modala.
        dialog.showModal();
    });
}

// F7 - Solicitam confirmarea deconectarii.
async function confirmaDeconectarea() {

    const confirmare = await afiseazaDialogConfirmare(
        'Confirmare deconectare',
        'Ești sigur că dorești să te deconectezi?'
    );

    // Realizam deconectarea numai daca utilizatorul confirma.
    if (confirmare) {

        await deconecteazaUtilizator();
    }
}

// F9 - Solicitam confirmarea eliminarii unei carti.
function confirmaEliminareCarte(mesaj) {

    return afiseazaDialogConfirmare(
        'Confirmare eliminare',
        mesaj
    );
}

// F7 - Deconectam utilizatorul autentificat.
async function deconecteazaUtilizator() {

    try {

        const raspuns = await fetch('/api/auth/logout', {

            method: 'POST'
        });

        if (!raspuns.ok) {

            throw new Error(
                'Deconectarea nu a reusit.'
            );
        }

        // Eliminam preferintele temporare din browser.
        // Preferintele personale raman salvate in PostgreSQL.
        sessionStorage.removeItem('libriaPreferinte');

        // Revenim la catalog.
        window.location.href = '/';

    } catch (eroare) {

        alert('Deconectarea nu a putut fi realizată.');

        console.error(eroare);
    }
}

// F7/F8/F9/F12/F14 - Afisam meniul utilizatorului autentificat.
function afiseazaMeniuUtilizator(
    utilizator,
    arePreferinte = false
) {

    meniuCont.replaceChildren();

    // Afisam numele utilizatorului conectat.
    const salut = document.createElement('span');

    salut.className = 'fw-semibold';
    salut.style.color = '#58406f';

    salut.textContent =
        'Bună, ' + utilizator.name + '!';

    meniuCont.appendChild(salut);

    // Verificam daca utilizatorul are rolul de cititor.
    if (utilizator.role === 'reader') {

        // F8 - Cititorul are deja preferinte salvate.
        if (arePreferinte === true) {

            // Ascundem accesul la completarea initiala.
            afiseazaButonDescopera(false);

            // Afisam accesul la preferintele personale.
            const preferintePersonale = creeazaLinkNavigare(
                'Preferințele mele',
                '/preferinte-personale.html'
            );

            meniuCont.appendChild(preferintePersonale);

        } else if (arePreferinte === false) {

            // Cititorul nu are inca preferinte salvate.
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

            // Tratam cazul in care preferintele
            // nu au putut fi verificate.
            afiseazaButonDescopera(false);

            const informare =
                document.createElement('span');

            informare.className = 'text-muted small';

            informare.textContent =
                'Preferințele nu pot fi verificate momentan.';

            meniuCont.appendChild(informare);
        }

        // F9 - Afisam biblioteca personala pentru orice cititor.
        // Accesul nu depinde de completarea chestionarului.
        const bibliotecaPersonala = creeazaLinkNavigare(
            'Biblioteca mea',
            '/biblioteca-personala.html'
        );

        meniuCont.appendChild(bibliotecaPersonala);

        // F12 - Istoricul este disponibil numai cititorilor autentificati.
        // Administratorul nu are acces la istoricul recomandarilor.
        const istoricRecomandari = creeazaLinkNavigare(
            'Istoricul recomandărilor',
            '/istoric-recomandari.html'
        );

        meniuCont.appendChild(istoricRecomandari);

    } else {

        // Administratorul poate utiliza chestionarul temporar.
        afiseazaButonDescopera(true);

        // F14 - Afisam administrarea catalogului numai Administratorului.
        if (utilizator.role === 'admin') {

            const administrareCatalog = creeazaLinkNavigare(
                'Administrare catalog',
                '/administrare-catalog.html',
                true
            );

            meniuCont.appendChild(administrareCatalog);
        }
    }

    // F7 - Cream butonul de deconectare.
    const butonDeconectare =
        document.createElement('button');

    butonDeconectare.type = 'button';

    butonDeconectare.className = 'btn';

    butonDeconectare.textContent = 'Deconectare';

    butonDeconectare.style.color = '#58406f';

    butonDeconectare.style.border =
        '1px solid #58406f';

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

    // Verificam daca pagina contine meniul utilizatorului.
    if (!meniuCont) {

        return;
    }

    // Ascundem butonul pana la verificarea contului.
    afiseazaButonDescopera(false);

    try {

        const raspuns = await fetch('/api/auth/me', {

            cache: 'no-store'
        });

        // Utilizatorul nu este autentificat.
        if (raspuns.status === 401) {

            afiseazaMeniuVizitator();

            return;
        }

        if (!raspuns.ok) {

            throw new Error(
                'Nu s-a putut verifica sesiunea.'
            );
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

                // Pastram accesul la biblioteca si deconectare
                // chiar daca verificarea preferintelor a esuat.
                arePreferinte = null;

                console.error(eroare);
            }
        }

        // Afisam meniul corespunzator utilizatorului.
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
