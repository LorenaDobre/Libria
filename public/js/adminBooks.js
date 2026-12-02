
// F14 - Gestionarea interfetei de administrare a catalogului.

'use strict';

(function() {

    // Identificam elementele paginii de administrare.
    const continut = document.getElementById('continut-admin');

    const incarcare = document.getElementById(
        'incarcare-administrare'
    );

    const mesajAdministrare = document.getElementById(
        'mesaj-administrare'
    );

    const mesajFormular = document.getElementById(
        'mesaj-formular'
    );

    const listaCarti = document.getElementById(
        'lista-carti-admin'
    );

    const listaGoala = document.getElementById('lista-goala');

    const cautare = document.getElementById('cautare-carti');

    const filtruStare = document.getElementById('filtru-stare');

    const panouFormular = document.getElementById(
        'panou-formular'
    );

    const formular = document.getElementById('formular-carte');

    const titluFormular = document.getElementById(
        'titlu-formular'
    );

    const butonAdauga = document.getElementById(
        'buton-adauga-carte'
    );

    const butonAnuleaza = document.getElementById(
        'buton-anuleaza'
    );

    const butonSalveaza = document.getElementById(
        'buton-salveaza'
    );

    const optiuniGenuri = document.getElementById(
        'optiuni-genuri'
    );

    const optiuniTeme = document.getElementById(
        'optiuni-teme'
    );

    const dialogEliminare = document.getElementById(
        'dialog-eliminare'
    );

    const mesajDialog = document.getElementById(
        'mesaj-dialog-eliminare'
    );

    // Retinem datele incarcate de la server.
    let carti = [];
    let genuri = [];
    let teme = [];

    // Retinem starea interfetei.
    let operatieInCurs = false;
    let accesPermis = false;
    let listaDisponibila = false;

    // F14 - Construim elementele HTML in siguranta.
    // Folosim textContent pentru a evita interpretarea
    // informatiilor din baza de date drept cod HTML.
    function creeazaElement(tag, clase, text) {

        const element = document.createElement(tag);

        if (clase) {
            element.className = clase;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    // F14 - Afisam mesajele de succes, eroare sau informare.
    function afiseazaMesaj(element, tip, text) {

        element.className = `alert alert-${tip}`;

        element.textContent = text;

        element.classList.remove('d-none');
    }

    // Ascundem un mesaj care nu mai este necesar.
    function ascundeMesaj(element) {

        element.classList.add('d-none');

        element.textContent = '';
    }

    // F14 - Gestionam pierderea accesului la administrare.
    function restrictioneazaAccesul(status) {

        accesPermis = false;

        listaDisponibila = false;

        continut.classList.add('d-none');

        incarcare.classList.add('d-none');

        // Daca sesiunea a expirat, deschidem autentificarea.
        if (status === 401) {

            window.location.replace('/autentificare.html');

            return;
        }

        // Cititorii nu pot administra catalogul.
        afiseazaMesaj(
            mesajAdministrare,
            'danger',
            'Accesul la administrarea catalogului este permis ' +
            'numai Administratorului.'
        );
    }

    // F14 - Functie comuna pentru cererile catre server.
    async function cerereAPI(url, optiuni = {}) {

        const raspuns = await fetch(url, {
            ...optiuni,
            cache: 'no-store'
        });

        // Verificam daca utilizatorul mai are acces.
        if (
            raspuns.status === 401 ||
            raspuns.status === 403
        ) {

            restrictioneazaAccesul(raspuns.status);

            throw new Error(
                'Accesul la administrare nu mai este disponibil.'
            );
        }

        const rezultat = await raspuns.json().catch(() => null);

        // Preluam mesajele de validare returnate de backend.
        if (!raspuns.ok) {

            throw new Error(
                rezultat?.error ||
                'Operatia nu a putut fi efectuata.'
            );
        }

        if (rezultat === null) {

            throw new Error(
                'Serverul a returnat un raspuns invalid.'
            );
        }

        return rezultat;
    }

    // Verificam daca formularul este deschis.
    function formularDeschis() {

        return !panouFormular.classList.contains('d-none');
    }

    // F14 - Blocam temporar actiunile in timpul operatiilor.
    // Astfel evitam trimiterea repetata a cererilor.
    function actualizeazaButoane() {

        const blocat =
            operatieInCurs ||
            !accesPermis ||
            !listaDisponibila;

        butonAdauga.disabled =
            blocat || formularDeschis();

        // Dezactivam actiunile asupra altor carti
        // cat timp formularul curent este deschis.
        listaCarti.querySelectorAll('button').forEach(buton => {

            buton.disabled =
                blocat || formularDeschis();
        });

        // Blocam formularul in timpul salvarii.
        Array.from(formular.elements).forEach(element => {

            element.disabled = blocat;
        });
    }

    // F14 - Actualizam statisticile catalogului.
    function actualizeazaStatistici() {

        const active = carti.filter(
            carte => carte.is_active === true
        ).length;

        const inactive = carti.length - active;

        document.getElementById('total-carti')
            .textContent = carti.length;

        document.getElementById('total-active')
            .textContent = active;

        document.getElementById('total-inactive')
            .textContent = inactive;
    }

    // F14 - Normalizam textul pentru cautare.
    // Cautarea nu tine cont de majuscule sau diacritice.
    function normalizeazaText(text) {

        return String(text || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('ro-RO')
            .trim();
    }

    // F14 - Aplicam simultan cautarea si filtrul de stare.
    function filtreazaCartiAdministrare() {

        const textCautat = normalizeazaText(cautare.value);

        const stare = filtruStare.value;

        return carti.filter(carte => {

            const titlu = normalizeazaText(carte.title);

            const autor = normalizeazaText(carte.author);

            const corespundeCautarii =
                titlu.includes(textCautat) ||
                autor.includes(textCautat);

            const corespundeStarii =
                stare === 'toate' ||
                (stare === 'active' && carte.is_active) ||
                (stare === 'inactive' && !carte.is_active);

            return corespundeCautarii &&
                corespundeStarii;
        });
    }

    // F14 - Construim un element pentru coperta indisponibila.
    function creeazaCopertaIndisponibila() {

        return creeazaElement(
            'div',
            'coperta-admin coperta-indisponibila',
            'Copertă indisponibilă'
        );
    }

    // F14 - Construim coperta unei carti.
    function creeazaCoperta(carte) {

        // Daca nu exista o adresa, afisam un element alternativ.
        if (!carte.cover_url) {

            return creeazaCopertaIndisponibila();
        }

        // Acceptam numai adrese HTTP si HTTPS.
        try {

            const url = new URL(carte.cover_url);

            if (
                url.protocol !== 'http:' &&
                url.protocol !== 'https:'
            ) {

                return creeazaCopertaIndisponibila();
            }

        } catch (eroare) {

            return creeazaCopertaIndisponibila();
        }

        const imagine = creeazaElement(
            'img',
            'coperta-admin'
        );

        imagine.alt = `Coperta cărții ${carte.title}`;

        imagine.referrerPolicy = 'no-referrer';

        // Daca imaginea nu poate fi incarcata,
        // afisam automat coperta alternativa.
        imagine.addEventListener('error', () => {

            imagine.replaceWith(
                creeazaCopertaIndisponibila()
            );

        }, { once: true });

        imagine.src = carte.cover_url;

        return imagine;
    }

    // F14 - Construim cardul unei carti din catalog.
    function creeazaCardCarte(carte) {

        const card = creeazaElement(
            'article',
            'card-carte-admin'
        );

        if (!carte.is_active) {

            card.classList.add('card-carte-inactiva');
        }

        // Adaugam coperta.
        card.appendChild(creeazaCoperta(carte));

        // Construim sectiunea cu informatiile cartii.
        const informatii = creeazaElement(
            'div',
            'informatii-carte-admin'
        );

        // Afisam starea cartii.
        const stare = creeazaElement(
            'span',
            carte.is_active
                ? 'stare-carte stare-activa'
                : 'stare-carte stare-inactiva',
            carte.is_active
                ? 'Activă'
                : 'Eliminată'
        );

        informatii.appendChild(stare);

        // Afisam titlul si autorul.
        informatii.appendChild(
            creeazaElement(
                'h3',
                'titlu-carte-admin',
                carte.title
            )
        );

        informatii.appendChild(
            creeazaElement(
                'p',
                'autor-carte-admin',
                carte.author
            )
        );

        // Afisam genurile literare.
        informatii.appendChild(
            creeazaElement(
                'p',
                'detalii-carte-admin',
                `Genuri: ${carte.genres || 'Nespecificat'}`
            )
        );

        // Afisam temele literare.
        informatii.appendChild(
            creeazaElement(
                'p',
                'detalii-carte-admin',
                `Teme: ${carte.themes || 'Nespecificat'}`
            )
        );

        // Afisam anul aparitiei si numarul de pagini.
        informatii.appendChild(
            creeazaElement(
                'p',
                'detalii-carte-admin',
                `Anul apariției: ${carte.publication_year ?? '—'}` +
                ` | Pagini: ${carte.pages ?? '—'}`
            )
        );

        card.appendChild(informatii);

        // Construim sectiunea cu actiunile Administratorului.
        const actiuni = creeazaElement(
            'div',
            'actiuni-carte-admin'
        );

        if (carte.is_active) {

            // Buton pentru consultarea paginii publice.
            const linkDetalii = creeazaElement(
                'a',
                'btn btn-libria-outline',
                'Vezi detalii'
            );

            linkDetalii.href =
                `/book.html?id=${encodeURIComponent(carte.id)}`;

            actiuni.appendChild(linkDetalii);

            // Buton pentru modificarea cartii.
            const butonModifica = creeazaElement(
                'button',
                'btn btn-libria-outline',
                'Modifică'
            );

            butonModifica.type = 'button';

            butonModifica.addEventListener('click', () => {

                deschideFormularModificare(carte.id);
            });

            actiuni.appendChild(butonModifica);

            // Buton pentru eliminarea logica.
            const butonElimina = creeazaElement(
                'button',
                'btn btn-eliminare',
                'Elimină'
            );

            butonElimina.type = 'button';

            butonElimina.addEventListener('click', () => {

                eliminaCarte(carte);
            });

            actiuni.appendChild(butonElimina);

        } else {

            // Cartile eliminate raman vizibile Administratorului,
            // dar nu mai pot fi modificate.
            actiuni.appendChild(
                creeazaElement(
                    'span',
                    'text-ajutator',
                    'Indisponibilă în catalogul public'
                )
            );
        }

        card.appendChild(actiuni);

        return card;
    }

    // F14 - Afisam lista cartilor care corespund filtrelor.
    function afiseazaCarti() {

        const cartiFiltrate = filtreazaCartiAdministrare();

        listaCarti.replaceChildren();

        document.getElementById('numar-rezultate')
            .textContent =
            `${cartiFiltrate.length} din ${carti.length} cărți`;

        listaGoala.classList.toggle(
            'd-none',
            cartiFiltrate.length !== 0
        );

        for (const carte of cartiFiltrate) {

            listaCarti.appendChild(
                creeazaCardCarte(carte)
            );
        }

        actualizeazaButoane();
    }

    // F14 - Incarcam lista actualizata a cartilor.
    async function incarcaCarti() {

        listaDisponibila = false;

        actualizeazaButoane();

        const rezultat = await cerereAPI('/api/admin/books');

        if (!Array.isArray(rezultat.carti)) {

            throw new Error(
                'Lista cartilor primita de la server este invalida.'
            );
        }

        carti = rezultat.carti;

        listaDisponibila = true;

        actualizeazaStatistici();

        afiseazaCarti();
    }

    // F14 - Construim optiunile pentru genuri si teme.
    function creeazaOptiuni(container, optiuni, prefix) {

        container.replaceChildren();

        for (const optiune of optiuni) {

            const grup = creeazaElement(
                'div',
                'form-check'
            );

            const input = creeazaElement(
                'input',
                'form-check-input'
            );

            input.type = 'checkbox';

            input.id = `${prefix}-${optiune.id}`;

            input.name = prefix;

            input.value = String(optiune.id);

            const label = creeazaElement(
                'label',
                'form-check-label',
                optiune.name
            );

            label.htmlFor = input.id;

            grup.appendChild(input);

            grup.appendChild(label);

            container.appendChild(grup);
        }
    }

    // F14 - Preluam ID-urile optiunilor selectate.
    function preiaOptiuniSelectate(container) {

        return Array.from(
            container.querySelectorAll(
                'input[type="checkbox"]:checked'
            )
        ).map(input => Number(input.value));
    }

    // F14 - Preselectam genurile si temele unei carti.
    function selecteazaOptiuni(container, valori) {

        const idSelectate = new Set(
            (valori || []).map(Number)
        );

        container.querySelectorAll(
            'input[type="checkbox"]'
        ).forEach(input => {

            input.checked = idSelectate.has(
                Number(input.value)
            );
        });
    }

    // F14 - Resetam formularul de administrare.
    function reseteazaFormular() {

        formular.reset();

        document.getElementById('carte-id').value = '';

        selecteazaOptiuni(optiuniGenuri, []);

        selecteazaOptiuni(optiuniTeme, []);

        ascundeMesaj(mesajFormular);
    }

    // F14 - Afisam formularul si deplasam pagina catre acesta.
    function afiseazaFormular() {

        panouFormular.classList.remove('d-none');

        actualizeazaButoane();

        panouFormular.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

        document.getElementById('carte-titlu').focus({
            preventScroll: true
        });
    }

    // F14 - Inchidem formularul fara alte modificari.
    function inchideFormular() {

        reseteazaFormular();

        panouFormular.classList.add('d-none');

        actualizeazaButoane();
    }

    // F14 - Deschidem formularul pentru adaugarea unei carti.
    function deschideFormularAdaugare() {

        if (
            operatieInCurs ||
            !accesPermis ||
            !listaDisponibila ||
            formularDeschis()
        ) {
            return;
        }

        ascundeMesaj(mesajAdministrare);

        reseteazaFormular();

        titluFormular.textContent = 'Adaugă o carte';

        butonSalveaza.textContent = 'Adaugă cartea';

        afiseazaFormular();
    }

    // F14 - Deschidem formularul pentru modificarea unei carti.
    async function deschideFormularModificare(id) {

        if (
            operatieInCurs ||
            !accesPermis ||
            !listaDisponibila ||
            formularDeschis()
        ) {
            return;
        }

        operatieInCurs = true;

        actualizeazaButoane();

        ascundeMesaj(mesajAdministrare);

        try {

            // Preluam datele actuale direct de la server.
            const rezultat = await cerereAPI(
                `/api/admin/books/${id}`
            );

            const carte = rezultat.carte;

            // Nu permitem modificarea cartilor inactive.
            if (!carte || !carte.is_active) {

                throw new Error(
                    'Cartea nu mai este disponibilă pentru modificare.'
                );
            }

            reseteazaFormular();

            // Retinem ID-ul cartii modificate.
            document.getElementById('carte-id').value =
                carte.id;

            // Precompletam informatiile existente.
            document.getElementById('carte-titlu').value =
                carte.title || '';

            document.getElementById('carte-autor').value =
                carte.author || '';

            document.getElementById('carte-descriere').value =
                carte.description || '';

            document.getElementById('carte-an').value =
                carte.publication_year ?? '';

            document.getElementById('carte-pagini').value =
                carte.pages ?? '';

            document.getElementById('carte-coperta').value =
                carte.cover_url || '';

            document.getElementById('carte-isbn').value =
                carte.isbn13 || '';

            // Preselectam genurile si temele asociate.
            selecteazaOptiuni(
                optiuniGenuri,
                carte.genre_ids
            );

            selecteazaOptiuni(
                optiuniTeme,
                carte.theme_ids
            );

            // Adaptam textele formularului pentru modificare.
            titluFormular.textContent =
                'Modifică informațiile cărții';

            butonSalveaza.textContent =
                'Salvează modificările';

            operatieInCurs = false;

            afiseazaFormular();

        } catch (eroare) {

            if (accesPermis) {

                afiseazaMesaj(
                    mesajAdministrare,
                    'danger',
                    eroare.message
                );
            }

            console.error(eroare);

        } finally {

            operatieInCurs = false;

            actualizeazaButoane();
        }
    }

    // F14 - Preluam informatiile introduse in formular.
    function preiaDateFormular() {

        return {

            title: document.getElementById(
                'carte-titlu'
            ).value.trim(),

            author: document.getElementById(
                'carte-autor'
            ).value.trim(),

            description: document.getElementById(
                'carte-descriere'
            ).value.trim(),

            publication_year: Number(
                document.getElementById('carte-an').value
            ),

            pages: Number(
                document.getElementById('carte-pagini').value
            ),

            cover_url: document.getElementById(
                'carte-coperta'
            ).value.trim(),

            isbn13: document.getElementById(
                'carte-isbn'
            ).value.trim(),

            genre_ids: preiaOptiuniSelectate(
                optiuniGenuri
            ),

            theme_ids: preiaOptiuniSelectate(
                optiuniTeme
            )
        };
    }

    // F14 - Validam suplimentar informatiile in interfata.
    // Backend-ul va verifica independent toate datele primite.
    function valideazaFormular(carte) {

        if (
            !carte.title ||
            !carte.author ||
            !carte.description
        ) {

            return 'Completează toate câmpurile obligatorii.';
        }

        if (
            !Number.isInteger(carte.publication_year) ||
            carte.publication_year <= 0 ||
            carte.publication_year > 2147483647
        ) {

            return 'Introdu un an al apariției valid.';
        }

        if (
            !Number.isInteger(carte.pages) ||
            carte.pages <= 0 ||
            carte.pages > 2147483647
        ) {

            return 'Introdu un număr de pagini valid.';
        }

        if (carte.genre_ids.length === 0) {

            return 'Selectează cel puțin un gen literar.';
        }

        if (carte.theme_ids.length === 0) {

            return 'Selectează cel puțin o temă literară.';
        }

        if (carte.cover_url) {

            try {

                const url = new URL(carte.cover_url);

                if (
                    url.protocol !== 'http:' &&
                    url.protocol !== 'https:'
                ) {

                    return 'Adresa copertei trebuie să utilizeze HTTP sau HTTPS.';
                }

            } catch (eroare) {

                return 'Introdu o adresă URL validă pentru copertă.';
            }
        }

        if (
            carte.isbn13 &&
            !/^\d{13}$/.test(carte.isbn13)
        ) {

            return 'ISBN-ul trebuie să conțină exact 13 cifre.';
        }

        return null;
    }

    // F14 - Actualizam lista dupa o operatie reusita.
    async function actualizeazaDupaOperatie(mesajSucces) {

        try {

            await incarcaCarti();

            afiseazaMesaj(
                mesajAdministrare,
                'success',
                mesajSucces
            );

        } catch (eroare) {

            // Operatia a fost salvata, chiar daca lista
            // nu a putut fi reincarcata.
            if (accesPermis) {

                afiseazaMesaj(
                    mesajAdministrare,
                    'warning',
                    mesajSucces +
                    ' Lista nu a putut fi actualizată. ' +
                    'Reîncarcă pagina.'
                );
            }

            console.error(eroare);
        }

        mesajAdministrare.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    }

    // F14 - Salvam o carte noua sau modificarile unei carti.
    formular.addEventListener('submit', async eveniment => {

        // Impiedicam reincarcarea implicita a paginii.
        eveniment.preventDefault();

        if (
            operatieInCurs ||
            !accesPermis ||
            !listaDisponibila ||
            !formularDeschis()
        ) {
            return;
        }

        ascundeMesaj(mesajFormular);

        ascundeMesaj(mesajAdministrare);

        // Verificam validarea HTML.
        if (!formular.reportValidity()) {

            return;
        }

        const carte = preiaDateFormular();

        const eroareValidare = valideazaFormular(carte);

        if (eroareValidare) {

            afiseazaMesaj(
                mesajFormular,
                'danger',
                eroareValidare
            );

            mesajFormular.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });

            return;
        }

        // Daca exista un ID, efectuam modificarea.
        const id = document.getElementById('carte-id').value;

        const modEditare = id !== '';

        const url = modEditare
            ? `/api/admin/books/${id}`
            : '/api/admin/books';

        const metoda = modEditare
            ? 'PUT'
            : 'POST';

        const textInitial = butonSalveaza.textContent;

        operatieInCurs = true;

        actualizeazaButoane();

        butonSalveaza.textContent = 'Se salvează...';

        try {

            // Transmitem datele validate catre backend.
            await cerereAPI(url, {

                method: metoda,

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(carte)
            });

            // Inchidem formularul dupa salvarea cu succes.
            inchideFormular();

            // Resetam filtrele pentru a afisa catalogul actualizat.
            cautare.value = '';

            filtruStare.value = 'toate';

            const mesajSucces = modEditare
                ? 'Informațiile cărții au fost actualizate cu succes.'
                : 'Cartea a fost adăugată cu succes în catalog.';

            await actualizeazaDupaOperatie(mesajSucces);

        } catch (eroare) {

            // Pastram datele introduse daca salvarea esueaza.
            if (accesPermis) {

                afiseazaMesaj(
                    mesajFormular,
                    'danger',
                    eroare.message
                );

                mesajFormular.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
            }

            console.error(eroare);

        } finally {

            operatieInCurs = false;

            butonSalveaza.textContent = textInitial;

            actualizeazaButoane();
        }
    });

    // F14 - Afisam dialogul de confirmare a eliminarii.
    function confirmaEliminarea(carte) {

        return new Promise(resolve => {

            mesajDialog.textContent =
                `Sigur dorești să elimini cartea „${carte.title}” ` +
                'din catalogul Libria?';

            // Resetam raspunsul anterior al dialogului.
            dialogEliminare.returnValue = 'anulare';

            dialogEliminare.addEventListener(
                'close',
                () => {

                    resolve(
                        dialogEliminare.returnValue === 'confirmare'
                    );

                },
                { once: true }
            );

            dialogEliminare.showModal();
        });
    }

    // F14 - Eliminam logic o carte din catalog.
    async function eliminaCarte(carte) {

        if (
            operatieInCurs ||
            !accesPermis ||
            !listaDisponibila ||
            formularDeschis() ||
            !carte.is_active
        ) {
            return;
        }

        operatieInCurs = true;

        actualizeazaButoane();

        try {

            // Solicitam confirmarea Administratorului.
            const confirmat = await confirmaEliminarea(carte);

            // Anularea nu produce modificari in baza de date.
            if (!confirmat) {

                return;
            }

            ascundeMesaj(mesajAdministrare);

            // Serverul actualizeaza is_active la FALSE.
            await cerereAPI(
                `/api/admin/books/${carte.id}`,
                {
                    method: 'DELETE'
                }
            );

            await actualizeazaDupaOperatie(
                'Cartea a fost eliminată din catalog. ' +
                'Datele asociate utilizatorilor au fost păstrate.'
            );

        } catch (eroare) {

            if (accesPermis) {

                afiseazaMesaj(
                    mesajAdministrare,
                    'danger',
                    eroare.message
                );
            }

            console.error(eroare);

        } finally {

            operatieInCurs = false;

            actualizeazaButoane();
        }
    }

    // F14 - Gestionam butonul de adaugare.
    butonAdauga.addEventListener(
        'click',
        deschideFormularAdaugare
    );

    // F14 - Anulam adaugarea sau modificarea.
    butonAnuleaza.addEventListener('click', () => {

        if (!operatieInCurs) {

            inchideFormular();

            butonAdauga.focus();
        }
    });

    // F14 - Actualizam lista la introducerea textului cautat.
    cautare.addEventListener('input', afiseazaCarti);

    // F14 - Actualizam lista la schimbarea filtrului.
    filtruStare.addEventListener('change', afiseazaCarti);

    // F14 - Initializam pagina de administrare.
    async function initializeazaAdministrare() {

        continut.classList.add('d-none');

        incarcare.classList.remove('d-none');

        ascundeMesaj(mesajAdministrare);

        try {

            // Verificam identitatea si rolul utilizatorului.
            const rezultatCont = await cerereAPI('/api/auth/me');

            if (rezultatCont.utilizator?.role !== 'admin') {

                restrictioneazaAccesul(403);

                return;
            }

            accesPermis = true;

            // Incarcam genurile si temele existente in PostgreSQL.
            const [rezultatGenuri, rezultatTeme] =
                await Promise.all([

                    cerereAPI('/api/genres'),

                    cerereAPI('/api/themes')
                ]);

            if (
                !Array.isArray(rezultatGenuri) ||
                !Array.isArray(rezultatTeme)
            ) {

                throw new Error(
                    'Genurile sau temele nu au putut fi incarcate.'
                );
            }

            genuri = rezultatGenuri;

            teme = rezultatTeme;

            // Construim optiunile formularului.
            creeazaOptiuni(
                optiuniGenuri,
                genuri,
                'gen-admin'
            );

            creeazaOptiuni(
                optiuniTeme,
                teme,
                'tema-admin'
            );

            // Incarcam toate cartile pentru Administrator.
            await incarcaCarti();

            // Afisam continutul numai dupa verificarile necesare.
            continut.classList.remove('d-none');

            actualizeazaButoane();

        } catch (eroare) {

            if (accesPermis) {

                afiseazaMesaj(
                    mesajAdministrare,
                    'danger',
                    'Panoul de administrare nu a putut fi încărcat. ' +
                    'Reîncarcă pagina și încearcă din nou.'
                );

            } else if (
                mesajAdministrare.classList.contains('d-none')
            ) {

                afiseazaMesaj(
                    mesajAdministrare,
                    'danger',
                    'Sesiunea nu a putut fi verificată.'
                );
            }

            console.error(eroare);

        } finally {

            incarcare.classList.add('d-none');
        }
    }

    // Reverificam accesul daca browserul restaureaza pagina
    // din memoria sa dupa folosirea butonului Inapoi.
    window.addEventListener('pageshow', eveniment => {

        if (eveniment.persisted) {

            window.location.reload();
        }
    });

    // Pornim initializarea paginii.
    initializeazaAdministrare();

})();
