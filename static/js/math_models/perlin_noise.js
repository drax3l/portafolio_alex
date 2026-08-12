function perlinNoise2D(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function smoothNoise(x, y) {
  const n1 = perlinNoise2D(x, y);
  const n2 = perlinNoise2D(x + 1, y + 1);
  return (n1 + n2) / 2;
}
