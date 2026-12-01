import './style.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Missing aquarium mount');
const icons = {
  food: '<path d="m4 15 5-5 5 5-5 5zM15 4l3-3 3 3-3 3zM16 12h4m-2-2v4M3 5h4M5 3v4"/>',
  vortex: '<path d="M20 10a8 8 0 1 0-3 9c4-3 3-9-1-11-3-2-7 0-7 3s4 4 5 2"/>',
  palette: '<circle cx="12" cy="12" r="8"/><path d="M12 4c5 7-5 9 0 16M5 8l14 8M5 16l14-8"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  sound: '<path d="m11 5-5 4H3v6h3l5 4zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
  muted: '<path d="m11 5-5 4H3v6h3l5 4zM16 9l5 6m0-6-5 6"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
};
const icon = (name: keyof typeof icons) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
app.innerHTML = `
  <div class="aquarium" id="aquarium">
    <canvas id="tank" tabindex="0" aria-label="Glowing psychedelic aquarium. Click or tap the water to feed the fish. Keyboard: F feeds, V makes a vortex, C changes colors, Space pauses."></canvas>
    <div class="grain" aria-hidden="true"></div>
    <header class="masthead">
      <a class="wordmark" href="./" aria-label="Oddwater home"><svg viewBox="0 0 42 32" aria-hidden="true"><path d="M3 16C12 1 28 1 35 16 28 31 12 31 3 16Zm32 0 6-7v14z"/><circle cx="24" cy="13" r="2"/><path d="M10 16h8"/></svg>ODDWATER<span>✳</span></a>
      <span class="masthead-caption">A SMALL ESCAPE FROM THE ORDINARY</span>
    </header>
    <section class="intro" aria-labelledby="title">
      <p class="eyebrow"><span></span> LIVING FISHTANK · DAY 01</p>
      <h1 id="title">Something<br>in the <em>water.</em></h1>
      <p class="intro-copy">Drift a little. Feed the curious.<br>See where the current takes you.</p>
      <span class="annotation"><svg viewBox="0 0 70 40" aria-hidden="true"><path d="M2 32Q28 39 61 8m-14 3 17-6-4 18"/></svg>touch the water</span>
    </section>
    <div class="water-label" aria-hidden="true"><span class="orbit-mark">✳</span> NO TWO MOMENTS<br> IN THE SAME OCEAN.</div>
    <div class="depth-marker" aria-hidden="true"><span>THE DEEPER YOU GO</span><i></i><span>THE STRANGER IT GETS</span></div>
    <div class="bottom-ui">
      <div class="tank-status"><span class="pulse"></span><span id="mood">DRIFTING IN THE COSMIC REEF</span><span class="population">24 little wanderers</span></div>
      <nav class="controls" aria-label="Aquarium controls">
        <button id="feed" title="Feed the fish (F)">${icon('food')}<span>Feed the fish</span><kbd>F</kbd></button>
        <button id="vortex" title="Create a spiral current (V)">${icon('vortex')}<span>Make a vortex</span><kbd>V</kbd></button>
        <span class="divider"></span>
        <button id="palette" title="Change the color palette (C)">${icon('palette')}<span id="palette-name">Cosmic reef</span></button>
        <span class="divider"></span>
        <button id="pause" class="icon-button" aria-label="Pause animation" aria-pressed="false" title="Pause animation (Space)">${icon('pause')}</button>
        <button id="sound" class="icon-button" aria-label="Turn ambient sound on" aria-pressed="false" title="Ambient sound">${icon('muted')}</button>
        <button id="fullscreen" class="icon-button" aria-label="Enter fullscreen" title="Fullscreen">${icon('expand')}</button>
      </nav>
      <footer><span>AQUARIUM / ALTERED STATE</span><p id="message" role="status" aria-live="polite">No rush. You're on aquarium time.</p><span>BUILT TO GET A LITTLE LOST.</span></footer>
    </div>
  </div>`;

const canvas = document.querySelector<HTMLCanvasElement>('#tank')!;
const ctx = canvas.getContext('2d', { alpha: false })!;
const aquarium = document.querySelector<HTMLElement>('#aquarium')!;
const message = document.querySelector<HTMLElement>('#message')!;
const mood = document.querySelector<HTMLElement>('#mood')!;
const paletteName = document.querySelector<HTMLElement>('#palette-name')!;
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!;
const soundButton = document.querySelector<HTMLButtonElement>('#sound')!;
const palettes = [
  { name: 'Cosmic reef', hues: [175, 280, 320, 88, 205], glow: 268 },
  { name: 'Electric dreams', hues: [315, 25, 55, 280, 335], glow: 310 },
  { name: 'Alien lagoon', hues: [92, 155, 175, 48, 205], glow: 165 },
];
let paletteIndex = 0;
let palette = palettes[0]!;
let width = 0, height = 0, dpr = 1;
let time = 0, lastTime = 0;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let vortexPower = 0;
let pointer = { x: -1000, y: -1000 };
let feedCount = 0;
let statusTimer: ReturnType<typeof setTimeout>;
const TAU = Math.PI * 2;
const random = (min: number, max: number) => min + Math.random() * (max - min);
const color = (hue: number, alpha = 1, light = 68) => `hsla(${hue}, 100%, ${light}%, ${alpha})`;
const center = () => ({ x: width * (width < 700 ? .53 : .66), y: height * (width < 700 ? .53 : .47) });
const radius = () => Math.min(width * (width < 700 ? .48 : .31), height * .38);
type Fish = { x: number; y: number; angle: number; size: number; phase: number; orbit: number; speed: number; hue: number; kind: number; trail: { x: number; y: number }[] };
const fish: Fish[] = Array.from({ length: 24 }, (_, i) => ({ x: 0, y: 0, angle: 0, size: random(20, 38), phase: i / 24 * TAU + random(-.15, .15), orbit: random(.52, 1.65), speed: random(.07, .16) * (i % 3 === 0 ? -1 : 1), hue: i % 5, kind: i % 3, trail: [] }));
const motes = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), size: random(.4, 1.6), phase: random(0, TAU), hue: Math.floor(random(0, 5)) }));
const foods: { x: number; y: number; life: number; hue: number }[] = [];
const ripples: { x: number; y: number; age: number; hue: number }[] = [];

function resize() {
  width = aquarium.clientWidth; height = aquarium.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fish.forEach(f => { f.x = 0; f.y = 0; f.trail = []; });
  if (paused) render(0);
}
function glow(x: number, y: number, r: number, hue: number, strength: number) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color(hue, strength, 45));
  gradient.addColorStop(.4, color(hue, strength * .4, 30));
  gradient.addColorStop(1, color(hue, 0, 15));
  ctx.fillStyle = gradient; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function drawPortal() {
  const c = center(), r = radius();
  glow(c.x, c.y, r * 1.7, palette.glow, .25);
  glow(c.x + r * .38, c.y - r * .15, r * .8, palette.hues[0]!, .16);
  ctx.save(); ctx.translate(c.x, c.y);
  ctx.rotate(-.25 + Math.sin(time * .07) * .1); ctx.scale(1, .83);
  ctx.globalCompositeOperation = 'lighter';
  // Bundled ribbons curl into the portal, each filament breathing independently.
  for (let arm = 0; arm < 4; arm++) for (let filament = 0; filament < 6; filament++) {
    const hue = palette.hues[arm % 5]! + filament * 4;
    ctx.beginPath();
    for (let j = 0; j < 220; j++) {
      const progress = j / 219;
      const theta = progress * TAU * 1.35 + arm * TAU / 4 + filament * .025 - time * (.06 + vortexPower * .045);
      const rr = (10 + progress ** 1.15 * r) * (1 + Math.sin(theta * 3 + time * .3 + filament * .12) * .035);
      const x = Math.cos(theta) * rr, y = Math.sin(theta) * rr;
      if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color(hue, .13 + vortexPower * .04); ctx.lineWidth = filament === 2 ? 1.4 : .65;
    ctx.shadowColor = color(hue); ctx.shadowBlur = filament === 2 ? 15 : 0; ctx.stroke();
  }
  ctx.shadowBlur = 0;
  for (let j = 0; j < 950; j++) {
    const p = j / 950;
    const theta = p * TAU * 19 + Math.floor(j % 7) * .9 - time * (.025 + vortexPower * .04);
    const rr = (10 + p * r * 1.2) * (1 + Math.sin(j * 13.7) * .06);
    const twinkle = .2 + (Math.sin(j * 2.4 + time * .7) + 1) * .2;
    ctx.fillStyle = color(palette.hues[j % 5]!, twinkle * (1 - p * .55));
    const size = j % 19 === 0 ? 1.6 : .65;
    ctx.fillRect(Math.cos(theta) * rr, Math.sin(theta) * rr, size, size);
  }
  ctx.restore();
  glow(c.x, c.y, 30, palette.hues[0]!, .17);
}
function drawPlants() {
  const floor = height * .88;
  for (let cluster = 0; cluster < 8; cluster++) {
    const root = width * (.32 + cluster * .105), hue = palette.hues[cluster % 5]!;
    for (let branch = 0; branch < 7; branch++) {
      const stem = 35 + (Math.sin(cluster * 7 + branch * 13) + 1) * 47;
      const x = root + (branch - 3) * 8;
      ctx.beginPath(); ctx.moveTo(x, floor + Math.sin(cluster * 2) * 10);
      const wave = Math.sin(time * .5 + branch + cluster) * 15;
      ctx.bezierCurveTo(x + wave - 15, floor - stem * .4, x + wave + 15, floor - stem * .8, x + wave, floor - stem);
      ctx.strokeStyle = color(hue, .16 + branch % 2 * .12); ctx.lineWidth = 1.1; ctx.stroke();
      for (let leaf = 1; leaf < 5; leaf++) {
        const yy = floor - stem * leaf / 5, xx = x + Math.sin(leaf + time * .5 + branch) * 10;
        ctx.beginPath(); ctx.ellipse(xx + (leaf % 2 ? 5 : -5), yy, 8, 2, leaf % 2 ? -.6 : .6, 0, TAU);
        ctx.fillStyle = color(hue, .12); ctx.fill();
      }
    }
  }
}
function drawJelly(x: number, y: number, size: number, hue: number, phase: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * .3 + phase) * .16);
  const pulse = 1 + Math.sin(time * 1.7 + phase) * .07; ctx.scale(pulse, 1 / pulse);
  ctx.shadowColor = color(hue); ctx.shadowBlur = 12; ctx.strokeStyle = color(hue, .5); ctx.lineWidth = 1;
  const gradient = ctx.createRadialGradient(0, -size * .3, 0, 0, 0, size);
  gradient.addColorStop(0, color(hue, .16)); gradient.addColorStop(1, color(hue, .015)); ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.moveTo(-size, 0);
  ctx.bezierCurveTo(-size, -size * 1.3, size, -size * 1.3, size, 0);
  ctx.quadraticCurveTo(0, -size * .25, -size, 0); ctx.fill(); ctx.stroke();
  for (let t = -3; t <= 3; t++) {
    ctx.beginPath(); ctx.moveTo(t * size / 4, -1);
    for (let j = 1; j <= 30; j++) ctx.lineTo(t * size / 4 + Math.sin(j * .17 - time * 1.4 + t) * j * .2, j * size * .08);
    ctx.strokeStyle = color(hue + t * 9, .25); ctx.stroke();
  }
  ctx.restore();
}
function drawFish(f: Fish, index: number, dt: number) {
  const c = center(), r = radius(), a = f.phase + time * f.speed;
  const orbitX = Math.min(r * 1.7, width * (width < 700 ? .4 : .29)) * f.orbit / 1.65;
  const orbitY = Math.min(r * 1.1, height * .27) * f.orbit / 1.65;
  let tx = c.x + Math.cos(a) * orbitX;
  let ty = c.y + Math.sin(a) * orbitY + Math.sin(a * 2 + time * .4) * 15;
  const target = foods.reduce<typeof foods[number] | undefined>((best, food) => !best || Math.hypot(food.x - f.x, food.y - f.y) < Math.hypot(best.x - f.x, best.y - f.y) ? food : best, undefined);
  if (target) { tx = target.x + Math.sin(index * 2) * 10; ty = target.y + Math.cos(index * 2) * 10; }
  if (vortexPower > .3 && !target) {
    tx = c.x + Math.cos(a - vortexPower * .35) * orbitX * (.8 + .1 * Math.sin(time));
    ty = c.y + Math.sin(a - vortexPower * .35) * orbitY * .85;
  }
  const distance = Math.hypot(tx - pointer.x, ty - pointer.y);
  if (distance < 110 && !target) { tx += (tx - pointer.x) * .22; ty += (ty - pointer.y) * .22; }
  tx = Math.max(30, Math.min(width - 30, tx)); ty = Math.max(90, Math.min(height - 125, ty));
  if (!f.x) { f.x = tx; f.y = ty; f.angle = a + (f.speed > 0 ? Math.PI / 2 : -Math.PI / 2); }
  const dx = tx - f.x, dy = ty - f.y;
  if (Math.hypot(dx, dy) > 2) {
    const desired = Math.atan2(dy, dx), diff = Math.atan2(Math.sin(desired - f.angle), Math.cos(desired - f.angle));
    f.angle += diff * Math.min(1, dt * 3);
  }
  const smoothing = 1 - Math.exp(-dt * (target ? .9 : 1.4));
  f.x += dx * smoothing; f.y += dy * smoothing;
  if (target && Math.hypot(target.x - f.x, target.y - f.y) < 19) target.life -= dt * 5;
  if (dt > 0) { f.trail.push({ x: f.x, y: f.y }); if (f.trail.length > 28) f.trail.shift(); }
  const hue = palette.hues[f.hue]!;
  if (f.trail.length > 2) {
    ctx.beginPath(); f.trail.forEach((point, i) => i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.strokeStyle = color(hue, .08); ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.angle);
  const s = f.size * (width < 700 ? .7 : 1); ctx.scale(s, s);
  const wiggle = Math.sin(time * 6 + f.phase) * .12, belly = f.kind === 1 ? .57 : .35;
  ctx.lineWidth = .025; ctx.shadowColor = color(hue); ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(-.65, 0);
  ctx.bezierCurveTo(-1, -.15, -1.15, -.62 + wiggle, -1.5, -.57 + wiggle);
  ctx.quadraticCurveTo(-1.3, wiggle, -1.5, .57 + wiggle);
  ctx.bezierCurveTo(-1.1, .5 + wiggle, -1, .15, -.65, 0);
  ctx.fillStyle = color(hue, .08); ctx.fill(); ctx.strokeStyle = color(hue, .65); ctx.stroke();
  for (let ray = 0; ray < 9; ray++) {
    ctx.beginPath(); ctx.moveTo(-.65, 0);
    ctx.quadraticCurveTo(-1.08, (ray / 8 - .5) * .6 + wiggle, -1.42, (ray / 8 - .5) * 1.1 + wiggle);
    ctx.strokeStyle = color(hue + ray * 4, .26); ctx.stroke();
  }
  for (const sign of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(-.5, sign * belly * .6);
    ctx.quadraticCurveTo(-.55, sign * (belly + .6), .4, sign * belly * .8);
    ctx.fillStyle = color(hue + 35, .1); ctx.fill(); ctx.strokeStyle = color(hue + 35, .6); ctx.stroke();
    for (let ray = 0; ray < 7; ray++) {
      const xx = -.42 + ray * .11;
      ctx.beginPath(); ctx.moveTo(xx, sign * belly * .6); ctx.lineTo(xx - .07, sign * (belly + Math.sin(ray / 7 * Math.PI) * .27));
      ctx.strokeStyle = color(hue + 30, .32); ctx.stroke();
    }
  }
  ctx.beginPath(); ctx.moveTo(.9, 0);
  ctx.bezierCurveTo(.45, -belly * 1.5, -.3, -belly, -.76, 0);
  ctx.bezierCurveTo(-.3, belly, .45, belly * 1.5, .9, 0);
  const body = ctx.createLinearGradient(0, -belly, 0, belly);
  body.addColorStop(0, color(hue + 35, .38)); body.addColorStop(.5, color(hue, .12)); body.addColorStop(1, color(hue - 30, .3));
  ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = color(hue, .9); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.moveTo(-.7, 0); ctx.quadraticCurveTo(0, -.07, .65, .02);
  ctx.strokeStyle = color(hue + 50, .5); ctx.stroke();
  for (let row = -1; row <= 1; row++) for (let scale = 0; scale < 6; scale++) {
    ctx.beginPath(); ctx.arc(-.4 + scale * .145, row * belly * .42, .08, -.9, .9);
    ctx.strokeStyle = color(hue + scale * 9, .36); ctx.lineWidth = .016; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(.44, -.04, .063, 0, TAU);
  ctx.fillStyle = '#eaffff'; ctx.shadowColor = '#b7ffff'; ctx.shadowBlur = 8; ctx.fill();
  ctx.beginPath(); ctx.arc(.46, -.04, .028, 0, TAU); ctx.fillStyle = '#071125'; ctx.fill(); ctx.restore();
}
function render(dt: number) {
  ctx.fillStyle = '#030711'; ctx.fillRect(0, 0, width, height);
  glow(width * .86, height * .23, width * .55, 245, .09);
  glow(width * .38, height * .8, width * .5, palette.hues[0]!, .045);
  drawPortal();
  for (const mote of motes) {
    const x = (mote.x * width + Math.sin(time * .06 + mote.phase) * 20 + width) % width;
    const y = (mote.y * height - time * (mote.size * 1.5) % height + height) % height;
    ctx.fillStyle = color(palette.hues[mote.hue]!, .12 + (Math.sin(time * .5 + mote.phase) + 1) * .13);
    ctx.beginPath(); ctx.arc(x, y, mote.size, 0, TAU); ctx.fill();
    if (mote.size > 1.5) { ctx.strokeStyle = color(palette.hues[mote.hue]!, .15); ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke(); }
  }
  drawPlants();
  drawJelly(width * .9, height * .3 + Math.sin(time * .3) * 15, width < 700 ? 15 : 23, palette.hues[2]!, 1);
  drawJelly(width * .4, height * .68 + Math.sin(time * .3 + 2) * 18, width < 700 ? 10 : 14, palette.hues[0]!, 3);
  fish.forEach((f, index) => drawFish(f, index, dt));
  for (let i = foods.length - 1; i >= 0; i--) {
    const food = foods[i]!; food.life -= dt * .12; food.y += dt * 7;
    if (food.life <= 0) { foods.splice(i, 1); continue; }
    ctx.shadowColor = color(food.hue); ctx.shadowBlur = 12; ctx.fillStyle = color(food.hue, Math.min(1, food.life));
    ctx.beginPath(); ctx.arc(food.x, food.y, 2.5, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const ripple = ripples[i]!; ripple.age += dt;
    if (ripple.age > 3) { ripples.splice(i, 1); continue; }
    ctx.beginPath(); ctx.ellipse(ripple.x, ripple.y, 8 + ripple.age * 70, 5 + ripple.age * 38, -.2, 0, TAU);
    ctx.strokeStyle = color(ripple.hue, (1 - ripple.age / 3) * .45); ctx.lineWidth = 1; ctx.stroke();
  }
  if (vortexPower > 0) vortexPower = Math.max(0, vortexPower - dt * .13);
  const veil = ctx.createLinearGradient(0, 0, width * .55, 0);
  veil.addColorStop(0, 'rgba(3,7,17,.75)'); veil.addColorStop(.65, 'rgba(3,7,17,.22)'); veil.addColorStop(1, 'rgba(3,7,17,0)');
  ctx.fillStyle = veil; ctx.fillRect(0, 0, width, height);
  const bottom = ctx.createLinearGradient(0, height * .68, 0, height);
  bottom.addColorStop(0, 'rgba(3,7,17,0)'); bottom.addColorStop(1, 'rgba(3,7,17,.96)');
  ctx.fillStyle = bottom; ctx.fillRect(0, height * .68, width, height * .32);
}
function frame(stamp: number) {
  const dt = lastTime ? Math.min((stamp - lastTime) / 1000, .05) : 0; lastTime = stamp;
  if (!paused && !document.hidden) { time += dt; render(dt); }
  requestAnimationFrame(frame);
}
function announce(text: string) {
  message.textContent = text; clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { message.textContent = paused ? 'A moment, suspended.' : "No rush. You're on aquarium time."; }, 6500);
}
function feed(x = center().x, y = center().y - radius() * .4) {
  if (paused) { announce('Let the water move first. Press play to feed the fish.'); return; }
  const amount = Math.min(10, 70 - foods.length);
  if (amount <= 0) { announce('A feast is already floating. Let them enjoy it.'); return; }
  for (let i = 0; i < amount; i++) foods.push({ x: x + random(-24, 24), y: y + random(-12, 12), life: random(.8, 1.5), hue: palette.hues[i % 5]! });
  ripples.push({ x, y, age: 0, hue: palette.hues[0]! }); feedCount++;
  announce(['A little stardust. Here they come.', 'Dinner is served, somewhere in the cosmos.', 'You have their undivided, fishy attention.'][feedCount % 3]!);
}
function vortex() {
  if (paused) { announce('Press play to stir the current.'); return; }
  vortexPower = 3; ripples.push({ ...center(), age: 0, hue: palette.hues[1]! });
  announce('Round and round. The reef has a mind of its own.');
}
function changePalette() {
  paletteIndex = (paletteIndex + 1) % palettes.length; palette = palettes[paletteIndex]!;
  paletteName.textContent = palette.name; mood.textContent = `DRIFTING IN THE ${palette.name.toUpperCase()}`;
  announce(`Welcome to ${palette.name.toLowerCase()}. Stay a while.`); if (paused) render(0);
}
function togglePause() {
  paused = !paused; pauseButton.innerHTML = icon(paused ? 'play' : 'pause');
  pauseButton.setAttribute('aria-label', paused ? 'Resume animation' : 'Pause animation');
  pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.title = paused ? 'Resume animation (Space)' : 'Pause animation (Space)';
  aquarium.classList.toggle('is-paused', paused);
  announce(paused ? 'A moment, suspended.' : 'Back to the beautiful strangeness.');
  if (audio) audio.gain.gain.setTargetAtTime(paused || !soundOn ? 0 : .045, audio.context.currentTime, .5);
}
let audio: { context: AudioContext; gain: GainNode } | undefined;
let soundOn = false;
async function toggleSound() {
  try {
    if (!audio) {
      const context = new AudioContext(), gain = context.createGain(); gain.gain.value = 0;
      const lowpass = context.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = 600;
      lowpass.connect(gain); gain.connect(context.destination);
      for (const [i, frequency] of [110, 164.81, 220, 277.18].entries()) {
        const osc = context.createOscillator(); osc.type = 'sine'; osc.frequency.value = frequency;
        const voice = context.createGain(); voice.gain.value = .2;
        const lfo = context.createOscillator(); lfo.frequency.value = .07 + i * .023;
        const modulation = context.createGain(); modulation.gain.value = .07;
        lfo.connect(modulation); modulation.connect(voice.gain);
        osc.connect(voice); voice.connect(lowpass); osc.start(); lfo.start();
      }
      audio = { context, gain };
    }
    if (audio.context.state !== 'running') await audio.context.resume();
    soundOn = !soundOn;
    audio.gain.gain.setTargetAtTime(soundOn && !paused ? .045 : 0, audio.context.currentTime, .6);
    soundButton.innerHTML = icon(soundOn ? 'sound' : 'muted');
    soundButton.setAttribute('aria-label', `Turn ambient sound ${soundOn ? 'off' : 'on'}`);
    soundButton.setAttribute('aria-pressed', String(soundOn));
    announce(soundOn ? 'A soft hum from somewhere deep.' : 'Just you and the silent sea.');
  } catch { announce('Ambient sound is unavailable in this browser. The reef is still here.'); }
}
document.querySelector('#feed')!.addEventListener('click', () => feed());
document.querySelector('#vortex')!.addEventListener('click', vortex);
document.querySelector('#palette')!.addEventListener('click', changePalette);
pauseButton.addEventListener('click', togglePause);
soundButton.addEventListener('click', () => void toggleSound());
document.querySelector('#fullscreen')!.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (aquarium.requestFullscreen) await aquarium.requestFullscreen();
    else announce('This browser prefers its aquarium window-sized.');
  } catch { announce('Fullscreen is unavailable here. The water goes on.'); }
});
document.addEventListener('fullscreenchange', () => { document.querySelector('#fullscreen')!.setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'); });
canvas.addEventListener('pointermove', event => { const rect = canvas.getBoundingClientRect(); pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top }; });
canvas.addEventListener('pointerleave', () => { pointer = { x: -1000, y: -1000 }; });
canvas.addEventListener('click', event => { const rect = canvas.getBoundingClientRect(); feed(event.clientX - rect.left, event.clientY - rect.top); });
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.target instanceof HTMLElement && (event.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName))) return;
  if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); togglePause(); }
  else if (event.key.toLowerCase() === 'f') feed();
  else if (event.key.toLowerCase() === 'v') vortex();
  else if (event.key.toLowerCase() === 'c') changePalette();
});
document.addEventListener('visibilitychange', () => {
  lastTime = 0;
  if (audio) audio.gain.gain.setTargetAtTime(document.hidden || !soundOn || paused ? 0 : .045, audio.context.currentTime, .3);
});
new ResizeObserver(resize).observe(aquarium);
resize(); render(0);
if (paused) {
  pauseButton.innerHTML = icon('play'); pauseButton.setAttribute('aria-label', 'Resume animation'); pauseButton.setAttribute('aria-pressed', 'true');
  aquarium.classList.add('is-paused'); announce('A still sea for reduced motion. Press play whenever you like.');
}
requestAnimationFrame(frame);
