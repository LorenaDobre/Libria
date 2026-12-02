// Importam modelul utilizatorilor.
const User = require('../Models/User');

// Verificam daca utilizatorul este autentificat.
async function necesitaAutentificare(req, res, next) {

    // Verificam existenta identificatorului in sesiune.
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            error: 'Trebuie sa fii autentificat.'
        });
    }

    try {
        // Preluam informatiile actuale ale utilizatorului.
        const utilizator = await User.findById(
            req.session.userId
        );

        // Verificam daca utilizatorul mai exista.
        if (!utilizator) {
            return res.status(401).json({
                error: 'Sesiunea nu mai este valida.'
            });
        }

        // Atasam utilizatorul cererii curente.
        req.user = utilizator;

        // Permitem continuarea cererii.
        next();

    } catch (error) {
        console.error(
            'Eroare verificare autentificare:',
            error.message
        );

        res.status(500).json({
            error: 'Nu s-a putut verifica autentificarea.'
        });
    }
}

// Verificam daca utilizatorul are rol de cititor.
function necesitaCititor(req, res, next) {

    if (!req.user || req.user.role !== 'reader') {
        return res.status(403).json({
            error: 'Acces permis doar cititorilor.'
        });
    }

    next();
}

// Verificam daca utilizatorul are rol de administrator.
function necesitaAdministrator(req, res, next) {

    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            error: 'Acces permis doar administratorilor.'
        });
    }

    next();
}

// Exportam functiile de verificare a accesului.
module.exports = {
    necesitaAutentificare,
    necesitaCititor,
    necesitaAdministrator
};