**ROADTOUNINA** è un'applicazione web basata sul concetto della "Wikipedia Race". L'obiettivo del gioco è partire da una pagina casuale di Wikipedia e raggiungere la **pagina dell'Università degli Studi di Napoli Federico II** nel minor numero di click possibile, utilizzando esclusivamente i link interni dell'enciclopedia.

Prerequisiti per l'esecuzione
Per far girare il progetto sul suo computer, assicurarsi di avere installato:
• **Node.js** (versione 18.x o superiore raccomandata)
• **npm** (incluso con Node.js)
Essendo basato su **SQLite**, non è necessario installare alcun server database (es. MySQL, PostgreSQL). Il database verrà generato automaticamente come file locale.
**Istruzioni di Avvio**
L'applicazione è composta da due cartelle separate:**express-backend** e **angular-frontend**. Dovranno essere avviate in **due terminali distinti**.
**Setup del Backend (Express + SQLite)**

Apra un terminale, navighi nella root del progetto e segua questi passi:

1. Entri nella cartella del backend:
``` bash
cd express-backend
```
2. Installi le dipendenze:
```bash
npm install
```
3. Crei un file .env che contenga:

• PORT= 3000
• TOKEN_SECRET= suo_token
• DATABASE_URL= sqlite:./database.sqlite

4. Avvii il backend: 
``` bash
npm run start
```

**Setup del Frontend (Angular)**

1. Entri nella cartella del frontend 
``` bash
cd angular-frontend
```
2. Installi le dipendenze
```in bash 
npm install
```
3. Avii il server di sviluppo Angular:
``` bash
ng build

npm run prod
``` 

**Avvio Test**
Si assicuri di aver avviato manualmente backend e frontend seguendo le istruzioni sopra, dopodichè apra un terminale parallelo in **angular-frontend**, ed esegua:
``` bash
npx playwright test
```