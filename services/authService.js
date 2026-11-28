
// Importam biblioteca pentru protejarea parolelor.
const bcrypt = require('bcrypt');

// Importam modelul utilizatorilor.
const User = require('../Models/User');

// Stabilim factorul de cost pentru hashing.
const SALT_ROUNDS = 12;

// Normalizeaza adresa de email.
function normalizeazaEmail(email) {
    return email.trim().toLowerCase();
}

// Valideaza datele introduse la inregistrare.
function valideazaInregistrare(name, email, password) {

    if (typeof name !== 'string' ||
        name.trim().length < 2 ||
        name.trim().length > 100) {
        return 'Numele trebuie sa contina intre 2 si 100 de caractere.';
    }

    if (typeof email !== 'string' ||
        email.trim().length > 255 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return 'Adresa de email este invalida.';
    }

    if (typeof password !== 'string' ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72) {
        return 'Parola trebuie sa aiba minimum 8 caractere si maximum 72 de octeti.';
    }

    return null;
}

// Inregistreaza un utilizator nou.
async function inregistreazaUtilizator(name, email, password) {

    // Verificam validitatea datelor.
    const eroare = valideazaInregistrare(name, email, password);

    if (eroare) {
        return { error: eroare, status: 400 };
    }

    email = normalizeazaEmail(email);

    // Verificam daca exista deja un cont cu acest email.
    const utilizatorExistent = await User.findByEmail(email);

    if (utilizatorExistent) {
        return {
            error: 'Exista deja un cont cu aceasta adresa de email.',
            status: 409
        };
    }

    // Transformam parola intr-un hash securizat.
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    try {
        // Salvam utilizatorul in baza de date.
        const utilizator = await User.create(
            name.trim(),
            email,
            passwordHash
        );

        return { utilizator };

    } catch (error) {

        // Tratam si eventualele inregistrari duplicate simultane.
        if (error.code === '23505') {
            return {
                error: 'Exista deja un cont cu aceasta adresa de email.',
                status: 409
            };
        }

        throw error;
    }
}

// Verifica datele introduse la autentificare.
async function autentificaUtilizator(email, password) {

    if (typeof email !== 'string' ||
        typeof password !== 'string' ||
        email.trim().length > 255 ||
        Buffer.byteLength(password, 'utf8') > 72) {
        return {
            error: 'Date de autentificare invalide.',
            status: 400
        };
    }

    // Cautam contul dupa adresa de email.
    const utilizator = await User.findByEmail(
        normalizeazaEmail(email)
    );

    // Verificam existenta contului si corectitudinea parolei.
    if (!utilizator ||
        !(await bcrypt.compare(password, utilizator.password_hash))) {
        return {
            error: 'Email sau parola incorecta.',
            status: 401
        };
    }

    // Eliminam hash-ul parolei din informatiile returnate.
    const { password_hash, ...dateUtilizator } = utilizator;

    return { utilizator: dateUtilizator };
}

// Exportam functiile serviciului de autentificare.
module.exports = {
    valideazaInregistrare,
    inregistreazaUtilizator,
    autentificaUtilizator
};