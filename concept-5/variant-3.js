import { FastAverageColor } from './vendor/fast-average-color-9.6.0.module.js';

const special = document.querySelector('.v3-special');
const track = special.querySelector('.v3-special-cards');
const cards = [...track.querySelectorAll('.v3-offer')];
const controls = [...special.querySelectorAll('[data-v3-step]')];
const middle = Math.floor(cards.length / 2);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const enteringAnimations = new WeakMap();
const edgeTiming = { duration: 360, easing: 'ease' };

function moveOffers(step) {
  for (const card of cards) {
    const position = Number(card.dataset.slot) + middle - step;
    const nextSlot = (position + cards.length) % cards.length - middle;

    if (!reducedMotion.matches && Math.abs(position - middle) > middle) {
      const current = getComputedStyle(card);
      const start = { transform: current.transform, opacity: current.opacity };
      const leaving = card.cloneNode(true);
      leaving.inert = true;
      leaving.classList.add('v3-offer--wrapping');
      card.before(leaving);
      const exit = leaving.animate([start, edgeFrame(-step)], edgeTiming);
      exit.onfinish = () => leaving.remove();
      exit.oncancel = () => leaving.remove();

      enteringAnimations.get(card)?.cancel();
      card.classList.add('v3-offer--wrapping');
      card.dataset.slot = nextSlot;
      const entering = card.animate([edgeFrame(step), {}], edgeTiming);
      enteringAnimations.set(card, entering);
      entering.onfinish = () => {
        enteringAnimations.delete(card);
        card.classList.remove('v3-offer--wrapping');
      };
      continue;
    }

    enteringAnimations.get(card)?.cancel();
    enteringAnimations.delete(card);
    card.classList.remove('v3-offer--wrapping');
    card.dataset.slot = nextSlot;
  }
}

for (const control of controls) {
  control.addEventListener('click', () => moveOffers(Number(control.dataset.v3Step)));
}

let drag;

track.addEventListener('pointerdown', event => {
  if (drag || event.pointerType !== 'mouse' || event.button !== 0) return;
  if (!event.target.closest('.v3-offer')) return;

  const scale = special.getBoundingClientRect().width / special.offsetWidth;
  drag = { id: event.pointerId, start: event.clientX, scale, moved: false };
  track.setPointerCapture(event.pointerId);
  track.classList.add('is-dragging');
  event.preventDefault();
});

function moveWithDrag(event) {
  if (drag?.id !== event.pointerId || drag.moved) return;
  const distance = (event.clientX - drag.start) / drag.scale;
  if (Math.abs(distance) < 48) return;

  drag.moved = true;
  moveOffers(-Math.sign(distance));
}

track.addEventListener('pointermove', moveWithDrag);

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  if (event.type === 'pointerup') moveWithDrag(event);
  drag = null;
  track.classList.remove('is-dragging');
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  track.addEventListener(type, endDrag);
}

function edgeFrame(direction) {
  return {
    transform: `translateX(calc(-50% + ${direction * 720}px)) scale(.48)`,
    opacity: 0,
  };
}

const productCards = document.querySelectorAll('.v3-products .exclusive-card');
const averageColor = new FastAverageColor();
const descriptionObserver = new ResizeObserver(entries => {
  for (const { target, contentRect } of entries) {
    if (contentRect.width === 0) continue;
    const lineHeight = parseFloat(getComputedStyle(target.firstElementChild).lineHeight);
    const lines = Math.floor(contentRect.height / lineHeight);
    target.style.setProperty('--v3-description-lines', Math.max(1, lines));
  }
});

async function setProductBackground(card) {
  const photo = card.querySelector('.exclusive-card-main');
  try {
    await photo.decode();
  } catch {
    return;
  }

  const color = averageColor.getColor(photo, { algorithm: 'simple', silent: true });
  if (!color.error) card.style.setProperty('--v3-product-color', color.hex);
}

for (const card of productCards) {
  descriptionObserver.observe(card.querySelector('.v3-product-description'));
}

Promise.all([...productCards].map(setProductBackground)).then(() => averageColor.destroy());
