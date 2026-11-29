
// F8/F13 - Gestionarea salvarii si actualizarii
// preferintelor personale ale cititorilor.

'use strict';

(function() {

    // Preluam functiile expuse de pagina preferinte.html.
    const chestionar = window.libriaChestionar;

    // F13 - Verificam daca pagina a fost deschisa
    // pentru modificarea preferintelor existente.
    const parametri = new URLSearchParams(
        window.location.search
    );

    const modEditare = parametri.get('editare') === '1';

    // Evitam verificarile simultane ale contului.
    let verificareInCurs = false;


    // Eliminam copia temporara a preferintelor din browser.
    function eliminaPreferinteTemporare() {

        try {

            sessionStorage.removeItem('libriaPreferinte');

        } catch (eroare) {

            console.warn(
                'Preferintele temporare nu au putut fi eliminate.',
                eroare
            );
        }

        window.libriaPreferences = null;
    }


    // F8/F13 - Salvam sau actualizam preferintele cititorului.
    async function confirmaPreferinte(preferinte, mod) {

        // Verificam modul de functionare primit.
        if (!['initial', 'editare'].includes(mod)) {

            throw new Error(
                'Operatia asupra preferintelor este invalida.'
            );
        }

        // F8 - POST pentru salvarea initiala.
        // F13 - PUT pentru actualizarea preferintelor existente.
        const metoda = mod === 'editare'
            ? 'PUT'
            : 'POST';

        const raspuns = await fetch('/api/preferences', {

            method: metoda,

            cache: 'no-store',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(preferinte)
        });

        // Verificam daca sesiunea utilizatorului a expirat.
        if (raspuns.status === 401) {

            throw new Error(
                'Sesiunea ta a expirat. Autentifică-te din nou.'
            );
        }

        // Numai cititorii pot salva sau actualiza preferinte.
        if (raspuns.status === 403) {

            throw new Error(
                'Această operație este disponibilă doar cititorilor autentificați.'
            );
        }

        // F8 - Daca preferintele exista deja,
        // deschidem profilul personal fara sa le suprascriem.
        if (mod === 'initial' && raspuns.status === 409) {

            eliminaPreferinteTemporare();

            window.location.replace(
                '/preferinte-personale.html'
            );

            return;
        }

        // Preluam rezultatul transmis de server.
        const rezultat = await raspuns.json();

        // Tratam eventualele erori de validare sau salvare.
        if (!raspuns.ok) {

            throw new Error(

                rezultat.error ||

                (
                    mod === 'editare'
                        ? 'Preferințele nu au putut fi actualizate.'
                        : 'Preferințele nu au putut fi salvate.'
                )
            );
        }

        // Verificam daca serverul a returnat preferintele salvate.
        if (!rezultat.preferinte) {

            throw new Error(
                'Serverul nu a confirmat salvarea preferințelor.'
            );
        }

        // Preferintele sunt acum pastrate in PostgreSQL.
        // Nu mai avem nevoie de copia temporara din browser.
        eliminaPreferinteTemporare();

        // F13 - Dupa actualizarea preferintelor,
        // deschidem automat pagina de recomandari.
        if (mod === 'editare') {

            // Pagina va prelua noile preferinte din baza de date,
            // va recalcula scorurile de compatibilitate
            // si va genera un nou clasament.
            //
            // F11 - Se aplica si adaptarile bazate pe evaluari.
            // F12 - Noul set de recomandari va fi salvat in istoric.
            window.location.replace(
                '/recomandari.html?salvate=1'
            );

            return;
        }

        // F8 - Dupa prima salvare, deschidem profilul personal.
        window.location.replace(
            '/preferinte-personale.html'
        );
    }


    // F8/F13 - Verificam accesul si stabilim modul chestionarului.
    async function verificaAccesChestionar() {

        if (verificareInCurs) {

            return;
        }

        verificareInCurs = true;

        chestionar.afiseazaIncarcare();

        try {

            // F7 - Verificam sesiunea utilizatorului.
            const raspunsCont = await fetch('/api/auth/me', {

                cache: 'no-store'
            });

            // Vizitatorul nu este autentificat.
            if (raspunsCont.status === 401) {

                // F13 - Editarea necesita autentificare.
                if (modEditare) {

                    window.location.replace(
                        '/autentificare.html'
                    );

                    return;
                }

                // F4/F5 - Vizitatorul poate completa
                // chestionarul temporar.
                await chestionar.initializeaza({

                    mod: 'temporar'
                });

                return;
            }

            if (!raspunsCont.ok) {

                throw new Error(
                    'Nu s-a putut verifica sesiunea utilizatorului.'
                );
            }

            const rezultatCont = await raspunsCont.json();

            const utilizator = rezultatCont.utilizator;

            if (!utilizator) {

                throw new Error(
                    'Datele contului nu au putut fi identificate.'
                );
            }

            // Administratorul poate utiliza chestionarul temporar,
            // dar nu poate modifica preferinte personale.
            if (utilizator.role === 'admin') {

                if (modEditare) {

                    chestionar.afiseazaEroareInitializare(

                        'Modificarea preferințelor este disponibilă doar cititorilor autentificați.',

                        false
                    );

                    return;
                }

                await chestionar.initializeaza({

                    mod: 'temporar'
                });

                return;
            }

            // Verificam daca utilizatorul are rolul de cititor.
            if (utilizator.role !== 'reader') {

                chestionar.afiseazaEroareInitializare(

                    'Contul nu are permisiunea necesară pentru această operație.',

                    false
                );

                return;
            }

            // F8/F13 - Preluam preferintele asociate cititorului.
            const raspunsPreferinte = await fetch(

                '/api/preferences',

                {
                    cache: 'no-store'
                }
            );

            // Verificam daca sesiunea a expirat intre cereri.
            if (raspunsPreferinte.status === 401) {

                window.location.replace(
                    '/autentificare.html'
                );

                return;
            }

            if (raspunsPreferinte.status === 403) {

                chestionar.afiseazaEroareInitializare(

                    'Preferințele personale sunt disponibile doar cititorilor.',

                    false
                );

                return;
            }

            if (!raspunsPreferinte.ok) {

                throw new Error(
                    'Preferințele personale nu au putut fi încărcate.'
                );
            }

            const rezultatPreferinte =
                await raspunsPreferinte.json();

            const preferinteSalvate =
                rezultatPreferinte.preferinte;


            // F13 - Cititorul doreste sa modifice
            // preferintele existente.
            if (modEditare) {

                // Daca nu exista preferinte salvate,
                // deschidem chestionarul pentru completarea initiala.
                if (!preferinteSalvate) {

                    window.location.replace(
                        '/preferinte.html'
                    );

                    return;
                }

                // Initializam chestionarul in modul de editare.
                // Transmitem preferintele existente pentru precompletare.
                await chestionar.initializeaza({

                    mod: 'editare',

                    preferinte: preferinteSalvate,

                    // La confirmare folosim metoda PUT.
                    laConfirmare: preferinte =>
                        confirmaPreferinte(
                            preferinte,
                            'editare'
                        )
                });

                return;
            }


            // F8 - Cititorul are deja preferinte salvate,
            // dar nu a solicitat modificarea acestora.
            if (preferinteSalvate) {

                window.location.replace(
                    '/preferinte-personale.html'
                );

                return;
            }


            // F8 - Cititorul completeaza pentru prima data
            // chestionarul de preferinte.
            await chestionar.initializeaza({

                mod: 'initial',

                // La confirmare folosim metoda POST.
                laConfirmare: preferinte =>
                    confirmaPreferinte(
                        preferinte,
                        'initial'
                    )
            });

        } catch (eroare) {

            console.error(
                'Eroare la initializarea chestionarului:',
                eroare
            );

            chestionar.afiseazaEroareInitializare(

                eroare.message ||

                'Chestionarul nu poate fi încărcat momentan.',

                true
            );

        } finally {

            verificareInCurs = false;
        }
    }


    // F8/F13 - Permitem reincarcarea chestionarului
    // daca apare o eroare de conexiune.
    const butonReincarcare = document.getElementById(
        'buton-reincarcare'
    );

    butonReincarcare.addEventListener(
        'click',
        verificaAccesChestionar
    );


    // F8/F13 - Verificam accesul la deschiderea paginii.
    verificaAccesChestionar();

})();
