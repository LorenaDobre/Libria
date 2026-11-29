
// Incarcam variabilele de configurare din fisierul .env.
require('dotenv').config();

// Importam Express, modelele si serviciul de recomandari.
const express = require('express');
const path = require('path');

// Importam biblioteca pentru gestionarea sesiunilor.
const session = require('express-session');

// Importam mecanismul de stocare a sesiunilor in PostgreSQL.
const PgSession = require('connect-pg-simple')(session);

const Book = require('./Models/Book');
const Genre = require('./Models/Genre');
const Theme = require('./Models/Theme');

// Importam conexiunea la PostgreSQL.
const db = require('./config/database');

const {
    valideazaPreferinte,
    genereazaRecomandari
} = require('./services/recommendationService');

// Importam serviciul de autentificare.
const {
    inregistreazaUtilizator,
    autentificaUtilizator
} = require('./services/authService');

// F7/F8 - Importam middleware-ul de autentificare si autorizare.
const {
    necesitaAutentificare,
    necesitaCititor
} = require('./middleware/auth');

// Importam protectia impotriva cererilor repetate.
const {
    limitareAutentificare,
    limitareInregistrare
} = require('./middleware/authRateLimit');

// F8/F13 - Importam serviciul pentru preferintele personale.
const {
    salveazaPreferintePersonale,
    actualizeazaPreferintePersonale,
    incarcaPreferintePersonale
} = require('./services/preferenceService');

// F9 - Importam serviciul pentru biblioteca personala.
const {
    incarcaBibliotecaPersonala,
    verificaCarteInBiblioteca,
    salveazaCarteInBiblioteca,
    eliminaCarteDinBiblioteca
} = require('./services/libraryService');

// F10/F11 - Importam serviciul pentru evaluarea cartilor.
const {
    incarcaEvaluare,
    salveazaEvaluare,
    incarcaEvaluariPentruRecomandari
} = require('./services/ratingService');

// F12 - Importam serviciul pentru istoricul recomandarilor.
const {
    salveazaIstoricRecomandari,
    incarcaIstoricRecomandari,
    incarcaDetaliiIstoric
} = require('./services/historyService');

// Initializam serverul Express si stabilim portul.
const app = express();

// Verificam existenta cheii secrete pentru sesiuni.
if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET nu este configurat.');
}

// Configuram sesiunile de autentificare.
app.use(session({

    // Salvam sesiunile in baza de date PostgreSQL.
    store: new PgSession({
        pool: db,
        tableName: 'user_sessions',
        createTableIfMissing: true
    }),

    // Stabilim numele cookie-ului de sesiune.
    name: 'libria.sid',

    // Utilizam cheia secreta din fisierul .env.
    secret: process.env.SESSION_SECRET,

    // Evitam salvarea inutila a sesiunilor nemodificate.
    resave: false,

    // Nu salvam sesiunile neinitializate.
    saveUninitialized: false,

    // Configuram proprietatile cookie-ului.
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    }
}));

const PORT = process.env.PORT || 3000;

// Permitem primirea datelor JSON si servirea paginilor HTML, CSS si JS.
app.use(express.json());

// Protejam cererile care modifica datele impotriva CSRF.
app.use('/api', (req, res, next) => {

    const metodeProtejate = [
        'POST', 'PUT', 'PATCH', 'DELETE'
    ];

    if (metodeProtejate.includes(req.method)) {

        const origine = req.get('origin');
        const originePermisa = `${req.protocol}://${req.get('host')}`;

        if (origine !== originePermisa) {

            return res.status(403).json({
                error: 'Originea cererii nu este permisa.'
            });
        }
    }

    next();
});

app.use(express.static(path.join(__dirname, 'public')));

// Verificarea functionarii serverului.
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        aplicatie: 'Libria'
    });
});

// F1 - Endpoint GET care returneaza toate cartile din catalog.
app.get('/api/books', async (req, res) => {
    try {
        // Modelul Book preia cartile din PostgreSQL.
        const books = await Book.getAll();

        // Trimitem lista cartilor catre frontend in format JSON.
        res.json(books);

    } catch (error) {
        console.error(
            'Eroare la incarcarea cartilor:',
            error.message
        );

        // Codul 500 indica o eroare interna a serverului.
        res.status(500).json({
            error: 'Nu s-a putut incarca catalogul.'
        });
    }
});

// F2 - Endpoint GET care returneaza detaliile unei carti dupa ID.
app.get('/api/books/:id', async (req, res) => {
    try {
        // Citim ID-ul cartii din adresa URL.
        const id = Number(req.params.id);

        // Verificam daca ID-ul este un numar intreg pozitiv.
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                error: 'Identificatorul cartii este invalid.'
            });
        }

        // Cautam cartea in baza de date dupa ID.
        const book = await Book.getById(id);

        // Returnam 404 daca nu exista cartea solicitata.
        if (!book) {
            return res.status(404).json({
                error: 'Cartea nu a fost gasita.'
            });
        }

        // Trimitem detaliile cartii catre pagina book.html.
        res.json(book);

    } catch (error) {
        console.error(
            'Eroare la incarcarea detaliilor cartii:',
            error.message
        );

        res.status(500).json({
            error: 'Nu s-au putut incarca detaliile cartii.'
        });
    }
});

// F3/F4 - Endpoint GET pentru genurile folosite la filtrare si in chestionar.
app.get('/api/genres', async (req, res) => {
    try {
        // Modelul Genre preia lista genurilor din PostgreSQL.
        const genres = await Genre.getAll();

        res.json(genres);

    } catch (error) {
        console.error(
            'Eroare la incarcarea genurilor:',
            error.message
        );

        res.status(500).json({
            error: 'Nu s-au putut incarca genurile literare.'
        });
    }
});

// F4 - Endpoint GET pentru temele literare din chestionar.
app.get('/api/themes', async (req, res) => {
    try {
        // Modelul Theme preia lista temelor din PostgreSQL.
        const themes = await Theme.getAll();

        res.json(themes);

    } catch (error) {
        console.error(
            'Eroare la incarcarea temelor:',
            error.message
        );

        res.status(500).json({
            error: 'Nu s-au putut incarca temele literare.'
        });
    }
});

// F5/F11/F12 - Generam si salvam recomandarile personalizate.
app.post('/api/recommendations', async (req, res) => {

    // F11 - Raspunsul poate contine recomandari adaptate unui cont.
    res.set('Cache-Control', 'no-store');

    // Primim preferintele trimise de frontend in corpul cererii JSON.
    const preferinte = req.body;

    // Verificam daca utilizatorul a selectat genuri, teme si lungime.
    if (!valideazaPreferinte(preferinte)) {
        return res.status(400).json({
            error: 'Selecteaza cel putin un gen, o tema si lungimea cartilor.'
        });
    }

    try {
        // F5 - Citim cartile active impreuna cu ID-urile genurilor si temelor.
        // Tabelele book_genres si book_themes stabilesc relatiile dintre carti si criterii.
        const rezultat = await db.query(`
            SELECT
                b.*,
                COALESCE((
                    SELECT json_agg(bg.genre_id)
                    FROM book_genres bg
                    WHERE bg.book_id = b.id
                ), '[]'::json) AS genre_ids,
                COALESCE((
                    SELECT json_agg(bt.theme_id)
                    FROM book_themes bt
                    WHERE bt.book_id = b.id
                ), '[]'::json) AS theme_ids
            FROM books b
            WHERE b.is_active = TRUE
        `);

        // Transformam ID-urile genurilor si temelor in valori numerice.
        const carti = rezultat.rows.map(carte => ({
            ...carte,
            genre_ids: carte.genre_ids.map(Number),
            theme_ids: carte.theme_ids.map(Number)
        }));

        // F5 - Verificam daca genurile si temele selectate exista in baza de date.
        const [genuri, teme] = await Promise.all([
            db.query('SELECT id, name FROM genres'),
            db.query('SELECT id, name FROM themes')
        ]);

        // Set permite verificarea rapida a existentei unui ID.
        const idGenuri = new Set(genuri.rows.map(g => Number(g.id)));
        const idTeme = new Set(teme.rows.map(t => Number(t.id)));

        const valide =
            preferinte.genres.every(id => idGenuri.has(id)) &&
            preferinte.themes.every(id => idTeme.has(id));

        // Returnam eroare 400 daca exista ID-uri necunoscute.
        if (!valide) {
            return res.status(400).json({
                error: 'Genurile sau temele selectate nu sunt valide.'
            });
        }

        // F11 - Initializam lista de evaluari.
        // Vizitatorii si administratorul folosesc algoritmul initial F5.
        let evaluari = [];

        // F12 - Retinem contul verificat pentru salvarea istoricului.
        let utilizator = null;

        // Preluam identitatea numai din sesiunea autentificata.
        const userId = req.session.userId;

        if (userId) {

            // Verificam rolul actual al contului in baza de date.
            const rezultatUtilizator = await db.query(
                'SELECT id, role FROM users WHERE id = $1',
                [userId]
            );

            utilizator = rezultatUtilizator.rows[0] || null;

            // Numai cititorii beneficiaza de adaptarea prin evaluari.
            if (utilizator && utilizator.role === 'reader') {

                evaluari = await incarcaEvaluariPentruRecomandari(
                    utilizator.id
                );
            }
        }

        // F5/F11 - Calculam scorurile initiale si aplicam ajustarile.
        // Lista goala de evaluari pastreaza comportamentul initial F5.
        const recomandari = genereazaRecomandari(
            carti,
            preferinte,
            evaluari
        );

        // F12 - Salvam automat clasamentul numai pentru cititorii autentificati.
        // Vizitatorii si administratorul primesc recomandari fara istoric.
        if (utilizator && utilizator.role === 'reader') {

            const istoric = await salveazaIstoricRecomandari(
                utilizator.id,
                preferinte,
                recomandari,
                genuri.rows,
                teme.rows,
                evaluari
            );

            // Confirmam salvarea fara a modifica structura listei JSON.
            res.set('X-Recommendation-History-Id', String(istoric.id));
        }

        // F5/F6/F11 - Trimitem recomandarile si punctajele catre recomandari.html.
        // Pastram scoreDetails pentru F6 si campurile de adaptare pentru F11.
        res.json(recomandari);

    } catch (eroare) {
        console.error('Eroare recomandari:', eroare);

        res.status(500).json({
            error: 'Nu s-au putut genera recomandarile.'
        });
    }
});

// F7 - Inregistrarea unui utilizator nou.
app.post('/api/auth/register', limitareInregistrare, async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        const rezultat = await inregistreazaUtilizator(
            name,
            email,
            password
        );

        // Returnam eventualele erori de validare.
        if (rezultat.error) {
            return res.status(rezultat.status).json({
                error: rezultat.error
            });
        }

        res.status(201).json({
            message: 'Contul a fost creat cu succes.',
            utilizator: rezultat.utilizator
        });

    } catch (error) {
        console.error('Eroare la inregistrare:', error.message);

        res.status(500).json({
            error: 'Nu s-a putut crea contul.'
        });
    }
});

// F7 - Autentificarea unui utilizator.
app.post('/api/auth/login', limitareAutentificare, async (req, res) => {
    try {
        const { email, password } = req.body || {};

        const rezultat = await autentificaUtilizator(
            email,
            password
        );

        // Verificam rezultatul autentificarii.
        if (rezultat.error) {
            return res.status(rezultat.status).json({
                error: rezultat.error
            });
        }

        // Regeneram sesiunea pentru a preveni fixarea sesiunii.
        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({
                    error: 'Nu s-a putut initializa sesiunea.'
                });
            }

            // Salvam identificatorul utilizatorului in sesiune.
            req.session.userId = rezultat.utilizator.id;

            // Salvam sesiunea inainte de a trimite raspunsul.
            req.session.save((error) => {
                if (error) {
                    return res.status(500).json({
                        error: 'Nu s-a putut salva sesiunea.'
                    });
                }

                res.json({
                    message: 'Autentificare reusita.',
                    utilizator: rezultat.utilizator
                });
            });
        });

    } catch (error) {
        console.error('Eroare la autentificare:', error.message);

        res.status(500).json({
            error: 'Autentificarea nu a putut fi realizata.'
        });
    }
});

// F7 - Identificarea utilizatorului autentificat.
app.get('/api/auth/me', necesitaAutentificare, (req, res) => {
    res.json({
        utilizator: req.user
    });
});

// F7 - Deconectarea utilizatorului.
app.post('/api/auth/logout', (req, res) => {

    // Eliminam sesiunea din mecanismul de stocare.
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                error: 'Deconectarea nu a putut fi realizata.'
            });
        }

        // Eliminam cookie-ul de sesiune din browser.
        res.clearCookie('libria.sid', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        });

        res.json({
            message: 'Deconectare reusita.'
        });
    });
});

// F8 - Incarcam preferintele personale ale cititorului.
app.get(
    '/api/preferences',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {

        try {

            // Preluam identificatorul utilizatorului autentificat.
            const userId = req.user.id;

            // Incarcam preferintele asociate contului.
            const preferinte =
                await incarcaPreferintePersonale(userId);

            // Evitam memorarea raspunsului cu date personale in cache.
            res.set('Cache-Control', 'no-store');

            // Daca nu exista preferinte, returnam null.
            res.json({
                preferinte: preferinte
            });

        } catch (eroare) {

            console.error(
                'Eroare la incarcarea preferintelor:',
                eroare.message
            );

            res.status(500).json({
                error: 'Nu s-au putut incarca preferintele.'
            });
        }
    }
);

// F8 - Salvam preferintele personale ale cititorului.
app.post(
    '/api/preferences',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {

        try {

            // Folosim identificatorul din sesiunea autentificata.
            const userId = req.user.id;

            // Preluam preferintele trimise prin chestionar.
            const preferinte = req.body;

            // Validam si salvam preferintele in baza de date.
            const rezultat =
                await salveazaPreferintePersonale(
                    userId,
                    preferinte
                );

            // Returnam eroarea daca salvarea nu este permisa.
            if (rezultat.error) {

                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            // Confirmam salvarea preferintelor personale.
            res.status(201).json({
                message: 'Preferintele au fost salvate cu succes.',
                preferinte: rezultat.preferinte
            });

        } catch (eroare) {

            console.error(
                'Eroare la salvarea preferintelor:',
                eroare.message
            );

            res.status(500).json({
                error: 'Nu s-au putut salva preferintele.'
            });
        }
    }
);

// F13 - Actualizam preferintele personale ale cititorului.
app.put(
    '/api/preferences',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {

            // Folosim numai identificatorul contului autentificat.
            const userId = req.user.id;

            // Preluam noile preferinte din chestionar.
            const preferinte = req.body;

            // Validam si actualizam preferintele existente.
            const rezultat = await actualizeazaPreferintePersonale(
                userId,
                preferinte
            );

            // Returnam eventualele erori de validare sau actualizare.
            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            // Confirmam actualizarea preferintelor.
            // Frontend-ul va deschide pagina de recomandari,
            // unde se va genera si salva noul clasament.
            res.json({
                message: 'Preferintele au fost actualizate cu succes.',
                preferinte: rezultat.preferinte
            });

        } catch (eroare) {
            console.error(
                'Eroare la actualizarea preferintelor:',
                eroare.message
            );

            res.status(500).json({
                error: 'Nu s-au putut actualiza preferintele.'
            });
        }
    }
);

// F9 - Incarcam toate cartile din biblioteca personala.
app.get(
    '/api/library',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const carti = await incarcaBibliotecaPersonala(req.user.id);

            res.json({ carti });

        } catch (eroare) {
            console.error('Eroare la incarcarea bibliotecii:', eroare.message);

            res.status(500).json({
                error: 'Biblioteca personala nu a putut fi incarcata.'
            });
        }
    }
);

// F9 - Verificam daca o carte se afla in biblioteca cititorului.
app.get(
    '/api/library/:bookId',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const bookId = Number(req.params.bookId);

            const rezultat = await verificaCarteInBiblioteca(
                req.user.id,
                bookId
            );

            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            // Returnam null daca volumul nu este in biblioteca.
            res.json({ carte: rezultat.carte });

        } catch (eroare) {
            console.error('Eroare la verificarea cartii:', eroare.message);

            res.status(500).json({
                error: 'Nu s-a putut verifica biblioteca personala.'
            });
        }
    }
);

// F9 - Adaugam o carte sau actualizam categoria acesteia.
app.put(
    '/api/library/:bookId',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const bookId = Number(req.params.bookId);
            const { status } = req.body || {};

            // Identificatorul cititorului provine din sesiune,
            // nu din datele trimise de frontend.
            const rezultat = await salveazaCarteInBiblioteca(
                req.user.id,
                bookId,
                status
            );

            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            res.json({
                message: 'Cartea a fost salvata in biblioteca personala.',
                carte: rezultat.carte
            });

        } catch (eroare) {
            console.error('Eroare la salvarea cartii:', eroare.message);

            res.status(500).json({
                error: 'Cartea nu a putut fi salvata in biblioteca.'
            });
        }
    }
);

// F9 - Eliminam o carte numai din biblioteca cititorului.
app.delete(
    '/api/library/:bookId',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const bookId = Number(req.params.bookId);

            const rezultat = await eliminaCarteDinBiblioteca(
                req.user.id,
                bookId
            );

            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            res.json({ message: rezultat.message });

        } catch (eroare) {
            console.error('Eroare la eliminarea cartii:', eroare.message);

            res.status(500).json({
                error: 'Cartea nu a putut fi eliminata din biblioteca.'
            });
        }
    }
);

// F10 - Incarcam evaluarea personala a unei carti.
app.get(
    '/api/ratings/:bookId',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const bookId = Number(req.params.bookId);

            // Incarcam numai evaluarea cititorului autentificat.
            const rezultat = await incarcaEvaluare(
                req.user.id,
                bookId
            );

            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            // Returnam null daca nu exista o evaluare anterioara.
            res.json({
                evaluare: rezultat.evaluare
            });

        } catch (eroare) {
            console.error('Eroare la incarcarea evaluarii:', eroare.message);

            res.status(500).json({
                error: 'Evaluarea nu a putut fi incarcata.'
            });
        }
    }
);

// F10 - Salvam sau modificam evaluarea personala a unei carti.
app.put(
    '/api/ratings/:bookId',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const bookId = Number(req.params.bookId);
            const { rating } = req.body || {};

            // Identificatorul cititorului provine din sesiune.
            // Serviciul valideaza nota si modelul verifica daca
            // volumul este activ si marcat drept citit.
            const rezultat = await salveazaEvaluare(
                req.user.id,
                bookId,
                rating
            );

            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            res.json({
                message: 'Evaluarea a fost salvata cu succes.',
                evaluare: rezultat.evaluare
            });

        } catch (eroare) {
            console.error('Eroare la salvarea evaluarii:', eroare.message);

            res.status(500).json({
                error: 'Evaluarea nu a putut fi salvata.'
            });
        }
    }
);

// F12 - Incarcam istoricul cititorului autentificat.
app.get(
    '/api/history',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const istoric = await incarcaIstoricRecomandari(req.user.id);

            res.json({ istoric });

        } catch (eroare) {
            console.error('Eroare la incarcarea istoricului:', eroare.message);

            res.status(500).json({
                error: 'Istoricul recomandarilor nu a putut fi incarcat.'
            });
        }
    }
);

// F12 - Cititorul consulta un set anterior, fara recalcularea scorurilor.
app.get(
    '/api/history/:id',
    necesitaAutentificare,
    necesitaCititor,
    async (req, res) => {
        res.set('Cache-Control', 'no-store');

        try {
            const historyId = Number(req.params.id);

            // Identificatorul contului provine exclusiv din sesiune.
            const rezultat = await incarcaDetaliiIstoric(
                req.user.id,
                historyId
            );

            if (rezultat.error) {
                return res.status(rezultat.status).json({
                    error: rezultat.error
                });
            }

            res.json({ istoric: rezultat.istoric });

        } catch (eroare) {
            console.error('Eroare la consultarea istoricului:', eroare.message);

            res.status(500).json({
                error: 'Setul de recomandari nu a putut fi incarcat.'
            });
        }
    }
);

// Pornim serverul Express pe portul configurat (implicit 3000).
app.listen(PORT, () => {
    console.log(
        `Libria ruleaza la http://localhost:${PORT}`
    );
});
