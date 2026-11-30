if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) reveal(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });

  function reveal(section) {
    section.classList.replace('is-reveal-pending', 'is-revealed');
    observer.unobserve(section);
  }

  for (const section of document.querySelectorAll('[data-scroll-reveal]')) {
    section.classList.add('is-reveal-pending');
    section.addEventListener('focusin', () => reveal(section), { once: true });
    observer.observe(section);
  }
}
