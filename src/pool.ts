export class Pool<T extends { dead: boolean }> {
  items: T[] = [];
  free: T[] = [];
  add(v: T) {
    const o = Object.assign(this.free.pop() || {}, v) as T;
    this.items.push(o);
    return o;
  }
  sweep() {
    let n = 0;
    for (const o of this.items)
      if (o.dead) this.free.push(o);
      else this.items[n++] = o;
    this.items.length = n;
  }
}
export type Pt = { x: number; y: number };
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const rnd = (n: number) => Math.random() * n;
export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
export type Enemy = Pt & {
  dead: boolean;
  traits: string[];
  flash: number;
  heat: number;
  burn: number;
  stacks: number;
  uid: number;
  id: number;
  hp: number;
  max: number;
  r: number;
  v: number;
  t: number;
  y0: number;
  fire: number;
  hit: number;
  boss: boolean;
  elite: boolean;
  transition: number;
  phase: number;
  weak: number;
  alpha: number;
};
export type Bullet = Pt & {
  dead: boolean;
  vx: number;
  vy: number;
  d: number;
  type: number;
  life: number;
  pierce: number;
  last?: number;
  bounce: boolean;
};
