import './style.css';
import { paintFish, paintJelly } from './creatures';
import { createSpiral } from './spiral';
import { drawGarden } from './plants';
import { createSoundscape, type Soundscape } from './sound';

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
const mainCtx = canvas.getContext('2d', { alpha: false })!;
let ctx = mainCtx;
const spiral = createSpiral();
// Creatures are painted on their own transparent layer, which also feeds the
// echo: a decaying, zooming, hue-drifting trail of every previous frame.
const layer = document.createElement('canvas');
const layerCtx = layer.getContext('2d')!;
const ECHO_SCALE = .5;
let echoFront = document.createElement('canvas');
let echoBack = document.createElement('canvas');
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
const motes = Array.from({ length: 280 }, () => ({ x: Math.random(), y: Math.random(), size: random(.4, 1.7), phase: random(0, TAU), hue: Math.floor(random(0, 5)), ox: 0, oy: 0, vx: 0, vy: 0, energy: 0 }));
const foods: { x: number; y: number; life: number; hue: number }[] = [];
const ripples: { x: number; y: number; age: number; hue: number }[] = [];

function resize() {
  width = aquarium.clientWidth; height = aquarium.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layer.width = canvas.width; layer.height = canvas.height; layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const echo of [echoFront, echoBack]) { echo.width = Math.max(1, Math.round(width * ECHO_SCALE)); echo.height = Math.max(1, Math.round(height * ECHO_SCALE)); }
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
  if (Math.cos(f.angle) < 0) ctx.scale(1, -1);
  paintFish(ctx, f.kind, hue, time * 5 + f.phase);
  ctx.restore();
}
function updateEcho(dt: number, c: { x: number; y: number }) {
  const back = echoBack.getContext('2d')!, w = echoBack.width, h = echoBack.height, step = dt * 60;
  back.clearRect(0, 0, w, h);
  back.save();
  back.translate(c.x * ECHO_SCALE, c.y * ECHO_SCALE);
  back.rotate(-(.004 + vortexPower * .006) * step);
  const zoom = 1 + (.011 + vortexPower * .008) * step;
  back.scale(zoom, zoom);
  back.translate(-c.x * ECHO_SCALE, -c.y * ECHO_SCALE);
  back.globalAlpha = .9 ** step;
  back.filter = `hue-rotate(${Math.round(9 * step)}deg) saturate(1.15)`;
  back.drawImage(echoFront, 0, 0);
  back.restore();
  back.globalAlpha = .5; back.drawImage(layer, 0, 0, w, h); back.globalAlpha = 1;
  [echoFront, echoBack] = [echoBack, echoFront];
}
// Plankton drifts on its own, scatters from fish and fingers, and flares up
// with bioluminescence where it was disturbed.
function drawPlankton(dt: number) {
  const disturbers = [{ x: pointer.x, y: pointer.y, reach: 95, push: 420 }, ...fish.map(f => ({ x: f.x, y: f.y, reach: 46 + f.size, push: 240 }))];
  const damping = Math.exp(-dt * 2.6);
  ctx.save();
  for (const mote of motes) {
    const baseX = (mote.x * width + Math.sin(time * .06 + mote.phase) * 20 + width) % width;
    const baseY = (mote.y * height - time * (mote.size * 1.5) % height + height) % height;
    let x = baseX + mote.ox, y = baseY + mote.oy;
    for (const d of disturbers) {
      const dx = x - d.x, dy = y - d.y, distance = Math.hypot(dx, dy);
      if (distance < d.reach && distance > .1) {
        const force = 1 - distance / d.reach;
        mote.vx += dx / distance * force * d.push * dt; mote.vy += dy / distance * force * d.push * dt;
        mote.energy = Math.max(mote.energy, force * 1.4);
      }
    }
    mote.vx = (mote.vx - mote.ox * 1.2 * dt) * damping; mote.vy = (mote.vy - mote.oy * 1.2 * dt) * damping;
    mote.ox += mote.vx * dt; mote.oy += mote.vy * dt;
    mote.energy = Math.max(0, mote.energy - dt * .55);
    x = baseX + mote.ox; y = baseY + mote.oy;
    const e = Math.min(1, mote.energy), hue = palette.hues[mote.hue]! + e * 70;
    if (e > .04) {
      ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(x, y, 0, x, y, mote.size * (4 + e * 9));
      halo.addColorStop(0, color(hue, e * .55, 70)); halo.addColorStop(1, color(hue, 0, 40));
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, mote.size * (4 + e * 9), 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.fillStyle = color(hue, Math.min(1, .12 + (Math.sin(time * .5 + mote.phase) + 1) * .13 + e * .8), 68 + e * 20);
    ctx.beginPath(); ctx.arc(x, y, mote.size * (1 + e * .8), 0, TAU); ctx.fill();
    if (mote.size > 1.5) { ctx.strokeStyle = color(hue, .15 + e * .5); ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke(); }
  }
  ctx.restore();
}
function render(dt: number) {
  const c = center();
  if (spiral) spiral.draw(ctx, { width, height, cx: c.x, cy: c.y, radius: radius(), time, vortex: vortexPower, hues: palette.hues, pointer, ripples });
  else { ctx.fillStyle = '#030711'; ctx.fillRect(0, 0, width, height); }
  glow(width * .86, height * .23, width * .55, 245, .09);
  glow(width * .38, height * .8, width * .5, palette.hues[0]!, .045);
  drawPlankton(dt);
  drawGarden(ctx, { width, height, time, vortex: vortexPower, hues: palette.hues, pointer });
  // Ghosts of every earlier frame, drifting outward through the vortex.
  ctx.globalAlpha = .62; ctx.drawImage(echoFront, 0, 0, width, height); ctx.globalAlpha = 1;
  layerCtx.clearRect(0, 0, width, height);
  ctx = layerCtx;
  const compact = width < 700;
  paintJelly(ctx, width * (compact ? .17 : .43), height * .58, compact ? 19 : 32, palette.hues[0]!, time, 3);
  fish.forEach((f, index) => drawFish(f, index, dt));
  paintJelly(ctx, width * (compact ? .81 : .85), height * (compact ? .36 : .32), compact ? 31 : Math.min(64, height * .083), palette.hues[2]!, time, 1);
  for (let i = foods.length - 1; i >= 0; i--) {
    const food = foods[i]!; food.life -= dt * .12; food.y += dt * 7;
    if (food.life <= 0) { foods.splice(i, 1); continue; }
    ctx.shadowColor = color(food.hue); ctx.shadowBlur = 12; ctx.fillStyle = color(food.hue, Math.min(1, food.life));
    ctx.beginPath(); ctx.arc(food.x, food.y, 2.5, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx = mainCtx;
  ctx.drawImage(layer, 0, 0, width, height);
  if (dt > 0) updateEcho(dt, c);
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
  const bottom = ctx.createLinearGradient(0, height * .8, 0, height);
  bottom.addColorStop(0, 'rgba(3,7,17,0)'); bottom.addColorStop(1, 'rgba(3,7,17,.5)');
  ctx.fillStyle = bottom; ctx.fillRect(0, height * .8, width, height * .2);
}
function frame(stamp: number) {
  const dt = lastTime ? Math.min((stamp - lastTime) / 1000, .05) : 0; lastTime = stamp;
  if (!paused && !document.hidden) { time += dt; render(dt); if (audio && soundOn) audio.update(time, vortexPower); }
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
  if (audio && soundOn) audio.bloop();
  announce(['A little stardust. Here they come.', 'Dinner is served, somewhere in the cosmos.', 'You have their undivided, fishy attention.'][feedCount % 3]!);
}
function vortex() {
  if (paused) { announce('Press play to stir the current.'); return; }
  vortexPower = 3; ripples.push({ ...center(), age: 0, hue: palette.hues[1]! });
  if (audio && soundOn) audio.surge();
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
  if (audio) audio.gain.gain.setTargetAtTime(paused || !soundOn ? 0 : VOLUME, audio.context.currentTime, .5);
}
let audio: Soundscape | undefined;
let soundOn = false;
const VOLUME = .55;
async function toggleSound() {
  try {
    if (!audio) audio = createSoundscape();
    if (audio.context.state !== 'running') await audio.context.resume();
    soundOn = !soundOn;
    audio.gain.gain.setTargetAtTime(soundOn && !paused ? VOLUME : 0, audio.context.currentTime, .6);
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
  if (audio) audio.gain.gain.setTargetAtTime(document.hidden || !soundOn || paused ? 0 : VOLUME, audio.context.currentTime, .3);
});
new ResizeObserver(resize).observe(aquarium);
resize(); render(0);
if (paused) {
  pauseButton.innerHTML = icon('play'); pauseButton.setAttribute('aria-label', 'Resume animation'); pauseButton.setAttribute('aria-pressed', 'true');
  aquarium.classList.add('is-paused'); announce('A still sea for reduced motion. Press play whenever you like.');
}
requestAnimationFrame(frame);
