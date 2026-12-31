// wiring.js — vista de ligação: placa, breadboard e jumpers pin a pin
import { S, THREE, emit } from './scene.js';
import { invalidatePinCache } from './sim.js';

const COLORS = ['#e5484d', '#1f2430', '#f5a524', '#30a46c', '#0091ff', '#8e4ec6', '#f4f1ea', '#8b5a2b'];
const BOARD_KINDS = new Set(['mcu']);
const BOARD_BUILDS = new Set(['arduino', 'esp32', 'placa', 'nano']);
const isBoard = (o) => !!o && (BOARD_KINDS.has(o.userData.robo?.kind) || BOARD_BUILDS.has(o.userData.robo?.kind) || BOARD_BUILDS.has(o.userData.robo?.build));
const SIGNAL_KEYS = ['sig', 'sig2', 'sig3', 'pin', 'trig', 'echo'];

/* pin table per kind: [id, label, role] role = pwr | gnd | sig | bus */
const PINS = {
  mcu: {
    left: [['5V', '5V', 'pwr'], ['3V3', '3V3', 'pwr'], ['GND', 'GND', 'gnd'], ['GND2', 'GND', 'gnd'], ['VIN', 'VIN', 'pwr']],
    right: [['D2', 'D2', 'sig'], ['D3', 'D3', 'sig'], ['D4', 'D4', 'sig'], ['D5', 'D5', 'sig'], ['D6', 'D6', 'sig'],
      ['D7', 'D7', 'sig'], ['D8', 'D8', 'sig'], ['D9', 'D9', 'sig'], ['D10', 'D10', 'sig'], ['D11', 'D11', 'sig'],
      ['D12', 'D12', 'sig'], ['D13', 'D13', 'sig'], ['A0', 'A0', 'sig'], ['A1', 'A1', 'sig'], ['A2', 'A2', 'sig']],
  },
  bomotor: { left: [['+', 'M+', 'sig'], ['-', 'M-', 'gnd']] },
  dcmotor: { left: [['+', 'M+', 'sig'], ['-', 'M-', 'gnd']] },
  servo: { left: [['PWM', 'PWM', 'sig'], ['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd']] },
  servo360: { left: [['PWM', 'PWM', 'sig'], ['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd']] },
  ir: { left: [['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd'], ['OUT', 'OUT', 'sig']] },
  irarray: { left: [['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd'], ['OUT_L', 'OUT L', 'sig'], ['OUT_C', 'OUT C', 'sig'], ['OUT_R', 'OUT R', 'sig']] },
  ultrasonic: { left: [['VCC', 'VCC', 'pwr'], ['TRIG', 'TRIG', 'sig'], ['ECHO', 'ECHO', 'sig'], ['GND', 'GND', 'gnd']] },
  ldr: { left: [['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd'], ['OUT', 'OUT', 'sig']] },
  gas: { left: [['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd'], ['OUT', 'OUT', 'sig']] },
  color: { left: [['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd'], ['OUT', 'OUT', 'sig']] },
  dht11: { left: [['VCC', 'VCC', 'pwr'], ['DATA', 'DATA', 'sig'], ['GND', 'GND', 'gnd']] },
  oled: { left: [['VCC', 'VCC', 'pwr'], ['GND', 'GND', 'gnd'], ['SDA', 'SDA', 'sig'], ['SCL', 'SCL', 'sig']] },
  led: { left: [['A', 'A', 'sig'], ['K', 'K', 'gnd']] },
  buzzer: { left: [['+', '+', 'sig'], ['-', '-', 'gnd']] },
  botao: { left: [['SIG', 'SIG', 'sig'], ['GND', 'GND', 'gnd']] },
  l298n: { left: [['ENA', 'ENA', 'sig'], ['IN1', 'IN1', 'sig'], ['IN2', 'IN2', 'sig'], ['IN3', 'IN3', 'sig'], ['IN4', 'IN4', 'sig'], ['ENB', 'ENB', 'sig']], right: [['12V', '12V', 'pwr'], ['GND', 'GND', 'gnd'], ['5V', '5V', 'pwr']] },
  battery: { left: [['+', 'V+', 'pwr'], ['-', 'GND', 'gnd']] },
};

const PIN_NUMBER = (label) => {
  const m = /^D(\d+)$/.exec(label); if (m) return +m[1];
  const a = /^A(\d+)$/.exec(label); if (a) return +a[1];
  return null;
};

let wires = [];
let pending = null;
let colorI = 0;
let wireColor = COLORS[0];
let svg, ghost, layer, host, logEl, listEl, countEl;
let layout = new Map(); // partId -> {x,y,w,h,pins:{pinId:{x,y,role,label}}}

const SVGNS = 'http://www.w3.org/2000/svg';
const el = (n, attrs = {}) => { const e = document.createElementNS(SVGNS, n); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

export function initWiring(container, log) {
  host = container;
  host.innerHTML = '';
  const bar = document.createElement('div');
  bar.className = 'wirebar';
  bar.style.left = '12px';
  bar.innerHTML = `<b style="font-family:'Sora'">Ligação</b><span style="color:var(--dim)">clique num pino e depois no outro</span>`;
  COLORS.forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'swatch' + (i === 0 ? ' sel' : '');
    s.style.background = c;
    s.onclick = () => { wireColor = c; colorI = i; bar.querySelectorAll('.swatch').forEach(x => x.classList.remove('sel')); s.classList.add('sel'); };
    bar.appendChild(s);
  });
  const auto = document.createElement('button');
  auto.className = 'tbtn';
  auto.textContent = '⚡ Ligar para mim';
  auto.onclick = () => autoWire();
  const clear = document.createElement('button');
  clear.className = 'tbtn';
  clear.textContent = '✕ Limpar fios';
  clear.onclick = () => { wires = []; render(); emit('changed'); };
  const cnt = document.createElement('span');
  cnt.className = 'chip';
  countEl = cnt;
  bar.append(auto, clear, cnt);
  host.appendChild(bar);

  svg = el('svg', { width: 1180, height: 760, viewBox: '0 0 1180 760' });
  host.appendChild(svg);
  layer = el('g'); svg.appendChild(layer);
  ghost = el('path', { fill: 'none', stroke: '#892cdd', 'stroke-width': 3, 'stroke-dasharray': '7 6', opacity: .9 });
  svg.appendChild(ghost);

  const list = document.createElement('div');
  list.className = 'wirelist';
  list.style.cssText = 'position:absolute;left:10px;bottom:10px;width:250px;background:rgba(255,255,255,.96);border:1px solid var(--borda);border-radius:10px;padding:8px;max-height:280px;overflow:auto;font-size:11px;z-index:5';
  list.innerHTML = '<div class="cat" style="margin:0 0 6px">Fios ligados</div>';
  listEl = document.createElement('div');
  listEl.className = 'wire-list';
  list.appendChild(listEl);
  host.appendChild(list);
  logEl = log || (() => {});

  svg.addEventListener('mousemove', e => {
    if (!pending) return;
    const p = pt(e);
    ghost.setAttribute('d', pathOf([...pending.points, p]));
  });
  svg.addEventListener('click', e => {
    if (e.target.dataset && e.target.dataset.pin) return; // pins handled below
    if (!pending) return;
    const p = pt(e);
    pending.points.push(p);
    ghost.setAttribute('d', pathOf(pending.points));
  });
  document.addEventListener('keydown', e => {
    if (!pending) return;
    if (e.key === 'Escape') { pending = null; ghost.setAttribute('d', ''); }
    if (e.key === 'Backspace') {
      e.preventDefault();
      pending.points.pop();
      if (pending.points.length < 1) { pending = null; ghost.setAttribute('d', ''); return; }
      ghost.setAttribute('d', pathOf(pending.points));
    }
  });
}

const pt = (e) => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * (1180 / r.width), y: (e.clientY - r.top) * (760 / r.height) }; };
const pathOf = (points) => points.reduce((d, p, i) => d + (i ? ' L' : 'M') + p.x + ' ' + p.y, '');

function parts() {
  return S.objects.filter(o => o.userData.robo && o.userData.robo.kind !== 'preset');
}

function computeLayout() {
  layout = new Map();
  const list = parts();
  const boards = list.filter(isBoard);
  const breads = list.filter(o => o.userData.robo.kind === 'board');
  const comps = list.filter(o => !boards.includes(o) && !breads.includes(o));

  let y = 92;
  boards.forEach((o) => {
    const p = PINS.mcu;
    const h = Math.max(p.left.length, p.right.length) * 22 + 44;
    layout.set(o.userData.robo.id, { o, x: 40, y, w: 230, h, pins: pinPositions(o, 40, y, 230, h, p) });
    y += h + 26;
  });

  let bx = 320;
  breads.forEach((o) => {
    const w = 400, h = 190;
    layout.set(o.userData.robo.id, { o, x: bx, y: 92, w, h, bb: true, pins: breadboardPins(o, bx, 92, w, h) });
    bx += w + 24;
  });

  let cx = 800, cy = 92;
  comps.forEach((o, i) => {
    const kind = o.userData.robo.kind;
    const spec = PINS[kind];
    if (!spec) return;
    const rows = Math.max((spec.left || []).length, (spec.right || []).length);
    const w = 170, h = rows * 22 + 40;
    if (cy + h > 700) { cy = 92; cx += w + 24; }
    layout.set(o.userData.robo.id, { o, x: cx, y: cy, w, h, pins: pinPositions(o, cx, cy, w, h, spec) });
    cy += h + 18;
  });
}

function pinPositions(o, x, y, w, h, spec) {
  const out = {};
  const place = (arr, side) => (arr || []).forEach(([id, label, role], i) => {
    out[id] = {
      x: side === 'left' ? x : x + w,
      y: y + 26 + i * 22,
      label, role, side,
    };
  });
  place(spec.left, 'left');
  place(spec.right, 'right');
  return out;
}

function breadboardPins(o, x, y, w, h) {
  const out = {};
  const cols = 30, gap = (w - 40) / cols;
  for (let c = 0; c < cols; c++) {
    for (const rail of ['+', '-']) {
      out[`${rail}${c + 1}`] = { x: x + 20 + c * gap + gap / 2, y: rail === '+' ? y + 18 : y + h - 18, label: `${rail}${c + 1}`, role: rail === '+' ? 'pwr' : 'gnd', side: 'bb' };
    }
    for (let r = 0; r < 10; r++) {
      const row = 'abcdefghij'[r];
      out[`${row}${c + 1}`] = { x: x + 20 + c * gap + gap / 2, y: y + 52 + r * 11, label: `${row}${c + 1}`, role: 'hole', side: 'bb' };
    }
  }
  return out;
}

function partRect(l, selected) {
  const g = el('g');
  g.appendChild(el('rect', { x: l.x, y: l.y, width: l.w, height: l.h, rx: 10, fill: l.bb ? '#f7f6f2' : '#ffffff', stroke: selected ? '#892cdd' : '#d9d2e8', 'stroke-width': selected ? 2 : 1.2 }));
  const t = el('text', { x: l.x + 10, y: l.y - 6, fill: '#5a5370', 'font-size': 11, 'font-family': 'Poppins, sans-serif', 'font-weight': 600 });
  t.textContent = l.o.userData.robo.name;
  g.appendChild(t);
  if (l.bb) {
    for (let c = 0; c < 30; c++) {
      for (const rail of ['+', '-']) {
        const p = l.pins[`${rail}${c + 1}`];
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: 3, fill: rail === '+' ? '#e5484d' : '#1f2430', opacity: .55 }));
      }
      for (let r = 0; r < 10; r++) {
        const p = l.pins[`${'abcdefghij'[r]}${c + 1}`];
        g.appendChild(el('circle', { cx: p.x, cy: p.y, r: 2.6, fill: '#c9c4b8' }));
      }
    }
  }
  for (const id in l.pins) {
    const p = l.pins[id];
    if (l.bb) continue;
    const isPending = pending && pending.key === l.o.userData.robo.id + ':' + id;
    const c = el('circle', { cx: p.x, cy: p.y, r: 5.5, fill: p.role === 'pwr' ? '#e5484d' : p.role === 'gnd' ? '#1f2430' : '#0091ff', stroke: isPending ? '#892cdd' : '#fff', 'stroke-width': isPending ? 3 : 1.4, style: 'cursor:crosshair' });
    c.dataset.pin = id;
    c.dataset.part = l.o.userData.robo.id;
    c.onclick = (ev) => { ev.stopPropagation(); onPin(l.o.userData.robo.id, id, p); };
    g.appendChild(c);
    const lb = el('text', { x: p.side === 'left' ? p.x - 9 : p.x + 9, y: p.y + 3.5, fill: '#6b6280', 'font-size': 9.5, 'text-anchor': p.side === 'left' ? 'end' : 'start', 'font-family': 'JetBrains Mono, monospace', style: 'pointer-events:none' });
    lb.textContent = p.label;
    g.appendChild(lb);
  }
  return g;
}

function onPin(partId, pinId, p) {
  const key = partId + ':' + pinId;
  if (!pending) {
    pending = { key, partId, pinId, points: [{ x: p.x, y: p.y }], color: wireColor };
    render();
    logEl(`Ligando a partir de ${label(partId)} · ${p.label} — clique no outro pino (Esc cancela)`);
    return;
  }
  if (pending.key === key) { pending = null; ghost.setAttribute('d', ''); render(); return; }
  const w = { id: 'w' + Math.random().toString(36).slice(2, 7), a: { part: pending.partId, pin: pending.pinId }, b: { part: partId, pin: pinId }, color: pending.color, bends: pending.points.slice(1) };
  wires.push(w);
  pending = null;
  ghost.setAttribute('d', '');
  applyElectrical(w);
  invalidatePinCache();
  render();
  emit('changed');
}

function label(partId) {
  const o = S.objects.find(x => x.userData.robo?.id === partId);
  return o ? o.userData.robo.name : 'peça';
}

function endpointPos(ep) {
  for (const l of layout.values()) {
    if (l.o.userData.robo.id === ep.part && l.pins[ep.pin]) return l.pins[ep.pin];
  }
  return null;
}

/** uma ligação de sinal define o pino do componente, que é o que o código usa */
function applyElectrical(w) {
  const A = endpointPos(w.a), B = endpointPos(w.b);
  if (!A || !B) return;
  const pa = S.objects.find(o => o.userData.robo?.id === w.a.part);
  const pb = S.objects.find(o => o.userData.robo?.id === w.b.part);
  if (!pa || !pb) return;
  const boardA = isBoard(pa), boardB = isBoard(pb);
  const setPin = (comp, compPin, boardPinLabel) => {
    const n = PIN_NUMBER(boardPinLabel);
    if (n === null) return;
    const kind = comp.userData.robo.kind;
    const params = comp.userData.robo.params;
    if (compPin === 'OUT' || compPin === 'SIG' || compPin === 'PWM' || compPin === '+') { params.sig = n; }
    else if (compPin === 'OUT_L') params.sig = n;
    else if (compPin === 'OUT_C') params.sig2 = n;
    else if (compPin === 'OUT_R') params.sig3 = n;
    else if (compPin === 'TRIG') params.trig = n;
    else if (compPin === 'ECHO') params.echo = n;
    else if (compPin === 'DATA') params.sig = n;
    else if (compPin === 'IN1' || compPin === 'IN2' || compPin === 'IN3' || compPin === 'IN4' || compPin === 'ENA' || compPin === 'ENB') params[compPin.toLowerCase()] = n;
    if (['bomotor', 'dcmotor', 'servo360'].includes(kind) && compPin === '+') params.pin = n;
    if (kind === 'led' || kind === 'buzzer' || kind === 'servo') params.pin = n;
    logEl(`✓ ${comp.userData.robo.name} · ${compPin} → ${boardPinLabel} (pino ${n})`);
  };
  if (boardA && !boardB) setPin(pb, w.b.pin, A.label);
  else if (boardB && !boardA) setPin(pa, w.a.pin, B.label);
  else if (boardA && boardB) logEl('⚠ Dois pinos de placa ligados — isto é um fio de teste, não alimenta nada.');
  else logEl('⚠ Nenhuma das pontas é uma placa: o fio é só visual.');
}

export function autoWire() {
  wires = [];
  const boards = S.objects.filter(isBoard);
  const board = boards[0];
  if (!board) { logEl('Adicione uma placa (Arduino, Nano, ESP32) para ligar os fios.'); return; }
  const bId = board.userData.robo.id;
  const power = (pin) => { wires.push({ id: 'w' + Math.random().toString(36).slice(2, 7), a: { part: bId, pin }, b: null, color: pin === '5V' ? '#e5484d' : '#1f2430' }); };
  let ci = 0;
  const nextColor = () => COLORS[[0, 2, 3, 4, 5][ci++ % 5]];
  S.objects.filter(o => o.userData.robo && o !== board && PINS[o.userData.robo.kind]).forEach((o) => {
    const kind = o.userData.robo.kind, params = o.userData.robo.params || {}, id = o.userData.robo.id;
    const spec = PINS[kind] || {};
    const all = [...(spec.left || []), ...(spec.right || [])];
    all.forEach(([pinId, label, role]) => {
      if (role === 'pwr') wires.push({ id: 'w' + Math.random().toString(36).slice(2, 7), a: { part: bId, pin: '5V' }, b: { part: id, pin: pinId }, color: '#e5484d' });
      if (role === 'gnd') wires.push({ id: 'w' + Math.random().toString(36).slice(2, 7), a: { part: bId, pin: 'GND' }, b: { part: id, pin: pinId }, color: '#1f2430' });
    });
    const map = { OUT: params.sig, SIG: params.sig, PWM: params.sig, '+': params.sig ?? params.pin, OUT_L: params.sig, OUT_C: params.sig2, OUT_R: params.sig3, TRIG: params.trig, ECHO: params.echo, DATA: params.sig, IN1: params.in1, IN2: params.in2, IN3: params.in3, IN4: params.in4 };
    for (const pinId in map) {
      const n = map[pinId];
      if (n === undefined || n === null) continue;
      const boardPin = (n <= 15 ? 'D' + n : 'A' + (n - 16));
      if (!all.find(x => x[0] === pinId)) continue;
      wires.push({ id: 'w' + Math.random().toString(36).slice(2, 7), a: { part: bId, pin: boardPin }, b: { part: id, pin: pinId }, color: nextColor() });
    }
  });
  invalidatePinCache();
  render();
  emit('changed');
  logEl(`✓ ${wires.length} fios criados a partir dos pinos do projeto.`);
}

export function getWires() { return wires; }
export function setWires(list) { wires = Array.isArray(list) ? list.slice() : []; if (svg) render(); }

export function render() {
  if (!svg) return;
  computeLayout();
  layer.innerHTML = '';
  for (const l of layout.values()) layer.appendChild(partRect(l, S.selected === l.o));
  // wires on top of the parts
  wires.forEach((w) => {
    const A = endpointPos(w.a), B = w.b ? endpointPos(w.b) : null;
    if (!A) return;
    const points = [{ x: A.x, y: A.y }, ...(w.bends || [])];
    if (B) points.push({ x: B.x, y: B.y });
    const path = el('path', { d: pathOf(points), fill: 'none', stroke: w.color, 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: .95 });
    path.style.cursor = 'pointer';
    path.onclick = (e) => { e.stopPropagation(); wires = wires.filter(x => x !== w); render(); emit('changed'); };
    layer.appendChild(path);
  });
  if (countEl) countEl.textContent = wires.length + ' fio(s)';
  if (listEl) {
    listEl.innerHTML = '';
    if (!wires.length) listEl.innerHTML = '<div style="color:#7b7391">Nenhum fio ainda. Clique num pino e depois no outro.</div>';
    wires.forEach((w) => {
      const row = document.createElement('div');
      const bName = w.b ? label(w.b.part) : '—';
      row.innerHTML = `<span style="width:8px;height:8px;border-radius:2px;background:${w.color};display:inline-block;margin-right:5px"></span>${label(w.a.part)} ${w.a.pin} → ${bName} ${w.b ? w.b.pin : ''}`;
      const x = document.createElement('button');
      x.textContent = '✕';
      x.onclick = () => { wires = wires.filter(y => y !== w); render(); emit('changed'); };
      row.appendChild(x);
      listEl.appendChild(row);
    });
  }
  if (pending) {
    // keep the pending pin highlighted
  }
}
