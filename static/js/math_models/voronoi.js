function voronoiCell(point, sites) {
  if (!sites || sites.length === 0) {
    return null;
  }

  let nearest = sites[0];
  let minDistance = Infinity;

  for (const site of sites) {
    const dx = point.x - site.x;
    const dy = point.y - site.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < minDistance) {
      minDistance = distance;
      nearest = site;
    }
  }

  return nearest;
}
