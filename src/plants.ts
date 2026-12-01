// The glowing garden on the floor of the tank: tall ribbons of kelp with
// luminous bulbs, anemones with pulsing tips, and branching fan coral. Every
// plant sways on its own clock, leans away from the pointer and whips about
// when the vortex is stirred.

const TAU = Math.PI * 2;
type Plant = { x: number; kind: 0 | 1 | 2; height: number; hue: number; phase: number; count: number; width: number; seed: number };
export type GardenFrame = { width: number; height: number; time: number; vortex: number; hues: number[]; pointer: { x: number; y: number } };

const rand = (seed: number) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const color = (hue: number, alpha: number, light = 62) => `hsla(${hue}, 100%, ${light}%, ${alpha})`;

const plants: Plant[] = [];
for (let i = 0; i < 34; i++) {
  const r = (k: number) => rand(i * 9.13 + k);
  const kind = (r(1) < .42 ? 0 : r(1) < .74 ? 1 : 2) as Plant['kind'];
  plants.push({
    x: (i + .5 + (r(2) - .5) * .9) / 34,
    kind,
    height: kind === 0 ? .2 + r(3) * .24 : kind === 1 ? .06 + r(3) * .06 : .1 + r(3) * .09,
    hue: Math.floor(r(4) * 5),
    phase: r(5) * TAU,
    count: kind === 1 ? 9 + Math.floor(r(6) * 7) : 0,
    width: 11 + r(7) * 11,
    seed: i,
  });
}
// Short plants in front, tall kelp behind.
plants.sort((a, b) => b.height - a.height);

export function drawGarden(ctx: CanvasRenderingContext2D, frame: GardenFrame) {
  const { width, height, time, vortex, hues, pointer } = frame;
  const floor = height * .995;
  const compact = width < 700;
  const stir = 1 + Math.min(vortex, 3) * .8;
  // A soft glowing seabed.
  const bed = ctx.createLinearGradient(0, height * .82, 0, height);
  bed.addColorStop(0, color(hues[0]!, 0, 30)); bed.addColorStop(1, color(hues[0]!, .12, 30));
  ctx.fillStyle = bed; ctx.fillRect(0, height * .82, width, height * .18);
  ctx.save();
  ctx.globalAlpha = .33;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const plant of plants) {
    const baseX = plant.x * width;
    // Keep tall growth low beneath the headline on the left.
    const shrink = !compact && plant.x < .42 ? .55 : 1;
    const h = plant.height * height * shrink * (compact ? .8 : 1);
    const hue = hues[plant.hue]!;
    const lean = (u: number) => {
      const sway = Math.sin(time * .55 * stir + plant.phase + u * 2.4) * 18 * stir + Math.sin(time * 1.3 + plant.phase * 2 + u * 5) * 4;
      const dx = baseX - pointer.x, dy = (floor - h * u) - pointer.y;
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 170);
      return (sway + Math.sign(dx || 1) * near * 70) * u * u;
    };
    if (plant.kind === 0) drawKelp(ctx, plant, baseX, floor, h, hue, time, lean);
    else if (plant.kind === 1) drawAnemone(ctx, plant, baseX, floor, h, hue, time, lean);
    else drawCoral(ctx, plant, baseX, floor, h, hue, time, lean);
  }
  ctx.restore();
}

function drawKelp(ctx: CanvasRenderingContext2D, plant: Plant, x: number, floor: number, h: number, hue: number, time: number, lean: (u: number) => number) {
  const steps = 26, left: [number, number][] = [], right: [number, number][] = [], spine: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const sx = x + lean(u), sy = floor - h * u;
    const w = plant.width * (1 - u * .75) * (.75 + .25 * Math.sin(u * 14 - time * 2 + plant.phase));
    const ripple = Math.sin(u * 22 - time * 3 + plant.phase) * w * .35;
    spine.push([sx, sy]); left.push([sx - w + ripple, sy]); right.push([sx + w + ripple, sy]);
  }
  const fill = ctx.createLinearGradient(0, floor, 0, floor - h);
  fill.addColorStop(0, color(hue, .1, 25)); fill.addColorStop(.6, color(hue, .42, 50)); fill.addColorStop(1, color(hue + 30, .7, 68));
  ctx.beginPath();
  left.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i]![0], right[i]![1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  // Fronds peeling off both sides, fluttering out of step with the stalk.
  for (let i = 3; i < steps - 1; i += 2) {
    const [px, py] = spine[i]!, u = i / steps, side = i % 4 === 1 ? 1 : -1;
    const flutter = Math.sin(time * 2.4 + i * .8 + plant.phase) * .35;
    const len = plant.width * (2.4 - u * 1.3), angle = -Math.PI / 2 + side * (1.05 + flutter);
    const tx = px + Math.cos(angle) * len, ty = py + Math.sin(angle) * len;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + Math.cos(angle - side * .5) * len * .6, py + Math.sin(angle - side * .5) * len * .6 + 6, tx, ty);
    ctx.quadraticCurveTo(px + Math.cos(angle + side * .4) * len * .5, py + Math.sin(angle + side * .4) * len * .5 - 4, px, py);
    ctx.fillStyle = color(hue + u * 40, .2 + u * .4, 45 + u * 20); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath(); spine.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
  ctx.strokeStyle = color(hue + 20, .45, 72); ctx.lineWidth = 1.2; ctx.stroke();
  // Luminous bulbs that pulse one after another up the stalk.
  for (let i = 5; i < steps; i += 5) {
    const [px, py] = spine[i]!, pulse = .5 + .5 * Math.sin(time * 2.2 - i * .4 + plant.phase);
    glowDot(ctx, px + (i % 10 ? 7 : -7), py, 2.2 + pulse * 1.6, hue + 40, .45 + pulse * .45);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawAnemone(ctx: CanvasRenderingContext2D, plant: Plant, x: number, floor: number, h: number, hue: number, time: number, lean: (u: number) => number) {
  const top = floor - h * .25;
  ctx.fillStyle = color(hue, .35, 35);
  ctx.beginPath(); ctx.ellipse(x, floor - h * .1, h * .22, h * .2, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < plant.count; i++) {
    const spread = (i / (plant.count - 1) - .5) * 2.3;
    const wiggle = Math.sin(time * 1.6 + i * 1.3 + plant.phase) * .25;
    const angle = -Math.PI / 2 + spread * .7 + wiggle;
    const len = h * (.75 + .25 * Math.sin(i * 2.1 + plant.seed));
    const tipX = x + Math.cos(angle) * len + lean(1) * .6, tipY = top + Math.sin(angle) * len;
    const midX = x + Math.cos(angle - wiggle) * len * .5, midY = top + Math.sin(angle - wiggle) * len * .55;
    const g = ctx.createLinearGradient(x, top, tipX, tipY);
    g.addColorStop(0, color(hue, .35, 40)); g.addColorStop(1, color(hue + 50, .9, 70));
    ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.strokeStyle = g; ctx.lineWidth = 3.2 - i % 3 * .6; ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = .5 + .5 * Math.sin(time * 3 + i + plant.phase);
    glowDot(ctx, tipX, tipY, 2.4 + pulse * 1.8, hue + 50, .55 + pulse * .45);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawCoral(ctx: CanvasRenderingContext2D, plant: Plant, x: number, floor: number, h: number, hue: number, time: number, lean: (u: number) => number) {
  const branch = (bx: number, by: number, angle: number, length: number, depth: number, u: number) => {
    const bend = lean(Math.min(1, u + .25)) * .012;
    const a = angle + bend + Math.sin(time * .9 + plant.phase + depth) * .04;
    const ex = bx + Math.cos(a) * length, ey = by + Math.sin(a) * length;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey);
    ctx.strokeStyle = color(hue + depth * 12, .3 + depth * .12, 45 + depth * 6); ctx.lineWidth = Math.max(.8, 4.5 - depth * 1.1); ctx.stroke();
    if (depth >= 4) {
      ctx.globalCompositeOperation = 'lighter';
      glowDot(ctx, ex, ey, 1.8, hue + 60, .5 + .4 * Math.sin(time * 2.5 + ex * .05));
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    const split = .38 + rand(plant.seed * 3.1 + depth + bx * .01) * .22;
    branch(ex, ey, a - split, length * .74, depth + 1, u + .25);
    branch(ex, ey, a + split, length * .74, depth + 1, u + .25);
  };
  branch(x, floor, -Math.PI / 2, h * .34, 0, 0);
}

function glowDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hue: number, alpha: number) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
  halo.addColorStop(0, color(hue, alpha, 80)); halo.addColorStop(.3, color(hue, alpha * .4, 60)); halo.addColorStop(1, color(hue, 0, 40));
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, TAU); ctx.fill();
}
