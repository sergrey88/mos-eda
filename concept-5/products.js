for (const card of document.querySelectorAll('.exclusive-card')) {
  const frames = [...card.querySelectorAll('.exclusive-card-frame')];
  if (frames.length < 2) continue;

  const indicators = [...card.querySelectorAll('.exclusive-card-pagination span')];
  const content = card.querySelector('.exclusive-card-content');
  const photoArea = card.querySelector('[data-photo-hover-area]');
  let current = 0;

  function showPhoto(index) {
    if (index === current) return;
    frames[current].classList.remove('is-active');
    indicators[current].classList.remove('is-active');
    current = index;
    frames[current].classList.add('is-active');
    indicators[current].classList.add('is-active');
  }

  card.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    if (photoArea ? !photoArea.contains(event.target) : event.clientY >= content.getBoundingClientRect().top) {
      showPhoto(0);
      return;
    }

    const { left, width } = (photoArea || card).getBoundingClientRect();
    const index = Math.floor((event.clientX - left) / width * frames.length);
    showPhoto(Math.max(0, Math.min(frames.length - 1, index)));
  });

  card.addEventListener('pointerleave', () => showPhoto(0));
}
