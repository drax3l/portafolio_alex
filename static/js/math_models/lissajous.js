function lissajousPoint(t, a, b, delta) {
  const x = Math.sin(a * t + delta);
  const y = Math.sin(b * t);
  return { x, y };
}

function traceLissajous(iterations, a, b, delta) {
  return Array.from({ length: iterations }, (_, index) => {
    const t = (index / iterations) * Math.PI * 2;
    return lissajousPoint(t, a, b, delta);
  });
}
