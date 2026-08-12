document.addEventListener('DOMContentLoaded', () => {
  const navLinks = document.querySelectorAll('.hud-button');

  navLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = link.getAttribute('href');
      if (!target || !target.startsWith('#')) return;

      event.preventDefault();
      const section = document.querySelector(target);
      if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
});
