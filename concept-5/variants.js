const controls = document.querySelector('.market-variant-controls');
const variants = [...document.querySelectorAll('[data-market-variant]')];
const observer = new IntersectionObserver(updateControlsVisibility);
const storageKey = 'concept-5.market-variant';
let revealAnchor;

function showVariant(value) {
  observer.disconnect();
  for (const variant of variants) {
    variant.hidden = variant.dataset.marketVariant !== value;
    if (!variant.hidden) {
      revealAnchor = variant.querySelector('.special-heading') ?? variant.firstElementChild;
    }
  }
  observer.observe(revealAnchor);
  updateControlsVisibility();
}

function updateControlsVisibility() {
  const visible = revealAnchor.getBoundingClientRect().top < document.documentElement.clientHeight;
  controls.classList.toggle('is-visible', visible);
  controls.inert = !visible;
}

controls.addEventListener('change', event => {
  const { value } = event.target;
  showVariant(value);
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    // Switching still works when browser storage is unavailable.
  }
});

let selected = controls.querySelector('input:checked');
try {
  const saved = localStorage.getItem(storageKey);
  selected = [...controls.querySelectorAll('input')].find(input => input.value === saved) ?? selected;
} catch {
  // Keep the current selection when browser storage is unavailable.
}
selected.checked = true;
showVariant(selected.value);
controls.hidden = false;
window.addEventListener('scroll', updateControlsVisibility, { passive: true });
window.addEventListener('resize', updateControlsVisibility);
