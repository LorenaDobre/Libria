
// Teste automate pentru F7 - inregistrare si autentificare.

// Importam modulele Node.js pentru definirea si verificarea testelor.
const test = require('node:test');
const assert = require('node:assert/strict');

// Importam biblioteca pentru verificarea parolelor.
const bcrypt = require('bcrypt');

// Importam modelul utilizatorilor.
const User = require('../Models/User');

// Importam functiile reale ale serviciului de autentificare.
const {
    valideazaInregistrare,
    inregistreazaUtilizator,
    autentificaUtilizator
} = require('../services/authService');

// Importam functiile de verificare a accesului.
const {
    necesitaAutentificare,
    necesitaCititor,
    necesitaAdministrator
} = require('../middleware/auth');

// Definim un utilizator demonstrativ.
const utilizatorTest = {
    id: 1,
    name: 'Ana Popescu',
    email: 'ana@example.com',
    role: 'reader'
};

// Simulam obiectul de raspuns Express.
function creeazaRaspuns() {
    return {
        statusCode: 200,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };
}

// VALIDAREA DATELOR DE INREGISTRARE

test('F7 - Accepta date de inregistrare valide', () => {

    const rezultat = valideazaInregistrare(
        'Ana Popescu',
        'ana@example.com',
        'Parola123'
    );

    assert.equal(rezultat, null);
});

test('F7 - Respinge un nume invalid', () => {

    const rezultat = valideazaInregistrare(
        'A',
        'ana@example.com',
        'Parola123'
    );

    assert.notEqual(rezultat, null);
});

test('F7 - Respinge o adresa de email invalida', () => {

    const rezultat = valideazaInregistrare(
        'Ana Popescu',
        'email-invalid',
        'Parola123'
    );

    assert.notEqual(rezultat, null);
});

test('F7 - Respinge o parola prea scurta', () => {

    const rezultat = valideazaInregistrare(
        'Ana Popescu',
        'ana@example.com',
        '123'
    );

    assert.notEqual(rezultat, null);
});

test('F7 - Respinge o parola mai mare de 72 de octeti', () => {

    const rezultat = valideazaInregistrare(
        'Ana Popescu',
        'ana@example.com',
        'a'.repeat(73)
    );

    assert.notEqual(rezultat, null);
});

// INREGISTRAREA UTILIZATORILOR

test('F7 - Inregistreaza utilizatorul si protejeaza parola', async (t) => {

    // Simulam cautarea unui cont inexistent.
    t.mock.method(User, 'findByEmail', async () => null);

    // Simulam salvarea utilizatorului fara baza de date reala.
    t.mock.method(User, 'create', async (name, email, hash) => {

        assert.equal(name, 'Ana Popescu');
        assert.equal(email, 'ana@example.com');

        // Verificam ca parola nu este salvata in forma initiala.
        assert.notEqual(hash, 'Parola123');

        // Verificam ca hash-ul corespunde parolei.
        assert.equal(
            await bcrypt.compare('Parola123', hash),
            true
        );

        return utilizatorTest;
    });

    const rezultat = await inregistreazaUtilizator(
        ' Ana Popescu ',
        ' ANA@EXAMPLE.COM ',
        'Parola123'
    );

    assert.deepEqual(rezultat.utilizator, utilizatorTest);
    assert.equal(User.create.mock.callCount(), 1);
});

test('F7 - Respinge inregistrarea cu date invalide', async (t) => {

    const cautare = t.mock.method(
        User,
        'findByEmail',
        async () => null
    );

    const rezultat = await inregistreazaUtilizator(
        'A',
        'ana@example.com',
        '123'
    );

    assert.equal(rezultat.status, 400);

    // Verificam ca baza de date nu este accesata.
    assert.equal(cautare.mock.callCount(), 0);
});

test('F7 - Respinge inregistrarea cu un email existent', async (t) => {

    t.mock.method(
        User,
        'findByEmail',
        async () => utilizatorTest
    );

    const rezultat = await inregistreazaUtilizator(
        'Ana Popescu',
        'ana@example.com',
        'Parola123'
    );

    assert.equal(rezultat.status, 409);
});

// AUTENTIFICAREA UTILIZATORILOR

test('F7 - Autentifica utilizatorul cu parola corecta', async (t) => {

    const hash = await bcrypt.hash('Parola123', 4);

    t.mock.method(User, 'findByEmail', async (email) => {

        assert.equal(email, 'ana@example.com');

        return {
            ...utilizatorTest,
            password_hash: hash
        };
    });

    const rezultat = await autentificaUtilizator(
        ' ANA@EXAMPLE.COM ',
        'Parola123'
    );

    assert.deepEqual(rezultat.utilizator, utilizatorTest);

    // Verificam ca hash-ul parolei nu este returnat.
    assert.equal(
        Object.hasOwn(rezultat.utilizator, 'password_hash'),
        false
    );
});

test('F7 - Respinge autentificarea cu parola incorecta', async (t) => {

    const hash = await bcrypt.hash('Parola123', 4);

    t.mock.method(User, 'findByEmail', async () => ({
        ...utilizatorTest,
        password_hash: hash
    }));

    const rezultat = await autentificaUtilizator(
        'ana@example.com',
        'ParolaGresita'
    );

    assert.equal(rezultat.status, 401);
});

test('F7 - Respinge autentificarea unui cont inexistent', async (t) => {

    t.mock.method(User, 'findByEmail', async () => null);

    const rezultat = await autentificaUtilizator(
        'necunoscut@example.com',
        'Parola123'
    );

    assert.equal(rezultat.status, 401);
});

test('F7 - Respinge datele de autentificare invalide', async () => {

    const rezultat = await autentificaUtilizator(
        null,
        'Parola123'
    );

    assert.equal(rezultat.status, 400);
});

// VERIFICAREA SESIUNILOR

test('F7 - Respinge accesul fara autentificare', async () => {

    const req = {};
    const res = creeazaRaspuns();

    await necesitaAutentificare(req, res, () => {
        assert.fail('Accesul nu trebuia permis.');
    });

    assert.equal(res.statusCode, 401);
});

test('F7 - Permite accesul cu o sesiune valida', async (t) => {

    t.mock.method(User, 'findById', async (id) => {

        assert.equal(id, 1);

        return utilizatorTest;
    });

    const req = {
        session: {
            userId: 1
        }
    };

    const res = creeazaRaspuns();

    let accesPermis = false;

    await necesitaAutentificare(req, res, () => {
        accesPermis = true;
    });

    assert.equal(accesPermis, true);
    assert.deepEqual(req.user, utilizatorTest);
});

test('F7 - Respinge o sesiune care nu mai este valida', async (t) => {

    t.mock.method(User, 'findById', async () => null);

    const req = {
        session: {
            userId: 999
        }
    };

    const res = creeazaRaspuns();

    await necesitaAutentificare(req, res, () => {
        assert.fail('Accesul nu trebuia permis.');
    });

    assert.equal(res.statusCode, 401);
});

// VERIFICAREA ROLURILOR

test('F7 - Permite accesul cititorului la functiile personale', () => {

    const req = {
        user: {
            role: 'reader'
        }
    };

    const res = creeazaRaspuns();

    let accesPermis = false;

    necesitaCititor(req, res, () => {
        accesPermis = true;
    });

    assert.equal(accesPermis, true);
});

test('F7 - Respinge accesul administratorului la functiile cititorului', () => {

    const req = {
        user: {
            role: 'admin'
        }
    };

    const res = creeazaRaspuns();

    necesitaCititor(req, res, () => {
        assert.fail('Accesul nu trebuia permis.');
    });

    assert.equal(res.statusCode, 403);
});

test('F7 - Permite accesul administratorului la administrare', () => {

    const req = {
        user: {
            role: 'admin'
        }
    };

    const res = creeazaRaspuns();

    let accesPermis = false;

    necesitaAdministrator(req, res, () => {
        accesPermis = true;
    });

    assert.equal(accesPermis, true);
});

test('F7 - Respinge accesul cititorului la administrare', () => {

    const req = {
        user: {
            role: 'reader'
        }
    };

    const res = creeazaRaspuns();

    necesitaAdministrator(req, res, () => {
        assert.fail('Accesul nu trebuia permis.');
    });

    assert.equal(res.statusCode, 403);
});
