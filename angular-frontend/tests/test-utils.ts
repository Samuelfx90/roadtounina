import { APIRequestContext, expect } from '@playwright/test';

export const API_URL = 'http://localhost:3000';
export const BASE_URL = 'http://localhost:4200';

export async function deleteTestUser(
  request: APIRequestContext,
  username: string,
  attempts = 3
): Promise<void> {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await request.delete(`${API_URL}/api/auth/users/${username}`);
      if (res.ok()) return;
    } catch {
      // ritenta
    }
    await new Promise((r) => setTimeout(r, 400 * (i + 1)));
  }
  console.warn(`[Teardown] Impossibile eliminare ${username} dopo ${attempts} tentativi`);
}

export async function registerUser(
  request: APIRequestContext,
  username: string,
  password: string
) {
  const res = await request.post(`${API_URL}/api/auth/register`, {
    data: { username, password },
  });
  expect(res.ok(), `Registrazione fallita per ${username} (status ${res.status()})`).toBeTruthy();
  return res;
}