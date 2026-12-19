// Site motion, from the dostal-tools motion kit: the theme spreads from the theme button, and sections below
// the fold rise into place once. Every effect has a still end state and none runs under
// prefers-reduced-motion or <html data-motion="reduce">. Without this script the page shows the same end state.
import { themeWipe, whenVisible, reducedMotion } from './motion-kit.js';

const KEY = 'mst-pages-theme', root = document.documentElement, order = ['auto', 'light', 'dark'];
const mode = () => root.getAttribute('data-theme') || 'auto';
document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
  const label = (m) => { const l = btn.querySelector('.lbl'); if (l) l.textContent = `Theme: ${m}`; btn.setAttribute('aria-label', `Colour theme: ${m}. Change theme`); };
  label(mode());
  btn.addEventListener('click', (event) => {
    const next = order[(order.indexOf(mode()) + 1) % order.length];
    // apply must change the theme synchronously: the wipe snapshots before and after it.
    themeWipe(() => (next === 'auto' ? root.removeAttribute('data-theme') : root.setAttribute('data-theme', next)), { from: event });
    try { next === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, next); } catch {}
    label(next);
  });
});

// Only what starts below the fold waits, so nothing on the first screen ever blinks out.
if (!reducedMotion()) {
  const below = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > innerHeight);
  below.forEach((el) => el.classList.add('rv-wait'));
  below.forEach((el) => whenVisible(el, () => el.classList.replace('rv-wait', 'rv-in'), { threshold: 0.05 }));
  addEventListener('beforeprint', () => below.forEach((el) => el.classList.remove('rv-wait')));
}
