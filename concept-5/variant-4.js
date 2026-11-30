const special = document.querySelector('.v4-special');
const track = special.querySelector('.v4-special-cards');
const previous = special.querySelector('[data-v4-step="-1"]');
const next = special.querySelector('[data-v4-step="1"]');

function showLastOffer(shifted) {
  if (track.classList.contains('is-shifted') === shifted) return;
  stopOfferTilt(true);
  const focused = document.activeElement;
  track.classList.toggle('is-shifted', shifted);
  previous.disabled = !shifted;
  next.disabled = shifted;

  if (focused === (shifted ? next : previous)) {
    (shifted ? previous : next).focus({ preventScroll: true });
  }
}

previous.addEventListener('click', () => showLastOffer(false));
next.addEventListener('click', () => showLastOffer(true));

let drag;

track.addEventListener('pointerdown', event => {
  if (drag || !event.isPrimary || event.button !== 0) return;
  stopOfferTilt();
  const scale = special.getBoundingClientRect().width / special.offsetWidth;
  drag = { id: event.pointerId, start: event.clientX, scale };
  track.setPointerCapture(event.pointerId);
  track.classList.add('is-dragging');
});

function moveWithDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const distance = (event.clientX - drag.start) / drag.scale;
  if (Math.abs(distance) < 48) return;

  showLastOffer(distance < 0);
  drag.start = event.clientX;
}

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  if (event.type === 'pointerup') moveWithDrag(event);
  drag = null;
  track.classList.remove('is-dragging');
}

track.addEventListener('pointermove', moveWithDrag);
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  track.addEventListener(type, endDrag);
}

const tiltMedia = window.matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)');
const tiltLimits = { rotation: 8, translation: 12, image: 7 };
const returnTimers = new Map();
const tiltProperties = ['x', 'y', 'rx', 'ry', 'image-x', 'image-y'];
let hoveredOffer;
let tiltFrame;
let pointer;

function stopOfferTilt(immediate = false) {
  cancelAnimationFrame(tiltFrame);
  tiltFrame = 0;

  if (hoveredOffer) {
    const offer = hoveredOffer;
    hoveredOffer = null;
    offer.classList.remove('has-tilt');
    for (const property of tiltProperties) offer.style.removeProperty(`--offer-${property}`);
    const duration = parseFloat(getComputedStyle(offer).getPropertyValue('--offer-motion-duration'));
    returnTimers.set(offer, setTimeout(() => {
      offer.classList.remove('is-tilting');
      returnTimers.delete(offer);
    }, duration));
  }

  if (immediate) {
    for (const [offer, timer] of returnTimers) {
      clearTimeout(timer);
      offer.classList.remove('is-tilting');
    }
    returnTimers.clear();
  }
}

function renderOfferTilt() {
  tiltFrame = 0;
  const offer = hoveredOffer;
  const { left, top, width, height } = offer.getBoundingClientRect();
  const x = 2 * (pointer.x - left) / width - 1;
  const y = 2 * (pointer.y - top) / height - 1;
  if (Math.abs(x) > 1 || Math.abs(y) > 1) {
    stopOfferTilt();
    return;
  }

  offer.classList.add('has-tilt');
  offer.style.setProperty('--offer-x', `${x * tiltLimits.translation}px`);
  offer.style.setProperty('--offer-y', `${y * tiltLimits.translation}px`);
  offer.style.setProperty('--offer-rx', `${-y * tiltLimits.rotation}deg`);
  offer.style.setProperty('--offer-ry', `${x * tiltLimits.rotation}deg`);
  offer.style.setProperty('--offer-image-x', `${-x * tiltLimits.image}px`);
  offer.style.setProperty('--offer-image-y', `${-y * tiltLimits.image}px`);
}

track.addEventListener('pointermove', event => {
  if (!tiltMedia.matches || event.pointerType === 'touch' || drag) return;
  const offer = event.target.closest('.v3-offer');
  if (offer !== hoveredOffer) {
    stopOfferTilt();
    if (!offer) return;
    clearTimeout(returnTimers.get(offer));
    returnTimers.delete(offer);
    offer.classList.add('is-tilting');
    hoveredOffer = offer;
  }

  pointer = { x: event.clientX, y: event.clientY };
  if (!tiltFrame) tiltFrame = requestAnimationFrame(renderOfferTilt);
});

track.addEventListener('pointerleave', () => stopOfferTilt());
track.addEventListener('pointercancel', () => stopOfferTilt());
tiltMedia.addEventListener('change', () => stopOfferTilt(true));
