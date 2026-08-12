document.addEventListener('DOMContentLoaded', () => {
  const terminalBtn = document.getElementById('open-terminal-btn');
  const terminalModal = document.getElementById('terminal-modal');
  const closeBtn = document.getElementById('close-terminal');

  if (!terminalBtn || !terminalModal) return;

  const openTerminal = () => {
    terminalModal.showModal();
    // Re-trigger animation if needed
    const body = terminalModal.querySelector('.modal-terminal__body');
    if (body) {
      body.style.animation = 'none';
      body.offsetHeight; // trigger reflow
      body.style.animation = null;
    }
  };

  const closeTerminal = () => {
    terminalModal.close();
  };

  terminalBtn.addEventListener('click', openTerminal);
  
  if (closeBtn) {
    closeBtn.addEventListener('click', closeTerminal);
  }

  // Clic fuera del modal para cerrar
  terminalModal.addEventListener('click', (e) => {
    const dialogDimensions = terminalModal.getBoundingClientRect();
    if (
      e.clientX < dialogDimensions.left ||
      e.clientX > dialogDimensions.right ||
      e.clientY < dialogDimensions.top ||
      e.clientY > dialogDimensions.bottom
    ) {
      closeTerminal();
    }
  });

  // Atajo de teclado (`)
  document.addEventListener('keydown', (e) => {
    if (e.key === '`' || e.key === 'º') {
      if (terminalModal.open) {
        closeTerminal();
      } else {
        openTerminal();
      }
    }
  });
});
