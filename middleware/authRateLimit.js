// Importam biblioteca pentru limitarea cererilor.
const { rateLimit } = require('express-rate-limit');

// Limitam incercarile nereusite de autentificare.
const limitareAutentificare = rateLimit({

    // Intervalul de timp: 15 minute.
    windowMs: 15 * 60 * 1000,

    // Maximum 10 cereri nereusite in intervalul stabilit.
    limit: 10,

    // Transmitem informatii despre limita prin antetele HTTP.
    standardHeaders: 'draft-7',
    legacyHeaders: false,

    // Autentificarile reusite nu sunt contabilizate.
    skipSuccessfulRequests: true,

    // Mesajul returnat la depasirea limitei.
    message: {
        error: 'Prea multe incercari de autentificare. Incearca din nou mai tarziu.'
    }
});

// Limitam numarul cererilor de inregistrare.
const limitareInregistrare = rateLimit({

    // Intervalul de timp: o ora.
    windowMs: 60 * 60 * 1000,

    // Maximum 10 cereri de inregistrare pe ora.
    limit: 10,

    standardHeaders: 'draft-7',
    legacyHeaders: false,

    // Mesajul returnat la depasirea limitei.
    message: {
        error: 'Prea multe cereri de inregistrare. Incearca din nou mai tarziu.'
    }
});

// Exportam middleware-urile.
module.exports = {
    limitareAutentificare,
    limitareInregistrare
};