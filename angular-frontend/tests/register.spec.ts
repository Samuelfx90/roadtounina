import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';

test.describe('Flusso di Registrazione', () => {

  // TEST 10: Validazione Form e Registrazione con Successo
  test('Test 10: Validazione client-side e redirect dopo la registrazione', async ({ page }) => {

    // 1. MOCKING: Intercettiamo la chiamata API al backend per la registrazione
    await page.route('**/register', async (route, request) => {
      // Come imparato prima, ignoriamo i caricamenti di pagine HTML
      if (request.resourceType() === 'document') {
        return route.continue();
      }
      
      // Simuliamo la risposta di successo del backend (201 Created o 200 OK)
      await route.fulfill({
        status: 201,
        json: { message: 'Utente creato con successo' }
      });
    });

    // 2. Navighiamo alla pagina di registrazione
    await page.goto(`${BASE_URL}/register`);

    // --- FASE 1: TEST DELLA VALIDAZIONE (Flusso "Triste") ---
    // Compiliamo il form inserendo intenzionalmente due password diverse
    await page.getByLabel(/Username_/i).fill('NuovoPlayer');
    await page.getByLabel(/Password_/i).fill('PasswordCorretta123');
    await page.getByLabel(/Confirm Pw_/i).fill('PasswordSbagliata000');
    
    // Clicchiamo il pulsante
    await page.getByRole('button', { name: /CONFIRM/i }).click();

    // Verifichiamo che il tuo componente Angular mostri l'errore esatto
    await expect(page.getByText(/LE PASSWORD NON COINCIDONO/i)).toBeVisible();

    // --- FASE 2: TEST DEL SUCCESSO (Flusso "Felice") ---
    // Correggiamo il campo della conferma password per farlo combaciare
    await page.getByLabel(/Confirm Pw_/i).fill('PasswordCorretta123');
    
    // Clicchiamo di nuovo il pulsante (ora il form è valido)
    await page.getByRole('button', { name: /CONFIRM/i }).click();

    // Ci aspettiamo che Angular completi la chiamata e ci reindirizzi alla pagina di login
    await expect(page).toHaveURL(/.*\/login/);
  });

});