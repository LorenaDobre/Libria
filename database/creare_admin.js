// Incarcam variabilele de mediu.
require('dotenv').config();

// Importam modulele necesare.
const bcrypt = require('bcrypt');
const db = require('../config/database');

// Reutilizam validarea datelor de inregistrare.
const {
    valideazaInregistrare
} = require('../services/authService');

// Cream contul unic de administrator.
async function creeazaAdministrator() {

    try {

        // Verificam daca exista deja un administrator.
        const administrator = await db.query(`
            SELECT id
            FROM users
            WHERE role = 'admin'
        `);

        if (administrator.rowCount > 0) {

            console.error(
                'Exista deja un cont de administrator.'
            );

            process.exitCode = 1;
            return;
        }

        // Preluam datele administratorului din variabilele de mediu.
        const name = 'Administrator';

        const email = (
            process.env.ADMIN_EMAIL || ''
        ).trim().toLowerCase();

        const password = process.env.ADMIN_PASSWORD || '';

        // Validam datele contului.
        const eroareValidare = valideazaInregistrare(
            name,
            email,
            password
        );

        if (eroareValidare) {

            console.error(eroareValidare);
            process.exitCode = 1;
            return;
        }

        // Verificam daca adresa de email este deja utilizata.
        const contExistent = await db.query(`
            SELECT id
            FROM users
            WHERE email = $1
        `, [email]);

        if (contExistent.rowCount > 0) {

            console.error(
                'Adresa de email este deja utilizata.'
            );

            process.exitCode = 1;
            return;
        }

        // Protejam parola prin hashing cu bcrypt.
        const passwordHash = await bcrypt.hash(password, 12);

        // Salvam contul direct cu rolul de administrator.
        const rezultat = await db.query(`
            INSERT INTO users (
                name,
                email,
                password_hash,
                role
            )
            VALUES ($1, $2, $3, 'admin')
            RETURNING id, name, email, role
        `, [name, email, passwordHash]);

        console.log(
            'Contul de administrator a fost creat cu succes.'
        );

        console.log(rezultat.rows[0]);

    } catch (eroare) {

        // Tratam inclusiv incalcarea restrictiilor de unicitate.
        if (eroare.code === '23505') {

            console.error(
                'Administratorul sau adresa de email exista deja.'
            );

        } else {

            console.error(
                'Eroare la crearea administratorului:',
                eroare.message
            );
        }

        process.exitCode = 1;

    } finally {

        // Inchidem conexiunile la baza de date.
        await db.end();
    }
}

// Executam functia de creare.
creeazaAdministrator();