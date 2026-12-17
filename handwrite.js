// Makes the small section labels "write themselves" in cursive when they scroll into view.
(function () {
  // Functional dashboard labels and live dates must remain readable immediately.
  const labels = [...document.querySelectorAll('.eyebrow, .mono.red, .quote-band > .mono')].filter(label => !label.closest('.school-day') && label.id !== 'lunch-menu-link' && !label.matches('a[href^="https://www.fessenden.org/athletics/"]'));
  if (!labels.length) return;

  labels.forEach((label) => {
    const text = label.textContent.trim();
    if (!text) return;
    label.classList.add('hw');
    label.textContent = '';
    const ink = document.createElement('span');
    ink.className = 'hw-ink';
    ink.textContent = text;
    // Longer labels take longer to write, like a real pen.
    ink.style.setProperty('--hw-dur', `${Math.min(0.5 + text.length * 0.08, 3)}s`);
    label.appendChild(ink);
  });

  const write = (el) => el.classList.add('hw-go');

  if (!('IntersectionObserver' in window)) {
    labels.forEach(write);
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        write(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  labels.forEach((el) => io.observe(el));
})();
