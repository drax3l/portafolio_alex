function generateLSystem(axiom, iterations, rules) {
  let current = axiom;

  for (let i = 0; i < iterations; i += 1) {
    let next = '';

    for (const symbol of current) {
      next += rules[symbol] || symbol;
    }

    current = next;
  }

  return current;
}
