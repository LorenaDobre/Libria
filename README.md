# Libria

Aplicație web pentru catalogarea și recomandarea personalizată a cărților.

## Proiect III – Instrumente pentru dezvoltarea programelor

### Raportarea 2 – Implementare F1–F6

În această etapă a fost realizată o versiune funcțională a aplicației Libria, care permite explorarea catalogului de cărți, filtrarea acestora și obținerea unor recomandări pe baza preferințelor utilizatorului.

### Funcționalități implementate

- Catalog cu 40 de cărți.
- Afișarea detaliilor cărților.
- Căutarea și filtrarea cărților.
- Chestionar pentru identificarea preferințelor de lectură.
- Algoritm de recomandare personalizată.
- Afișarea și explicarea recomandărilor.

### Tehnologii utilizate

- **Visual Studio** – dezvoltarea și depanarea aplicației.
- **Node.js și Express.js** – implementarea serverului și a logicii aplicației.
- **HTML, CSS, JavaScript și Bootstrap** – interfața web.
- **PostgreSQL** – stocarea datelor.
- **DbSchema** – proiectarea și vizualizarea bazei de date.
- **Git și GitHub** – gestionarea versiunilor și a codului sursă.
- **Jira** – planificarea și urmărirea activităților.
- **GitHub Copilot** – asistență în dezvoltare și testare.

### Baza de date

Baza de date conține cinci tabele: `books`, `genres`, `themes`, `book_genres` și `book_themes`.

Diagrama este disponibilă în fișierele `diagrama_baza_date.png` și `Libria.dbs`.

### Testare automată

Proiectul include 25 de teste automate pentru verificarea funcționalităților importante, inclusiv filtrarea și recomandarea cărților.

Testele sunt executate și prin **GitHub Actions**, pentru verificarea automată a modificărilor.

### Experimente cu instrumente complementare

**Hostinger Horizons**

A fost realizat un prototip demonstrativ de interfață Libria prin generare asistată de inteligență artificială. Codul prototipului este disponibil în:

`experimente/hostinger-horizons/`

**Zoho Creator**

A fost realizat un prototip low-code pentru gestionarea unui catalog de cărți, care include formular, raport, vizualizare Kanban și panou de control.

Exportul aplicației, datele demonstrative și capturile de ecran sunt disponibile în:

`experimente/zoho-creator/`

Aceste experimente au rol demonstrativ și nu condiționează funcționarea aplicației principale.

### Managementul proiectului – Jira

Planificarea și urmărirea activităților de dezvoltare sunt realizate în Jira. Sarcinile includ funcționalitățile F1–F6, configurarea mediului de dezvoltare, proiectarea bazei de date, testarea automată și experimentele cu instrumentele complementare.

[Jira – Managementul proiectului Libria](https://proiect-club-de-arta.atlassian.net/jira/software/projects/LIB/boards/34)


---

## Raportul final – Implementare F7–F14 și finalizarea aplicației

În această etapă a fost finalizată aplicația Libria prin extinderea versiunii realizate în cadrul Raportului 2 și implementarea funcționalităților rămase, conform cerințelor stabilite în Raportul 1.

### Funcționalități implementate

- **F7.** Înregistrarea, autentificarea și deconectarea utilizatorilor.
- **F8.** Salvarea preferințelor personale.
- **F9.** Gestionarea bibliotecii personale.
- **F10.** Evaluarea cărților.
- **F11.** Adaptarea recomandărilor în funcție de evaluări.
- **F12.** Consultarea istoricului recomandărilor.
- **F13.** Actualizarea preferințelor și recalcularea recomandărilor.
- **F14.** Administrarea catalogului de cărți.

Versiunea finală a aplicației integrează toate cele 14 funcționalități planificate în cadrul Raportului 1.

### Categorii de utilizatori

Aplicația permite accesul diferențiat la funcționalități, în funcție de categoria utilizatorului:

- **Vizitator** – consultarea catalogului, căutarea și filtrarea cărților, completarea chestionarului și obținerea recomandărilor.
- **Cititor** – salvarea și actualizarea preferințelor, gestionarea bibliotecii personale, evaluarea cărților și consultarea istoricului recomandărilor.
- **Administrator** – adăugarea, modificarea și eliminarea cărților din catalog.

### Extinderea bazei de date

Baza de date PostgreSQL a fost extinsă pentru a permite gestionarea conturilor utilizatorilor, preferințelor personale, bibliotecilor, evaluărilor și istoricului recomandărilor.

Diagrama bazei de date a fost actualizată cu ajutorul instrumentului **DbSchema**, pentru a reflecta structura finală a aplicației și relațiile dintre tabele.

### Securitatea aplicației

În versiunea finală au fost implementate următoarele mecanisme:

- Validarea datelor introduse de utilizatori.
- Prevenirea înregistrării conturilor duplicate.
- Protejarea parolelor prin utilizarea algoritmului bcrypt.
- Gestionarea sesiunilor utilizatorilor.
- Separarea drepturilor de acces pentru Cititor și Administrator.
- Restricționarea accesului la funcționalitățile personale și administrative.

### Testare automată

Setul inițial de 25 de teste automate, realizat în cadrul Raportului 2, a fost extins la **83 de teste automate**.

Testele verifică componente importante ale următoarelor funcționalități:

- Căutarea și filtrarea cărților (F3).
- Generarea recomandărilor personalizate (F5).
- Explicarea recomandărilor (F6).
- Înregistrarea și autentificarea utilizatorilor (F7).
- Evaluarea cărților (F10).
- Adaptarea recomandărilor în funcție de evaluări (F11).
- Validarea datelor utilizate în administrarea catalogului (F14).

Testele sunt realizate utilizând modulul `node:test` și pot fi executate local prin comanda `npm test`.

**Rezultatele testării locale din 9 decembrie 2026:**

| Indicator | Rezultat |
|---|---:|
| Număr total de teste | 83 |
| Teste promovate | 83 |
| Teste eșuate | 0 |
| Teste anulate | 0 |
| Teste omise | 0 |
| Rata de promovare | 100% |

Funcționalitățile aplicației au fost verificate și manual, prin utilizarea interfeței web.

### Integrare continuă – GitHub Actions

Setul final de teste automate a fost integrat în ramura principală `main` și este executat automat prin intermediul GitHub Actions.

Workflow-ul de testare este configurat în fișierul `.github/workflows/tests.yml` și este declanșat la operațiunile de push și pull request.

Executarea workflow-ului după integrarea setului final de teste a fost finalizată cu succes.

[GitHub Actions – Teste automate Libria](https://github.com/LorenaDobre/Libria/actions)

### Controlul versiunilor – Git și GitHub

Funcționalitățile F7–F14 au fost gestionate prin ramuri de dezvoltare dedicate, commit-uri descriptive și Pull Requests.

Toate funcționalitățile și setul final de teste automate au fost integrate în ramura principală `main`, păstrând istoricul etapelor de dezvoltare.

### Managementul proiectului – Jira

Activitățile proiectului au fost completate în Jira cu sarcinile aferente implementării funcționalităților F7–F14 și testării automate a versiunii finale.

Sarcinile conțin descrierea activităților realizate, prioritățile, responsabilul, perioadele de implementare și starea de finalizare.

[Jira – Managementul proiectului Libria](https://proiect-club-de-arta.atlassian.net/jira/software/projects/LIB/boards/34)

### Instrumente complementare

Experimentele realizate cu Hostinger Horizons și Zoho Creator în cadrul Raportului 2 au avut rol demonstrativ și au permis analizarea unor abordări alternative de dezvoltare.

Materialele aferente experimentelor sunt păstrate în depozitul GitHub. Expirarea perioadelor de acces gratuit nu afectează funcționarea aplicației principale.

### Concluzii

Aplicația Libria a fost dezvoltată conform cerințelor stabilite în Raportul 1, prin utilizarea integrată a instrumentelor de planificare, proiectare, implementare, gestionare a datelor, control al versiunilor, testare automată și prototipare.

Versiunea finală include toate cele 14 funcționalități planificate, o bază de date extinsă și un set de 83 de teste automate executate cu succes.
