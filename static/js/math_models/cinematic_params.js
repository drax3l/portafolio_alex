function computeVelocity(distance, time) {
  if (!time || time <= 0) return 0;
  return distance / time;
}

function computeScrollProgress(current, total) {
  if (!total || total <= 0) return 0;
  return Math.min(Math.max(current / total, 0), 1);
}
