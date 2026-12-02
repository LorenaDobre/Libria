
// F8 - Gestionarea completarii initiale a chestionarului.

'use strict';

const formularF8 = document.getElementById(
    'formular-preferinte'
);

const rezumatF8 = document.getElementById('rezumat');

let contCititorF8 = false;
let salvareInCursF8 = false;
let verificareFinalizataF8 = false;

// F8 - Verificam daca utilizatorul are deja preferinte salvate.
async function verificaAccesChestionarF8() {

    // Ascundem temporar formularul pana la verificarea contului.
    formularF8.classList.add('d-none');

    try {

        const raspunsCont = await fetch('/api/auth/me', {
            cache: 'no-store'
        });

        // Vizitatorii pot completa chestionarul temporar.
        if (raspunsCont.status === 401) {

            verificareFinalizataF8 = true;

            formularF8.classList.remove('d-none');

            return;
        }

        if (!raspunsCont.ok) {

            throw new Error(
                'Nu s-a putut verifica sesiunea.'
            );
        }

        const rezultatCont = await raspunsCont.json();

        // Administratorul poate utiliza chestionarul temporar.
        if (rezultatCont.utilizator.role !== 'reader') {

            verificareFinalizataF8 = true;

            formularF8.classList.remove('d-none');

            return;
        }

        contCititorF8 = true;

        // Verificam existenta preferintelor personale.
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

        const rezultat = await raspunsPreferinte.json();

        // Cititorul care are deja preferinte salvate
        // este directionat catre profilul personal.
        if (rezultat.preferinte) {

            window.location.replace(
                '/preferinte-personale.html'
            );

            return;
        }

        // Cititorul nou poate completa chestionarul.
        verificareFinalizataF8 = true;

        formularF8.classList.remove('d-none');

    } catch (eroare) {

        const mesaj = document.createElement('div');

        mesaj.className = 'alert alert-danger';
        mesaj.setAttribute('role', 'alert');

        mesaj.textContent =
            'Preferințele nu pot fi verificate momentan. ' +
            'Reîncarcă pagina și încearcă din nou.';

        formularF8.before(mesaj);

        console.error(eroare);
    }
}

// F8 - Salvam automat preferintele la confirmare.
formularF8.addEventListener('submit', async () => {

    // Preluam preferintele validate de functionalitatea F4.
    const preferinte = window.libriaPreferences;

    if (
        !verificareFinalizataF8 ||
        !contCititorF8 ||
        !preferinte ||
        rezumatF8.classList.contains('d-none') ||
        salvareInCursF8
    ) {
        return;
    }

    salvareInCursF8 = true;

    // Identificam butonul de confirmare din formular.
    const butonConfirmare = formularF8.querySelector(
        'button[type="submit"]'
    );

    if (butonConfirmare) {
        butonConfirmare.disabled = true;
    }

    // Ascundem accesul la recomandari pana la salvare.
    const linkRecomandari = rezumatF8.querySelector(
        'a[href="/recomandari.html"]'
    );

    if (linkRecomandari) {
        linkRecomandari.classList.add('d-none');
    }

    const mesaj = document.createElement('div');

    mesaj.className = 'alert alert-info mt-3';
    mesaj.setAttribute('role', 'status');

    mesaj.textContent = 'Se salvează preferințele...';

    rezumatF8.appendChild(mesaj);

    try {

        // Salvam preferintele asociate contului autentificat.
        const raspuns = await fetch('/api/preferences', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(preferinte)
        });

        // Daca preferintele exista deja, deschidem profilul.
        if (raspuns.status === 409) {

            sessionStorage.removeItem('libriaPreferinte');

            window.location.replace(
                '/preferinte-personale.html'
            );

            return;
        }

        const rezultat = await raspuns.json();

        if (!raspuns.ok) {

            throw new Error(
                rezultat.error ||
                'Preferințele nu au putut fi salvate.'
            );
        }

        // Preferintele sunt acum pastrate in PostgreSQL.
        // Nu mai avem nevoie de copia temporara din browser.
        sessionStorage.removeItem('libriaPreferinte');

        // Deschidem profilul personal de lectura.
        window.location.replace(
            '/preferinte-personale.html'
        );

    } catch (eroare) {

        mesaj.className = 'alert alert-danger mt-3';

        mesaj.textContent =
            'Preferințele nu au putut fi salvate. ' +
            'Apasă din nou butonul de confirmare.';

        console.error(eroare);

        salvareInCursF8 = false;

        if (butonConfirmare) {
            butonConfirmare.disabled = false;
        }
    }
});

// F8 - Verificam accesul la deschiderea chestionarului.
verificaAccesChestionarF8();
