import { PageFlip } from './vendor/page-flip.module.js';

const carousel = document.querySelector('.special-carousel');
const book = carousel.querySelector('.offer-book');
const slides = [...book.querySelectorAll('.offer')];
const buttons = [...carousel.querySelectorAll('.offer-pagination button')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const slideDuration = 5000;
const pageWidth = 720;
const pagesPerSpread = 2;
let current = 0;
let timer;
let visible = false;
let drag;

const pageFlip = new PageFlip(book, {
  width: pageWidth,
  height: 480,
  size: 'fixed',
  usePortrait: false,
  showCover: false,
  startPage: pagesPerSpread,
  autoSize: false,
  useMouseEvents: false,
  flippingTime: 850,
  maxShadowOpacity: .4,
});

function stopTimer() {
  clearTimeout(timer);
  carousel.classList.remove('is-running');
}

function restartTimer() {
  stopTimer();
  if (!visible || document.hidden || drag || pageFlip.getState() !== 'read') return;

  // Restart the progress bar even when the current indicator is clicked.
  void carousel.offsetWidth;
  carousel.classList.add('is-running');
  timer = setTimeout(() => {
    if (reducedMotion.matches) {
      selectSlide((current + 1) % slides.length);
      return;
    }
    stopTimer();
    pageFlip.flipNext('bottom');
  }, slideDuration);
}

function selectSlide(index) {
  if (pageFlip.getState() !== 'read') return;
  if (index === current) {
    restartTimer();
    return;
  }

  stopTimer();
  const targetPage = (index + 1) * pagesPerSpread;
  if (reducedMotion.matches) {
    pageFlip.turnToPage(targetPage);
    restartTimer();
  } else if (index === (current + 1) % slides.length) {
    pageFlip.flipNext('bottom');
  } else if (index === (current - 1 + slides.length) % slides.length) {
    pageFlip.flipPrev('bottom');
  } else {
    pageFlip.flip(targetPage, 'bottom');
  }
}

pageFlip.on('flip', ({ data: pageIndex }) => {
  buttons[current].removeAttribute('aria-current');
  slides[current].inert = true;
  current = (Math.floor(pageIndex / pagesPerSpread) - 1 + slides.length) % slides.length;
  buttons[current].setAttribute('aria-current', 'true');
  slides[current].inert = false;
});

pageFlip.on('changeState', ({ data: state }) => {
  if (state !== 'read') return;
  queueMicrotask(() => {
    const pageIndex = pageFlip.getCurrentPageIndex();
    if (pageIndex === 0 || pageIndex === (slides.length + 1) * pagesPerSpread) {
      pageFlip.turnToPage((current + 1) * pagesPerSpread);
    }
    restartTimer();
  });
});

const pages = slides.flatMap((slide, index) => {
  const left = document.createElement('div');
  const right = document.createElement('div');
  left.className = 'offer-page offer-page--left';
  right.className = 'offer-page offer-page--right';
  left.setAttribute('aria-hidden', 'true');
  const leftArtwork = slide.cloneNode(true);
  leftArtwork.querySelector('.offer-details').remove();
  leftArtwork.hidden = false;
  slide.hidden = false;
  slide.inert = index !== current;
  left.append(leftArtwork);
  right.append(slide);
  return [left, right];
});
function copySpread(spread) {
  return spread.map(page => {
    const copy = page.cloneNode(true);
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  });
}

// Bookend copies let the turn continue in either direction across the loop.
pageFlip.loadFromHTML([
  ...copySpread(pages.slice(-pagesPerSpread)),
  ...pages,
  ...copySpread(pages.slice(0, pagesPerSpread)),
]);

function pagePoint(event) {
  const rect = book.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * book.offsetWidth / rect.width,
    y: (event.clientY - rect.top) * book.offsetHeight / rect.height,
  };
}

book.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || drag ||
      event.target.closest('a[href], button:not(:disabled)')) return;

  // A grab can happen as the timer starts turning a leaf. Finish that turn
  // before assigning the mouse to the next gesture.
  if (pageFlip.getState() !== 'read') pageFlip.getRender().finishAnimation();
  if (pageFlip.getState() !== 'read') return;

  drag = { id: event.pointerId, start: pagePoint(event), direction: 0 };
  stopTimer();
  book.setPointerCapture(event.pointerId);
  book.classList.add('is-dragging');
  event.preventDefault();
});

book.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id) return;
  const point = pagePoint(event);
  const delta = point.x - drag.start.x;
  if (!drag.direction) {
    if (Math.abs(delta) < 8) return;
    drag.direction = Math.sign(delta);
    if (reducedMotion.matches) return;
    drag.edge = drag.direction < 0 ? book.offsetWidth - 1 : 1;
    // Start at the leaf's outer edge even when the mouse grabs the artwork in the middle.
    pageFlip.startUserTouch({ x: drag.edge, y: drag.start.y });
    pageFlip.userMove({ x: drag.edge + 8 * drag.direction, y: drag.start.y }, false);
  }
  if (drag.edge === undefined) return;
  pageFlip.userMove({ x: drag.edge + delta, y: point.y }, false);
});

function endDrag(event) {
  if (event.pointerId !== drag?.id) return;
  const { direction } = drag;
  drag = undefined;
  book.classList.remove('is-dragging');
  if (!direction) {
    restartTimer();
    return;
  }

  const point = pagePoint(event);
  pageFlip.userStop(point, true);
  const controller = pageFlip.getFlipController();
  const fold = controller.getCalculation();
  if (!fold) {
    selectSlide((current - direction + slides.length) % slides.length);
    return;
  }
  const { height } = pageFlip.getBoundsRect();
  const complete = event.type !== 'pointercancel';
  controller.animateFlippingTo(fold.getPosition(), {
    x: complete ? -pageWidth : pageWidth,
    y: fold.getCorner() === 'bottom' ? height : 0,
  }, complete);
}

// Listen above the flipping leaves, since the pointer target can change mid-turn.
window.addEventListener('pointerup', endDrag, true);
window.addEventListener('pointercancel', endDrag, true);
book.addEventListener('lostpointercapture', endDrag);
book.addEventListener('dragstart', event => event.preventDefault());

buttons.forEach((button, index) => {
  button.addEventListener('click', () => selectSlide(index));
});

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  restartTimer();
}).observe(carousel);

document.addEventListener('visibilitychange', restartTimer);
