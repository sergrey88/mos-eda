import { FastAverageColor } from './vendor/fast-average-color-9.6.0.module.js';

const special = document.querySelector('.v2-special');
const track = special.querySelector('.v2-special-track');
const previous = special.querySelector('[data-v2-step="-1"]');
const next = special.querySelector('[data-v2-step="1"]');
const lastSlide = track.children.length - 2;
let slide = 0;

function move(step) {
  slide = Math.min(lastSlide, Math.max(0, slide + step));
  track.style.setProperty('--v2-slide', slide);
  previous.disabled = slide === 0;
  next.disabled = slide === lastSlide;
}

previous.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));

const averageColor = new FastAverageColor();
const productCards = document.querySelectorAll('.v2-products .exclusive-card');

async function setProductBackground(card) {
  const firstPhoto = card.querySelector('.exclusive-card-main');
  try {
    await firstPhoto.decode();
  } catch {
    return;
  }

  const color = averageColor.getColor(firstPhoto, { algorithm: 'simple', silent: true });
  if (!color.error) card.style.setProperty('--v2-product-color', color.hex);
}

Promise.all([...productCards].map(setProductBackground)).then(() => averageColor.destroy());
