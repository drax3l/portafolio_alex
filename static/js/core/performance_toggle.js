document.addEventListener('DOMContentLoaded', () => {
  const perfBtn = document.getElementById('perf-toggle-btn');
  if (!perfBtn) return;

  const iconOn = perfBtn.querySelector('.perf-icon-on');
  const iconOff = perfBtn.querySelector('.perf-icon-off');
  
  let performanceMode = localStorage.getItem('perf-mode') === 'eco';

  const updatePerformanceMode = () => {
    if (performanceMode) {
      document.body.classList.add('eco-mode');
      if (iconOn) iconOn.style.display = 'none';
      if (iconOff) iconOff.style.display = 'block';
      perfBtn.setAttribute('aria-pressed', 'true');
      perfBtn.title = "Activar animaciones de fondo";
      
      // Si el canvas existe, decirle que se detenga
      if (window.backgroundCanvasInstance) {
        window.backgroundCanvasInstance.stop();
      }
    } else {
      document.body.classList.remove('eco-mode');
      if (iconOn) iconOn.style.display = 'block';
      if (iconOff) iconOff.style.display = 'none';
      perfBtn.setAttribute('aria-pressed', 'false');
      perfBtn.title = "Alternar animaciones de fondo (Modo Eco)";
      
      // Si el canvas existe, decirle que se reanude
      if (window.backgroundCanvasInstance) {
        window.backgroundCanvasInstance.start();
      }
    }
  };

  // Inicializar
  updatePerformanceMode();

  perfBtn.addEventListener('click', () => {
    performanceMode = !performanceMode;
    localStorage.setItem('perf-mode', performanceMode ? 'eco' : 'high');
    updatePerformanceMode();
  });
});
