// Selectam formularele si zona pentru mesaje.
const formularInregistrare =
    document.getElementById('formular-inregistrare');

const formularAutentificare =
    document.getElementById('formular-autentificare');

const mesajAuth = document.getElementById('mesaj-auth');

// Afisam mesajele de succes sau de eroare.
function afiseazaMesajAuth(mesaj, tip) {
    mesajAuth.className = 'alert alert-' + tip;
    mesajAuth.textContent = mesaj;
}

// Trimitem datele formularului catre server.
async function trimiteCerereAuth(url, date) {

    const raspuns = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(date)
    });

    const rezultat = await raspuns.json();

    // Tratam erorile returnate de server.
    if (!raspuns.ok) {
        throw new Error(
            rezultat.error || 'A aparut o eroare.'
        );
    }

    return rezultat;
}

// F7 - Inregistrarea unui utilizator.
if (formularInregistrare) {

    formularInregistrare.addEventListener(
        'submit',
        async (eveniment) => {

            eveniment.preventDefault();

            // Preluam datele introduse in formular.
            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

            const confirmPassword =
                document.getElementById('confirm-password').value;

            // Verificam daca parolele coincid.
            if (password !== confirmPassword) {
                afiseazaMesajAuth(
                    'Parolele introduse nu coincid.',
                    'danger'
                );

                return;
            }

            const buton = formularInregistrare.querySelector(
                'button[type="submit"]'
            );

            // Prevenim trimiterea repetata a formularului.
            buton.disabled = true;

            try {

                // Trimitem datele catre ruta de inregistrare.
                await trimiteCerereAuth('/api/auth/register', {
                    name,
                    email,
                    password
                });

                formularInregistrare.reset();

                afiseazaMesajAuth(
                    'Contul a fost creat cu succes!',
                    'success'
                );

                // Redirectionam utilizatorul catre autentificare.
                setTimeout(() => {
                    window.location.href = '/autentificare.html';
                }, 1500);

            } catch (eroare) {

                afiseazaMesajAuth(
                    eroare.message,
                    'danger'
                );

                buton.disabled = false;
            }
        }
    );
}

// F7 - Autentificarea unui utilizator.
if (formularAutentificare) {

    formularAutentificare.addEventListener(
        'submit',
        async (eveniment) => {

            eveniment.preventDefault();

            // Preluam datele de autentificare.
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

            const buton = formularAutentificare.querySelector(
                'button[type="submit"]'
            );

            buton.disabled = true;

            try {

                // Trimitem datele catre ruta de autentificare.
                await trimiteCerereAuth('/api/auth/login', {
                    email,
                    password
                });

                // Revenim la catalog dupa autentificare.
                window.location.href = '/';

            } catch (eroare) {

                afiseazaMesajAuth(
                    eroare.message,
                    'danger'
                );

                buton.disabled = false;
            }
        }
    );
}