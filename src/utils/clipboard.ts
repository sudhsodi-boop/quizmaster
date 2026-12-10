/**
 * Copy text to the clipboard with a graceful fallback.
 *
 * `navigator.clipboard` is unavailable in non-secure contexts (plain http on a
 * LAN address) and can reject when the document lacks permission or focus.
 * Falling back to a hidden textarea + `execCommand('copy')` keeps the Copy
 * buttons working in those cases instead of throwing an unhandled rejection.
 */
export function copyText(text: string): Promise<boolean> {
  const legacyCopy = (): boolean => {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  };

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => legacyCopy()
    );
  }
  return Promise.resolve(legacyCopy());
}
