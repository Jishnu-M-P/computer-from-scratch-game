export type Bit = 0 | 1;
export type Gate = 'wire' | 'or' | 'xor' | 'and';

export type HalfAdderResult = {
  sum: Bit;
  carry: Bit;
};

export function evaluateGate(gate: Gate, a: Bit, b: Bit): Bit {
  if (gate === 'wire') return a;
  if (gate === 'or') return (a | b) as Bit;
  if (gate === 'xor') return (a ^ b) as Bit;
  return (a & b) as Bit;
}

export function evaluateHalfAdder(
  sumGate: Gate | undefined,
  carryGate: Gate | undefined,
  a: Bit,
  b: Bit,
): HalfAdderResult {
  return {
    sum: sumGate ? evaluateGate(sumGate, a, b) : 0,
    carry: carryGate ? evaluateGate(carryGate, a, b) : 0,
  };
}

export function isHalfAdderComplete(sumGate: Gate | undefined, carryGate: Gate | undefined): boolean {
  return sumGate === 'xor' && carryGate === 'and';
}
