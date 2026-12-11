/**
 * Keeps CSS in step with the *visual* viewport.
 *
 * Three things on a phone are not the layout viewport:
 *
 *  - the on-screen keyboard. Chrome Android is told to resize the layout
 *    viewport for it (see the viewport meta tag), so `dvh` shrinks and dialogs
 *    adapt on their own. iOS Safari never resizes the layout viewport — only
 *    the visual one — so a dialog capped at `90dvh` keeps its full height and
 *    its bottom half ends up behind the keyboard.
 *  - the collapsing URL bar, which changes the visible height as you scroll.
 *  - pinch zoom, which scales the visual viewport without reflowing anything.
 *
 * `dvh` covers the URL bar. This module publishes the measured visual height
 * as `--qm-vvh` so CSS can cap dialogs against what the user can actually see,
 * and flags `html.qm-kb` while the keyboard is up.
 *
 * Nothing here runs on a desktop: `visualViewport.height` equals
 * `innerHeight`, so `--qm-vvh` is just the window height and `qm-kb` stays off.
 */

const KEYBOARD_THRESHOLD = 140;

let installed = false;

function isTextEntry(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    // Buttons, checkboxes and ranges do not open a keyboard.
    return !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/.test(type);
  }
  return el.isContentEditable;
}

export function installViewportWatcher(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const root = document.documentElement;
  const vv = window.visualViewport;
  let frame = 0;

  const apply = () => {
    frame = 0;
    const height = vv ? vv.height : window.innerHeight;
    root.style.setProperty('--qm-vvh', `${Math.round(height)}px`);
    // A keyboard is the only thing that makes the visual viewport this much
    // shorter than the layout viewport. Pinch zoom changes height too, but the
    // ratio stays close to 1, so the threshold keeps zoom from tripping it.
    const covered = window.innerHeight - height;
    root.classList.toggle('qm-kb', covered > KEYBOARD_THRESHOLD);
  };

  const schedule = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(apply);
  };

  // `resize` covers the URL bar, rotation and a desktop window drag.
  // `scroll` on the visual viewport covers iOS panning the page up to reveal
  // the focused field while the keyboard is open.
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('orientationchange', schedule, { passive: true });
  vv?.addEventListener('resize', schedule, { passive: true });
  vv?.addEventListener('scroll', schedule, { passive: true });

  // A focused field must not sit under the keyboard. iOS does not fire a
  // resize for the keyboard at all, so this waits for the slide-up animation
  // and then nudges the field into the visible area.
  const onFocusIn = (event: FocusEvent) => {
    const target = event.target as Element | null;
    if (!isTextEntry(target)) return;
    window.setTimeout(() => {
      if (document.activeElement !== target) return;
      const visual = window.visualViewport;
      const rect = target.getBoundingClientRect();
      const visibleBottom = visual ? visual.offsetTop + visual.height : window.innerHeight;
      const visibleTop = visual ? visual.offsetTop : 0;
      if (rect.bottom > visibleBottom - 16 || rect.top < visibleTop + 16) {
        target.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    }, 300);
  };

  document.addEventListener('focusin', onFocusIn);

  apply();
}
