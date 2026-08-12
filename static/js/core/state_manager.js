const portfolioState = {
  position: { x: 0, y: 0 },
  zoom: 1,
  theme: 'dark'
};

function updateState(nextState = {}) {
  Object.assign(portfolioState, nextState);
  return portfolioState;
}

function getCurrentPosition() {
  return { ...portfolioState.position };
}
