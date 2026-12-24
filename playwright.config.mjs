// Las pruebas abren el sitio dentro de una subcarpeta, como en GitHub Pages:
// así se nota si alguna dirección no es relativa. En las pruebas usa page.goto('./').
import { basename } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const url = `http://127.0.0.1:8123/${basename(import.meta.dirname)}/`;

export default defineConfig({
  testDir: 'pruebas',
  timeout: 120_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'celular', use: { ...devices['Pixel 5'] } }],
  webServer: { command: 'python3 -m http.server 8123 --bind 127.0.0.1 --directory ..', url, reuseExistingServer: !process.env.CI },
});
