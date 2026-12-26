const root = document.documentElement;
const toggle = document.querySelector('#theme');

function setTheme(theme) {
  root.dataset.theme = theme;
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
}

setTheme(root.dataset.theme);
toggle.hidden = false;
toggle.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try {
    localStorage.setItem('aditya-theme', root.dataset.theme);
  } catch { /* The switch still works for this visit. */ }
});

const art = document.querySelector('.art');
const stars = art.querySelector('.stars');
for (let i = 0; i < 86; i++) {
  const star = document.createElement('i');
  const size = i % 9 === 0 ? 3 : 1.5;
  Object.assign(star.style, {
    left: Math.random() * 100 + '%',
    top: Math.random() * 100 + '%',
    width: size + 'px',
    height: size + 'px',
    color: i % 2 ? '#9edfff' : '#bfaaff',
    opacity: .25 + Math.random() * .7
  });
  stars.append(star);
}

const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
function positionArt(x, y) {
  art.style.setProperty('--dx', x * 18 + 'px');
  art.style.setProperty('--dy', y * 18 + 'px');
  art.style.setProperty('--tilt', y * 8 + 'deg');
}
art.addEventListener('pointermove', event => {
  if (!motion.matches || root.dataset.theme !== 'dark') return;
  const rect = art.getBoundingClientRect();
  positionArt((event.clientX - rect.left) / rect.width - .5,
              (event.clientY - rect.top) / rect.height - .5);
});
art.addEventListener('pointerleave', () => positionArt(0, 0));
