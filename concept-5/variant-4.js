const special = document.querySelector('.v4-special');
const track = special.querySelector('.v4-special-cards');
const previous = special.querySelector('[data-v4-step="-1"]');
const next = special.querySelector('[data-v4-step="1"]');

function showLastOffer(shifted) {
  if (track.classList.contains('is-shifted') === shifted) return;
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
