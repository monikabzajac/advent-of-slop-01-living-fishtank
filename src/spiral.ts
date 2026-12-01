// A full-screen hypnotic vortex painted by a WebGL fragment shader, then copied
// under the 2D aquarium canvas each frame. Interlocking logarithmic spirals,
// breathing rings, fine moiré and a glowing eye, all in the active palette.

const vertexSource = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

const fragmentSource = `
precision highp float;
uniform vec2 center;
uniform float radius;
uniform float time;
uniform float vortex;
uniform vec3 colors[5];
uniform vec2 pointer;
uniform vec3 waves[4];
uniform float pixel;
const float TAU = 6.2831853;

vec3 paletteAt(float x) {
  x = fract(x) * 5.0;
  float i = floor(x);
  float f = smoothstep(0.0, 1.0, fract(x));
  vec3 a = colors[0], b = colors[1];
  for (int k = 0; k < 5; k++) {
    if (float(k) == i) a = colors[k];
    if (float(k) == mod(i + 1.0, 5.0)) b = colors[k];
  }
  return mix(a, b, f);
}

void main() {
  // A swirling lens follows the pointer, and every touch sends a ring wave
  // through the water that bends the spiral as it passes.
  vec2 q = gl_FragCoord.xy;
  vec2 d = q - pointer;
  float lensRadius = 120.0 * pixel;
  float lens = exp(-dot(d, d) / (lensRadius * lensRadius));
  float turn = lens * 1.8;
  d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d;
  q = pointer + d * (1.0 - 0.5 * lens);
  for (int i = 0; i < 4; i++) {
    float age = waves[i].z;
    if (age < 3.0) {
      vec2 w = q - waves[i].xy;
      float dist = length(w);
      float front = age * 240.0 * pixel;
      float envelope = exp(-abs(dist - front) / (50.0 * pixel)) * (1.0 - age / 3.0);
      q += w / (dist + 1.0) * sin(dist / (13.0 * pixel) - age * 9.0) * envelope * 26.0 * pixel;
    }
  }
  vec2 p = (q - center) / radius;
  p.y /= 0.83;
  float r = length(p);
  float a = atan(p.y, p.x);
  float lr = log(r + 0.0005);
  float spin = time * (0.11 + vortex * 0.22);

  // Liquid warp: every angular term uses an integer multiple of a, so the
  // pattern stays seamless all the way round.
  float warp = sin(lr * 2.6 - time * 0.45 + a * 2.0) * 0.22
             + sin(a * 3.0 - lr * 4.0 + time * 0.31) * 0.09
             + sin(lr * 9.0 + time * 0.8) * 0.04;

  float twist = 2.1 + vortex * 0.5 + sin(time * 0.13) * 0.35;
  float s1 = a * 5.0 / TAU + lr * twist + warp - spin;
  float s2 = -a * 3.0 / TAU + lr * 3.6 - warp * 0.7 - spin * 0.6;
  float s3 = a * 8.0 / TAU - lr * 1.3 + warp * 1.4 - spin * 1.7;

  float ribbon = pow(0.5 + 0.5 * cos(s1 * TAU), 2.2);
  float edge = pow(0.5 + 0.5 * cos(s1 * TAU), 28.0);
  float counter = pow(0.5 + 0.5 * cos(s2 * TAU), 7.0);
  float threads = pow(0.5 + 0.5 * cos(s3 * TAU), 16.0);
  float rings = pow(0.5 + 0.5 * cos(lr * 16.0 - time * 1.6 + warp * 3.0), 3.0);
  float moire = 0.5 + 0.5 * cos(a * 36.0 + lr * 42.0 - time * 2.4);

  float hue = s1 * 0.21 + lr * 0.18 - time * 0.025 + lens * 0.35;
  vec3 col = paletteAt(hue) * ribbon * (0.62 + 0.38 * moire);
  col += paletteAt(hue + 0.5) * edge * 0.9;
  col += paletteAt(s2 * 0.2 + 0.35) * counter * 0.55;
  col += paletteAt(s3 * 0.13 + 0.7) * threads * 0.45;
  col += paletteAt(lr * 0.35 - time * 0.06) * rings * ribbon * 0.35;

  float falloff = smoothstep(2.6, 0.15, r);
  float tunnel = smoothstep(0.0, 0.18, r);
  col *= falloff * tunnel * (0.2 + vortex * 0.06) * (1.0 + lens * 0.9);
  col = mix(vec3(dot(col, vec3(0.33))), col, 0.65);
  col += paletteAt(hue + 0.25) * lens * 0.06;

  float eye = exp(-r * 9.0);
  col += paletteAt(time * 0.04) * eye * (0.3 + 0.1 * sin(time * 1.7));
  col += vec3(0.012, 0.027, 0.067);
  gl_FragColor = vec4(col, 1.0);
}`;

function hslToRgb(hue: number, saturation: number, light: number): [number, number, number] {
  const k = (n: number) => (n + hue / 30) % 12;
  const a = saturation * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}

export type SpiralFrame = {
  width: number; height: number; cx: number; cy: number; radius: number; time: number; vortex: number; hues: number[];
  pointer: { x: number; y: number };
  ripples: { x: number; y: number; age: number }[];
};
export type Spiral = { draw(ctx: CanvasRenderingContext2D, frame: SpiralFrame): void };

export function createSpiral(): Spiral | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    return shader;
  };
  let program: WebGLProgram;
  try {
    program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  } catch { return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = { center: uniform('center'), radius: uniform('radius'), time: uniform('time'), vortex: uniform('vortex'), colors: uniform('colors'), pointer: uniform('pointer'), waves: uniform('waves'), pixel: uniform('pixel') };
  const waves = new Float32Array(12);
  let lastHues = '';
  // Rendered at reduced resolution and stretched: softer, and cheap on phones.
  const scale = 0.6;
  return {
    draw(ctx, { width, height, cx, cy, radius, time, vortex, hues, pointer, ripples }) {
      const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      const key = hues.join();
      if (key !== lastHues) { lastHues = key; gl.uniform3fv(u.colors, hues.flatMap(hue => hslToRgb(hue, 1, .58))); }
      gl.uniform2f(u.center, cx * scale, (height - cy) * scale);
      gl.uniform1f(u.radius, radius * scale);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.vortex, Math.min(vortex, 3));
      gl.uniform1f(u.pixel, scale);
      gl.uniform2f(u.pointer, pointer.x * scale, (height - pointer.y) * scale);
      const recent = ripples.slice(-4);
      for (let i = 0; i < 4; i++) {
        const ripple = recent[i];
        waves[i * 3] = ripple ? ripple.x * scale : 0;
        waves[i * 3 + 1] = ripple ? (height - ripple.y) * scale : 0;
        waves[i * 3 + 2] = ripple ? ripple.age : 99;
      }
      gl.uniform3fv(u.waves, waves);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(canvas, 0, 0, width, height);
    },
  };
}
