window.addEventListener('load', () => {
  const loadingScreen = document.getElementById('loading-screen');
  const progressBar = document.getElementById('loading-progress');
  const loadingText = document.getElementById('loading-text');
  
  if (!loadingScreen) return;

  // Simular un progreso rápido de inicialización
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 30;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
      
      loadingText.textContent = "¡Listo!";
      if (progressBar) progressBar.style.width = '100%';
      
      // Añadir un pequeño retraso antes de ocultar
      setTimeout(() => {
        loadingScreen.classList.add('fade-out');
        setTimeout(() => {
          loadingScreen.style.display = 'none';
        }, 800); // Wait for transition
      }, 400);
    } else {
      if (progressBar) progressBar.style.width = `${progress}%`;
      if (progress > 50 && progress < 80) {
        loadingText.textContent = "Cargando componentes...";
      } else if (progress >= 80) {
        loadingText.textContent = "Renderizando espacio...";
      }
    }
  }, 100);
});
