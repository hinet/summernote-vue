import woff2 from './font/summernote.woff2?url';

const STYLE_ID = 'summernote-icon-font';

/**
 * Vite on Windows rewrites asset urls to `/@fs/E:/...`.
 * Browsers then encode the drive colon (`E:` → `E%3A`), Vite serves HTML
 * for that path, and icon glyphs render as □ (tofu).
 * Fall back to the public `/font/*` copies in that case.
 * In production builds Vite usually inlines the small woff2 as a data: URL.
 */
function fontUrl(imported: string): string {
  if (/\/@fs\/[A-Za-z]:/i.test(imported)) {
    return '/font/summernote.woff2';
  }
  return imported;
}

export function ensureSummernoteFont(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `@font-face{font-family:"summernote";font-style:normal;font-weight:400;font-display:block;src:url("${fontUrl(woff2)}") format("woff2")}`;
  document.head.appendChild(style);
}

ensureSummernoteFont();
