// Rozpoznaje stronę błędu WebKit „Could not connect to 127.0.0.1” — objaw binarki zbudowanej BEZ
// `tauri/custom-protocol` (debug ładuje `devUrl` z tauri.conf.json zamiast wbudowanego frontendu).
// Czysta funkcja (bez DOM i sieci), przetestowana w detect-devurl.test.mjs.
export const DEVURL_MESSAGE = 'binarka ładuje devUrl — zbuduj z custom-protocol (cargo build --locked --features tauri/custom-protocol po npx vite build; patrz README.md)';

const NEEDLE = /could not connect to (?:127\.0\.0\.1|localhost)|couldn['’]t connect to (?:127\.0\.0\.1|localhost)/i;

/** @param {...unknown} texts teksty strony (body.innerText, tytuł, URL) */
export function isDevUrlFailure(...texts) {
  return texts.some((t) => typeof t === 'string' && NEEDLE.test(t));
}
