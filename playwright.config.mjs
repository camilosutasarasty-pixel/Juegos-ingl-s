// Las pruebas abren el sitio dentro de una subcarpeta, como en GitHub Pages:
// así se nota si alguna dirección no es relativa. En las pruebas usa page.goto('./').
import { basename } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Otro puerto, si el 8123 está ocupado: PUERTO=8200 npm run probar
const puerto = Number(process.env.PUERTO) || 8123;
const url = `http://127.0.0.1:${puerto}/${basename(import.meta.dirname)}/`;

export default defineConfig({
  testDir: 'pruebas',
  timeout: 120_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'celular', use: { ...devices['Pixel 5'] } }],
  webServer: { command: `python3 -m http.server ${puerto} --bind 127.0.0.1 --directory ..`, url, reuseExistingServer: false },
});
