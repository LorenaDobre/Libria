// Importam conexiunea la baza de date PostgreSQL.
const db = require('../config/database');

class User {

    // Creeaza un cont nou cu rolul implicit de cititor.
    static async create(name, email, passwordHash) {
        const rezultat = await db.query(`
            INSERT INTO users (name, email, password_hash, role)
            VALUES ($1, $2, $3, 'reader')
            RETURNING id, name, email, role, created_at
        `, [name, email, passwordHash]);

        return rezultat.rows[0];
    }

    // Cauta un utilizator dupa adresa de email.
    static async findByEmail(email) {
        const rezultat = await db.query(`
            SELECT id, name, email, password_hash, role
            FROM users
            WHERE email = $1
        `, [email]);

        return rezultat.rows[0] || null;
    }

    // Cauta un utilizator dupa ID, fara a returna parola.
    static async findById(id) {
        const rezultat = await db.query(`
            SELECT id, name, email, role, created_at
            FROM users
            WHERE id = $1
        `, [id]);

        return rezultat.rows[0] || null;
    }
}

// Exportam modelul pentru utilizarea in backend.
module.exports = User;