import { useRef, useEffect } from 'react';

/* ── Wave → Chladni mode ─────────────────────────────────── */
// m = number of nodal diameters.  Higher m → more complex pattern.
// Alpha (highest freq) gets the richest pattern with an inner nodal ring.
const WAVE_MODES = { alpha: 3.0, theta: 2.0, delta: 1.0 };

/* ── Shaders ─────────────────────────────────────────────── */

// Passthrough: just map [-1,1]² quad to clip space and forward UV.
const VERT = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

// Chladni standing-wave field on a circular plate, rendered as sand.
//
// Physics: on a vibrating circular plate, sand grains are agitated
// away from antinodes and settle into the nodal lines — the regions
// where the displacement is zero.  The spatial pattern is:
//
//   u(r, θ) = R(r) · cos(m · θ)
//
// where R(r) = sin(π·r̄) places zeros at the plate centre and edge,
// and the optional inner ring (used for Alpha) adds a nodal circle
// at r̄ ≈ 0.6 via R_inner(r) = sin(1.67·π·r̄).
//
// Sand density ∝ (1 − |u|/threshold), i.e. bright at nodes, dark at antinodes.
const FRAG = `
  precision highp float;

  uniform float u_time;
  uniform float u_amp;    // 0 = stopped → 1 = playing (smoothed)
  uniform float u_freq;   // beat frequency in Hz
  uniform float u_mode_m; // nodal diameter count (1 / 2 / 3)
  uniform vec3  u_color;  // wave accent colour
  uniform vec2  u_res;    // canvas resolution in pixels

  varying vec2 v_uv;

  #define PI 3.14159265359

  /* ── Noise helpers ───────────────────────────────────────── */

  float hash(vec2 p) {
    p  = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }

  // Smooth value noise — used to build the grain texture.
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i),               hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), f.x),
      f.y
    );
  }

  void main() {
    const float PLATE = 0.88; // plate radius in UV space

    // Aspect-ratio-correct coordinates: [-1,1] on the shorter axis.
    vec2  p     = (gl_FragCoord.xy - u_res * 0.5) / (min(u_res.x, u_res.y) * 0.5);
    float r     = length(p);
    float theta = atan(p.y, p.x);
    float rn    = clamp(r / PLATE, 0.0, 1.0); // normalised radius [0, 1]

    // ── Circular plate mask ───────────────────────────────────
    float plate = 1.0 - smoothstep(PLATE * 0.96, PLATE, r);

    // ── Chladni standing-wave field ───────────────────────────

    // Radial component: sin(π·r̄) gives zeros at centre and edge.
    float radial = sin(PI * rn);

    // Inner nodal ring at r̄ ≈ 0.60, active only for Alpha (m = 3).
    // sin(1.67·π·r̄) = 0  →  r̄ = 1/1.67 ≈ 0.60
    float inner_ring  = sin(1.67 * PI * rn);
    float alpha_blend = step(2.5, u_mode_m); // 1 for alpha, 0 otherwise
    radial = radial * mix(1.0, inner_ring, alpha_blend);

    // Angular component: m evenly-spaced nodal diameters.
    float angular = cos(u_mode_m * theta);

    float field = radial * angular; // ranges roughly −1 … 1

    // ── Grain texture ─────────────────────────────────────────

    // Sand grains jitter in place at the beat frequency when playing.
    float beat    = sin(u_time * u_freq * 2.0 * PI);
    float jitter  = 0.007 * u_amp * abs(beat);
    vec2  jp = p + vec2(
      sin(u_time * 2.1 + p.y * 12.0) * jitter,
      cos(u_time * 1.9 + p.x * 12.0) * jitter
    );

    // Two scales of noise blended together give the look of sand grains.
    float g1    = vnoise(jp *  90.0 + u_time * 0.05);
    float g2    = vnoise(jp * 270.0 - u_time * 0.03);
    float grain = g1 * 0.55 + g2 * 0.45;

    // ── Sand density ──────────────────────────────────────────

    // Where |field| is small (nodal line) → sand accumulates → bright.
    // The threshold (0.13) controls how thin the sand lines are.
    float at_node = 1.0 - smoothstep(0.0, 0.13, abs(field));

    // Raise grain to a power > 1 so only the highest-value texels
    // survive, producing distinct grains rather than a smooth wash.
    // The exponent increases with amp so the pattern sharpens as
    // the plate vibrates harder.
    float g_exp       = mix(0.85, 2.8, u_amp);
    float grain_dots  = pow(grain, g_exp);

    // Pattern sand: concentrated at nodal lines.
    float pattern     = at_node * grain_dots * 1.9;

    // Idle sand: sparse uniform distribution when stopped.
    float idle        = pow(grain, 0.75) * 0.16;

    // Blend between idle and patterned as the plate comes up to speed.
    float sand = mix(idle, pattern, u_amp);
    sand = clamp(sand, 0.0, 1.0) * plate;

    // ── Colour ───────────────────────────────────────────────

    // Warm off-white sand, progressively tinted by the wave accent colour.
    vec3 sand_col = vec3(0.91, 0.85, 0.71);
    vec3 tinted   = mix(sand_col, u_color * 1.3 + 0.12, 0.22 * u_amp + 0.04);

    // Very faint plate surface so the disc reads against the dark bg.
    vec3 bg = vec3(0.032) * plate;

    gl_FragColor = vec4(tinted * sand + bg, 1.0);
  }
`;

/* ── Helper ──────────────────────────────────────────────── */

function hexRgb(hex) {
  if (hex.length === 4)
    hex = '#' + hex[1]+hex[1] + hex[2]+hex[2] + hex[3]+hex[3];
  return [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

/* ── Component ───────────────────────────────────────────── */

export function VisualizerGL({ isPlaying, frequency, accentColor, activeWave }) {
  const canvasRef = useRef(null);
  const liveRef   = useRef({ isPlaying, frequency, accentColor, activeWave });
  useEffect(() => {
    liveRef.current = { isPlaying, frequency, accentColor, activeWave };
  }, [isPlaying, frequency, accentColor, activeWave]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext('webgl', { antialias: true });
    if (!gl) return;

    // ── Resize ───────────────────────────────────────────────
    let mounted = true;
    const resize = () => {
      if (!mounted) return;
      const dpr = window.devicePixelRatio || 1;
      const rc  = canvas.getBoundingClientRect();
      canvas.width  = Math.round(rc.width  * dpr);
      canvas.height = Math.round(rc.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    // ── Compile & link ───────────────────────────────────────
    const mkShader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, mkShader(gl.VERTEX_SHADER,   VERT));
    gl.attachShader(prog, mkShader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    // ── Fullscreen quad (two triangles) ──────────────────────
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1,-1,  1,-1,  -1, 1,
       1,-1,  1, 1,  -1, 1,
    ]), gl.STATIC_DRAW);

    const aPos   = gl.getAttribLocation(prog,  'a_pos');
    const uTime  = gl.getUniformLocation(prog, 'u_time');
    const uAmp   = gl.getUniformLocation(prog, 'u_amp');
    const uFreq  = gl.getUniformLocation(prog, 'u_freq');
    const uMode  = gl.getUniformLocation(prog, 'u_mode_m');
    const uColor = gl.getUniformLocation(prog, 'u_color');
    const uRes   = gl.getUniformLocation(prog, 'u_res');

    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    // ── Render loop ──────────────────────────────────────────
    let amp = 0, last = null, raf;

    const frame = (t) => {
      const dt = last !== null ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;

      const { isPlaying: playing, frequency: freq, accentColor: col, activeWave: wave } = liveRef.current;

      // Smooth amp: ramps up when playing, decays when stopped.
      amp += ((playing ? 1.0 : 0.0) - amp) * Math.min(1, dt * 2.5);

      const m = WAVE_MODES[wave] ?? 2.0;
      const [r, g, b] = hexRgb(col);

      gl.clearColor(0.027, 0.027, 0.027, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform1f(uTime,  t / 1000);
      gl.uniform1f(uAmp,   amp);
      gl.uniform1f(uFreq,  freq);
      gl.uniform1f(uMode,  m);
      gl.uniform3f(uColor, r, g, b);
      gl.uniform2f(uRes,   canvas.width, canvas.height);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);

    return () => {
      mounted = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="visualizer">
      <canvas ref={canvasRef} className="visualizer__canvas" />
      {isPlaying && (
        <p className="visualizer__hz">{frequency.toFixed(1)} Hz</p>
      )}
    </div>
  );
}
