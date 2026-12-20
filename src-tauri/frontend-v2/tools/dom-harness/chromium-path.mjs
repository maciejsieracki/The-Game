/**
 * chromium-path.mjs — wspólne wykrywanie przeglądarki dla harnessów Playwright (run-repin-ui*.mjs, run-newgame-current.mjs).
 * Kolejność: (1) jawny argument `--chromium <ścieżka>`; (2) zmienna `CHROMIUM_PATH`; (3) `PLAYWRIGHT_BROWSERS_PATH`
 * (lub `/opt/pw-browsers`) — najnowszy `chromium-<rewizja>/{chrome-linux64/chrome|chrome-linux/chrome}`;
 * (4) `chromium_headless_shell-<rewizja>/chrome-headless-shell-linux64/chrome-headless-shell`.
 * Brak = błąd z listą sprawdzonych ścieżek (EXIT 2 po stronie wołającego). Nie zakłada konkretnej rewizji (dawniej 1194).
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function detectChromium(explicit) {
  if (explicit) return explicit;
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, '/opt/pw-browsers'].filter(Boolean);
  const tried = [];
  for (const root of roots) {
    let names = [];
    try { names = readdirSync(root); } catch { continue; }
    const rev = (n) => Number(n.split('-').pop()) || 0;
    const byRev = (prefix) => names.filter((n) => n.startsWith(prefix + '-')).sort((a, b) => rev(b) - rev(a));
    for (const n of byRev('chromium')) {
      for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
        const p = join(root, n, rel);
        tried.push(p);
        if (existsSync(p)) return p;
      }
    }
    for (const n of byRev('chromium_headless_shell')) {
      const p = join(root, n, 'chrome-headless-shell-linux64/chrome-headless-shell');
      tried.push(p);
      if (existsSync(p)) return p;
    }
  }
  console.error(`Nie znaleziono Chromium (sprawdzono: ${tried.join(', ') || roots.join(', ') || 'brak katalogów'}). Podaj --chromium <ścieżka> albo CHROMIUM_PATH / PLAYWRIGHT_BROWSERS_PATH.`);
  process.exit(2);
}
