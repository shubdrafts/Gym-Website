// U CAN lettering redrawn as vectors from the gym's own logo. Units: 100 = cap height.
const G = {
  U: [104, 'M0 0H34V4Q28 5 28 11V60C28 73 36 80 52 80S75 73 75 60V11Q75 5 69 4V0H104V4Q99 5 99 11V60C99 86 82 100 52 100S4 86 4 60V11Q4 5 0 4Z'],
  C: [100, 'M15 0H100V22H27Q23 22 23 26V74Q23 78 27 78H100V100H15Q0 100 0 85V15Q0 0 15 0Z'],
  A: [100, 'M15 0H85Q100 0 100 15V100H77V74H23V100H0V15Q0 0 15 0ZM27 21Q23 21 23 25V53H77V25Q77 21 73 21Z'],
  N: [101, 'M0 0H26L78 65V0H101V100H75L23 35V100H0Z'],
};
const GAP = 18, CAN = 301 + GAP * 2;
const can = (x, y, k = 1) => ['C', 'A', 'N'].map((c, i) => ({ d: G[c][1], x: x + i * (100 + GAP) * k, y, k }));
// wide: a double-height U with CAN tucked beside its foot. tall: U over CAN, stacked like the sign.
export const lockup = (tall) => tall
  ? { w: CAN, h: 412, letters: [{ d: G.U[1], x: (CAN - 104 * 2.5) / 2, y: 0, k: 2.5 }, ...can(0, 272)], tag: { x: 0, y: 406, w: CAN } }
  : { w: 230 + CAN, h: 200, letters: [{ d: G.U[1], x: 0, y: 0, k: 2 }, ...can(230, 100)], tag: { x: 230, y: 82, w: CAN } };
export function mountLogos() {
  const l = [{ d: G.U[1], x: 0, y: 0, k: 1 }, ...can(124, 0)];
  document.querySelectorAll('svg[data-logo]').forEach((s) => {
    s.setAttribute('viewBox', `0 0 ${124 + CAN} 100`);
    s.innerHTML = l.map((g) => `<path fill-rule="evenodd" transform="translate(${g.x} 0)" d="${g.d}"/>`).join('');
  });
}
