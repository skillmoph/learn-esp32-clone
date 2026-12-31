// Estúdio 3D — Academe · aplicação principal
import * as THREE from 'three';
import { Mundo } from './mundo.js';
import { CATALOG, GRUPOS, MODELOS } from './parts.js';
import { compilar, Maquina } from './sim.js';
import { PainelCodigo } from './codigo.js';

const $ = (s) => document.querySelector(s);
const CHAVE = 'academe.robo3d.v1';

const estado = {
  nome: 'Meu robô',
  partes: [],
  fios: [],
  codigo: '',
  blocos: [],
  demo: null,
  template: null
};

let mundo, painelCodigo, maquina, compiladoAtual;
let rodando = false;
let t0 = 0, tUltimo = 0;
let motor = { dir: 0, vel: 0 };
let contadorId = 1;
const proximoId = (p = 'p') => `${p}${contadorId++}`;

// ------------------------------------------------------------------ início
function iniciar() {
  mundo = new Mundo($('#cena'), aoMudarMundo);
  mundo.grupoRobo.add(mundo.grupoFios);
  montarPecas();
  montarModelosMini();
  ligarUI();

  painelCodigo = new PainelCodigo({
    aoCompilar: (cpp) => compilarSketch(cpp),
    aoRodar: () => rodar(),
    aoEditar: (cpp) => { estado.codigo = cpp; }
  });

  const pedido = new URLSearchParams(location.search).get('modelo');
  const salvo = carregarLocal();
  if (pedido && MODELOS[pedido]) abrirModelo(pedido);
  else if (salvo) abrirProjeto(salvo);
  else abrirModelo('rover');

  setTimeout(() => { mundo.redimensionar(); mundo.focarTudo(); }, 120);
  setTimeout(() => { mundo.redimensionar(); mundo.focarTudo(); }, 600);
  requestAnimationFrame(loopSim);
  window.__estudio = { estado, mundo, rodar, parar, abrirModelo, compilarSketch, medirDistancia, maquina: () => maquina, motor: () => motor };
}

// ------------------------------------------------------------------ paleta
function montarPecas() {
  const alvo = $('#pecas');
  alvo.innerHTML = '';
  for (const grupo of GRUPOS) {
    const titulo = document.createElement('div');
    titulo.style.gridColumn = '1/-1';
    titulo.style.fontSize = '10px';
    titulo.style.fontWeight = '700';
    titulo.style.color = 'var(--cinza)';
    titulo.style.marginTop = '6px';
    titulo.style.letterSpacing = '.06em';
    titulo.style.textTransform = 'uppercase';
    titulo.textContent = grupo;
    alvo.appendChild(titulo);
    for (const [tipo, def] of Object.entries(CATALOG)) {
      if (def.grupo !== grupo) continue;
      const b = document.createElement('button');
      b.className = 'peca';
      b.innerHTML = `<span class="thumb" style="background:linear-gradient(140deg,${CORES[tipo]},${CORES[tipo]}bb);color:#fff;font-size:10px;font-weight:800;letter-spacing:.04em">${iniciais(def.nome)}</span><span class="n">${def.nome}</span>`;
      b.title = def.desc;
      b.onclick = () => adicionarPeca(tipo);
      alvo.appendChild(b);
    }
  }
}

function montarModelosMini() {
  const alvo = $('#modelosMini');
  alvo.innerHTML = '';
  for (const [chave, m] of Object.entries(MODELOS)) {
    const b = document.createElement('button');
    b.className = 'peca';
    b.innerHTML = `<span class="thumb" style="background:linear-gradient(140deg,${CORES_MODELO[chave]},${CORES_MODELO[chave]}bb);color:#fff;font-size:10px;font-weight:800">${iniciais(m.nome)}</span><span class="n">${m.nome}</span>`;
    b.onclick = () => abrirModelo(chave);
    alvo.appendChild(b);
  }
}

function adicionarPeca(tipo, pos) {
  const p = pos || [aleatorio(-1.5, 1.5), 0, aleatorio(-1.2, 1.2)];
  const id = proximoId(tipo);
  estado.partes.push({ id, tipo, pos: p, rot: [0, 0, 0], escala: 1 });
  mundo.adicionarPeca(id, tipo, p);
  mundo.selecionar(id);
  atualizarTudo();
  aviso(`${CATALOG[tipo].nome} adicionada`);
}

const aleatorio = (a, b) => a + Math.random() * (b - a);

const CORES = {
  arduino: '#0a5fa8', esp32: '#23232d', servo: '#2f6fed', ultrasonic: '#1a4f9c', ir: '#1a4f9c',
  dht11: '#1f6b3a', l298n: '#b02222', motor: '#e0a80f', led: '#e03131', buzzer: '#1b1b22',
  oled: '#1a4f9c', imu: '#1a4f9c', bateria: '#2b2b34', chassi: '#7a3fc0', placa: '#8b5cf6', roldana: '#aeb6c0'
};
const iniciais = (nome) => nome.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const CORES_MODELO = { cao: '#7a3fc0', rover: '#b02222', solarvision: '#e0a80f', humanoide: '#2f6fed' };

// ------------------------------------------------------------------ abrir modelo / projeto
function abrirModelo(chave) {
  const m = MODELOS[chave];
  if (!m) return;
  parar();
  contadorId = 1;
  estado.nome = m.nome;
  estado.template = chave;
  estado.demo = m.demo;
  estado.partes = m.partes.map((p) => ({ ...p, pos: [...p.pos], rot: [...p.rot] }));
  estado.codigo = m.codigo;
  estado.blocos = blocosDoModelo(chave);
  estado.fios = [];
  mundo.limpar();
  for (const p of estado.partes) mundo.adicionarPeca(p.id, p.tipo, p.pos, p.rot, p.escala);
  for (const [a, b] of m.fios) {
    const [pa, pia] = a.split(':');
    const [pb, pib] = b.split(':');
    criarFio({ part: pa, pino: pia }, { part: pb, pino: pib }, true);
  }
  mundo.focarTudo();
  $('#projNome').value = m.nome;
  painelCodigo.setCodigo(estado.codigo);
  painelCodigo.setBlocos(estado.blocos);
  painelCodigo.limparSerial();
  painelCodigo.serial(`Modelo "${m.nome}" carregado — ${estado.partes.length} peças, ${estado.fios.length} fios.`);
  atualizarTudo();
  fecharModal();
}

function abrirProjeto(dados) {
  parar();
  estado.nome = dados.nome || 'Meu robô';
  estado.partes = dados.partes || [];
  estado.fios = [];
  estado.codigo = dados.codigo || '';
  estado.blocos = dados.blocos || [];
  estado.demo = dados.demo || null;
  estado.template = dados.template || null;
  contadorId = 1 + estado.partes.length;
  mundo.limpar();
  for (const p of estado.partes) mundo.adicionarPeca(p.id, p.tipo, p.pos, p.rot, p.escala);
  for (const f of dados.fios || []) criarFio(f.a, f.b, true, f.tipo);
  mundo.focarTudo();
  $('#projNome').value = estado.nome;
  painelCodigo.setCodigo(estado.codigo);
  painelCodigo.setBlocos(estado.blocos);
  atualizarTudo();
}

function blocosDoModelo(chave) {
  const base = [
    { tipo: 'led', pino: 13, estado: 'HIGH' },
    { tipo: 'esperar', ms: 400 },
    { tipo: 'led', pino: 13, estado: 'LOW' },
    { tipo: 'esperar', ms: 400 },
    { tipo: 'ler' }
  ];
  if (chave === 'rover') return [{ tipo: 'motor', dir: 'frente', vel: 200 }, { tipo: 'esperar', ms: 900 }, { tipo: 'ler' }, ...base];
  if (chave === 'cao' || chave === 'humanoide') return [{ tipo: 'servo', pino: 5, angulo: 45 }, { tipo: 'esperar', ms: 500 }, { tipo: 'servo', pino: 5, angulo: 90 }, ...base];
  return base;
}

// ------------------------------------------------------------------ fios
function tipoPino(partId, pinoId) {
  const p = mundo.partes.get(partId);
  if (!p) return null;
  const def = p.grupo.userData.pinos?.find((x) => x.id === pinoId);
  return def ? def.tipo : null;
}

const PODER = ['5v', '3v3', 'vin', 'pwr'];

function validaFio(ta, tb) {
  if (!ta || !tb) return { ok: false, motivo: 'Pino desconhecido' };
  if (ta === tb && (ta === 'gnd' || ta === 'sig')) return { ok: true };
  if (PODER.includes(ta) && PODER.includes(tb)) return { ok: true };
  if (ta === 'out' && tb === 'out') return { ok: true };
  if (PODER.includes(ta) && tb === 'gnd') return { ok: false, motivo: 'Isso é um curto: energia direto no GND.' };
  if (ta === 'gnd' && PODER.includes(tb)) return { ok: false, motivo: 'Isso é um curto: GND direto na energia.' };
  if (PODER.includes(ta) || PODER.includes(tb)) return { ok: false, motivo: 'Energia não vai em pino de sinal: queima o sensor.' };
  return { ok: false, motivo: 'Esses pinos não combinam.' };
}

function criarFio(a, b, silencioso = false, tipoForcado) {
  const ta = tipoPino(a.part, a.pino);
  const tb = tipoPino(b.part, b.pino);
  const v = validaFio(ta, tb);
  if (!v.ok && !tipoForcado) { aviso(v.motivo, 'erro'); return false; }
  const existente = estado.fios.find((f) =>
    (f.a.part === a.part && f.a.pino === a.pino && f.b.part === b.part && f.b.pino === b.pino) ||
    (f.a.part === b.part && f.a.pino === b.pino && f.b.part === a.part && f.b.pino === a.pino));
  if (existente) { if (!silencioso) aviso('Esse fio já existe'); return false; }
  const tipo = tipoForcado || (ta === 'gnd' || tb === 'gnd' ? 'gnd' : PODER.includes(ta) || PODER.includes(tb) ? '5v' : ta === 'out' ? 'out' : 'sig');
  const id = proximoId('f');
  estado.fios.push({ id, a, b, tipo });
  mundo.adicionarFio(id, a, b, tipo);
  if (!silencioso) {
    aviso(`Fio ligado: ${rotuloPino(a)} → ${rotuloPino(b)}`, 'ok');
    painelCodigo?.serial(`Fio: ${rotuloPino(a)} → ${rotuloPino(b)}`);
  }
  atualizarTudo();
  return true;
}

function rotuloPino(p) {
  const parte = mundo.partes.get(p.part);
  const nome = parte ? parte.def.nome.split(' ')[0] : p.part;
  return `${nome} ${p.pino}`;
}

// ------------------------------------------------------------------ UI
function ligarUI() {
  document.querySelectorAll('#tools .tool[data-tool]').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('#tools .tool[data-tool]').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      mundo.ferramenta = b.dataset.tool;
      $('#dica').textContent = {
        mover: 'Arraste a peça para mover pela bancada',
        girar: 'Arraste para girar a peça (snap de 15° com a Grade ligada)',
        escalar: 'Arraste para aumentar ou diminuir a peça',
        clonar: 'Clique numa peça para duplicar',
        apagar: 'Clique numa peça para apagar'
      }[b.dataset.tool] || '';
    };
  });

  $('#btnEncaixar').onclick = (e) => {
    mundo.encaixar = !mundo.encaixar;
    e.currentTarget.classList.toggle('on', mundo.encaixar);
    aviso(mundo.encaixar ? 'Encaixe na grade ligado' : 'Encaixe na grade desligado');
  };
  $('#btnFocar').onclick = () => mundo.focarTudo();
  $('#btnMais').onclick = () => mundo.zoom(0.82);
  $('#btnMenos').onclick = () => mundo.zoom(1.22);

  document.querySelectorAll('#modos button').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('#modos button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      mundo.vista(b.dataset.modo);
    };
  });

  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (!b) return;
    trocarAba(b.dataset.aba);
  });

  $('#btnRodar').onclick = () => (rodando ? parar() : rodar());
  $('#btnSalvar').onclick = () => salvarLocal();
  $('#btnModelos').onclick = () => abrirModalModelos();
  $('#fecharModal').onclick = fecharModal;
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') fecharModal(); });
  $('#projNome').addEventListener('input', (e) => { estado.nome = e.target.value || 'Meu robô'; });
  $('#projNome').addEventListener('change', () => salvarLocal());

  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (e.key === 'f' || e.key === 'F') { mundo.focarTudo(); }
    if (e.key === 'Delete' || e.key === 'Backspace') { if (mundo.selecionado) { mundo.removerPeca(mundo.selecionado); atualizarTudo(); } }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); if (mundo.selecionado) duplicar(mundo.selecionado); }
    if (e.key === ' ') { e.preventDefault(); }
  });
}

function trocarAba(aba) {
  document.querySelectorAll('#tabs .tab').forEach((x) => x.classList.toggle('on', x.dataset.aba === aba));
  const codigo = aba === 'codigo';
  $('#app').classList.toggle('code-open', codigo);
  mundo.definirModoFiacao(aba === 'fiacao');
  if (aba === 'fiacao') {
    mundo.vista('topo');
    $('#dica').textContent = 'Clique num pino e depois no outro para ligar o fio';
  } else if (aba === 'codigo') {
    $('#dica').textContent = 'Escreva ou monte por blocos, compile e rode o código';
    painelCodigo.desenharGutter();
  } else {
    $('#dica').textContent = 'Clique numa peça para selecionar · arraste para mover';
  }
  setTimeout(() => mundo.redimensionar(), 60);
}

// ------------------------------------------------------------------ props
function renderProps() {
  const alvo = $('#props');
  const id = mundo.selecionado;
  if (!id) { alvo.innerHTML = '<div class="vazio">Nada selecionado.<br>Clique numa peça na bancada.</div>'; return; }
  const p = mundo.partes.get(id);
  if (!p) return;
  const def = p.def;
  alvo.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:9px">
      <span style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;color:#fff;font-weight:800;font-size:10px;background:${CORES[p.tipo] || '#892cdd'}">${iniciais(def.nome)}</span>
      <div><b style="font-family:Sora;font-size:12.5px">${def.nome}</b>
      <div style="font-size:10.5px;color:var(--cinza)">${def.desc}</div></div>
    </div>
    <div class="linha"><label>X</label><input type="number" step="0.1" id="pX" value="${p.pos[0].toFixed(2)}"></div>
    <div class="linha"><label>Y</label><input type="number" step="0.1" id="pY" value="${p.pos[1].toFixed(2)}"></div>
    <div class="linha"><label>Z</label><input type="number" step="0.1" id="pZ" value="${p.pos[2].toFixed(2)}"></div>
    <div class="linha"><label>Giro</label><input type="number" step="15" id="pR" value="${Math.round((p.rot[1] * 180) / Math.PI)}"></div>
    <div class="linha"><label>Tamanho</label><input type="number" step="0.1" min="0.3" max="2.5" id="pS" value="${p.escala.toFixed(2)}"></div>
    <div class="linha"><label>Massa</label><b style="font-size:11.5px">${(def.massa * p.escala).toFixed(3)} kg</b></div>
    <div class="chips">${(p.grupo.userData.pinos || []).map((x) => `<span class="chip">${x.id}</span>`).join('') || '<span class="chip">estrutura</span>'}</div>
    <div style="display:flex;gap:6px;margin-top:10px">
      <button class="btn ghost" id="pDup" style="flex:1;padding:6px;font-size:11.5px;justify-content:center">Duplicar</button>
      <button class="btn ghost" id="pDel" style="flex:1;padding:6px;font-size:11.5px;justify-content:center;color:var(--erro);border-color:#f5c2c2">Apagar</button>
    </div>`;
  const aplicar = () => {
    p.pos[0] = +$('#pX').value; p.pos[1] = +$('#pY').value; p.pos[2] = +$('#pZ').value;
    p.rot[1] = (+$('#pR').value * Math.PI) / 180;
    p.escala = Math.min(2.5, Math.max(0.3, +$('#pS').value));
    p.grupo.position.set(...p.pos);
    p.grupo.rotation.set(...p.rot);
    p.grupo.scale.setScalar(p.escala);
    mundo.atualizarFios();
  };
  ['pX', 'pY', 'pZ', 'pR', 'pS'].forEach((k) => { $('#' + k).oninput = aplicar; });
  $('#pDup').onclick = () => duplicar(id);
  $('#pDel').onclick = () => { mundo.removerPeca(id); atualizarTudo(); };
}

function duplicar(id) {
  const p = mundo.partes.get(id);
  if (!p) return;
  const novo = proximoId(p.tipo);
  const pos = [p.pos[0] + 0.5, p.pos[1], p.pos[2] + 0.5];
  estado.partes.push({ id: novo, tipo: p.tipo, pos, rot: [...p.rot], escala: p.escala });
  mundo.adicionarPeca(novo, p.tipo, pos, p.rot, p.escala);
  mundo.selecionar(novo);
  atualizarTudo();
  aviso('Peça duplicada');
}

function renderFios() {
  const alvo = $('#listaWires');
  $('#tagWires').textContent = `${estado.fios.length} fio${estado.fios.length === 1 ? '' : 's'}`;
  if (!estado.fios.length) {
    alvo.innerHTML = '<div class="vazio">Nenhum fio ainda. Abra a aba <b>Fiação</b> e ligue pino a pino.</div>';
    return;
  }
  alvo.innerHTML = '';
  for (const f of estado.fios) {
    const cor = { '5v': '#e03131', '3v3': '#ff8c42', vin: '#e03131', gnd: '#1b1b22', sig: '#f5b301', out: '#892cdd', pwr: '#e03131' }[f.tipo] || '#892cdd';
    const row = document.createElement('div');
    row.className = 'wire-row';
    row.innerHTML = `<span class="dot" style="background:${cor}"></span><span>${rotuloPino(f.a)} → ${rotuloPino(f.b)}</span><button class="x">✕</button>`;
    row.querySelector('.x').onclick = () => { mundo.removerFio(f.id); atualizarTudo(); };
    alvo.appendChild(row);
  }
}

function renderStatus() {
  const n = mundo.partes.size;
  const massa = [...mundo.partes.values()].reduce((s, p) => s + p.def.massa * p.escala, 0);
  $('#numPecas').textContent = n;
  $('#numFios').textContent = estado.fios.length;
  $('#massaTotal').textContent = massa.toFixed(2).replace('.', ',') + ' kg';
  const energia = Math.min(100, estado.fios.length * 9);
  $('#energia').style.width = energia + '%';
  const st = $('#statusSim');
  st.classList.toggle('rodando', rodando);
  st.querySelector('span:last-child').innerHTML = `<b>${rodando ? 'Rodando' : 'Parado'}</b> · ${n} peças`;
  $('#btnRodar').textContent = rodando ? '■ Parar' : '▶ Rodar';
  $('#btnRodar').className = 'btn ' + (rodando ? 'stop' : 'run');
}

function atualizarTudo() {
  renderProps();
  renderFios();
  renderStatus();
  $('#projSalvo').textContent = 'alterado';
}

function aviso(texto, tipo = '') {
  const div = document.createElement('div');
  div.className = 'toast ' + tipo;
  div.textContent = texto;
  $('#toasts').appendChild(div);
  setTimeout(() => { div.style.opacity = '0'; div.style.transition = 'opacity .3s'; }, 2200);
  setTimeout(() => div.remove(), 2600);
}

function aoMudarMundo(evento, dado) {
  if (evento === 'ligar' && dado) criarFio(dado.a, dado.b);
  if (evento === 'clonar' && dado) duplicar(dado);
  if (evento === 'selecionar') renderProps();
  if (evento === 'fio' || evento === 'remover' || evento === 'adicionar') atualizarTudo();
}

// ------------------------------------------------------------------ rodar
function compilarSketch(cpp) {
  const r = compilar(cpp);
  compiladoAtual = r;
  if (!r.ok) {
    for (const e of r.erros) painelCodigo.serial('erro: ' + e, 'erro');
    aviso('Não compilou: ' + r.erros[0], 'erro');
  }
  return r;
}

function mapaDeFios() {
  const mapa = new Map(); // numero do pino da placa -> [{part, pino, tipo}]
  for (const f of estado.fios) {
    const pa = mundo.partes.get(f.a.part), pb = mundo.partes.get(f.b.part);
    if (!pa || !pb) continue;
    const par = [[pa, f.b], [pb, f.a]];
    for (const [placa, outro] of par) {
      if (!['arduino', 'esp32'].includes(placa.tipo)) continue;
      const num = numeroPino(placa.tipo, f.a.part === placa.id ? f.a.pino : f.b.pino);
      if (num === null) continue;
      if (!mapa.has(num)) mapa.set(num, []);
      const op = mundo.partes.get(outro.part);
      mapa.get(num).push({ part: outro.part, pino: outro.pino, tipoParte: op?.tipo });
    }
  }
  return mapa;
}

function numeroPino(tipoPlaca, pinoId) {
  let m = /^D(\d+)$/.exec(pinoId);
  if (m) return +m[1];
  m = /^A(\d+)$/.exec(pinoId);
  if (m) return 14 + +m[1];
  return null;
}

function partesNoPino(pino) {
  const mapa = mapaDeFios();
  return mapa.get(pino) || [];
}

function apiSimulacao() {
  return {
    digitalWrite(pino, valor) {
      for (const alvo of partesNoPino(pino)) {
        const p = mundo.partes.get(alvo.part);
        if (!p) continue;
        if (alvo.tipoParte === 'led' && alvo.pino === 'A') definirLed(p, valor);
        if (alvo.tipoParte === 'buzzer' && alvo.pino === '+') definirLed(p, valor);
        if (alvo.tipoParte === 'servo' && alvo.pino === 'SIG') moverServo(p, valor ? 90 : 0);
        if (alvo.tipoParte === 'l298n') definirMotor(alvo.pino, valor);
      }
    },
    analogWrite(pino, valor) {
      for (const alvo of partesNoPino(pino)) {
        const p = mundo.partes.get(alvo.part);
        if (alvo.tipoParte === 'led') definirLed(p, valor > 0 ? 1 : 0, valor / 255);
      }
    },
    digitalRead(pino) {
      for (const alvo of partesNoPino(pino)) {
        if (alvo.tipoParte === 'ir' || alvo.tipoParte === 'ultrasonic') return medirDistancia() < 30 ? 1 : 0;
      }
      return 0;
    },
    servoWrite(nomeServo, idx, angulo) {
      const anexo = (compiladoAtual?.anexos || []).find((a) => a.servo === nomeServo && (idx === null || a.idx === idx));
      if (!anexo) return;
      for (const alvo of partesNoPino(anexo.pino)) {
        const p = mundo.partes.get(alvo.part);
        if (p && alvo.tipoParte === 'servo') moverServo(p, angulo);
      }
    },
    serial(texto) { painelCodigo.serial(texto); },
    chamada(nome) {
      if (nome === (compiladoAtual?.distanciaFn || 'distanciaCm')) return medirDistancia();
      return 0;
    }
  };
}

function definirLed(p, valor, brilho = 1) {
  const bulbo = p.grupo.getObjectByName('bulbo');
  if (!bulbo) return;
  const on = valor ? brilho : 0;
  bulbo.material.emissive.setHex(on ? 0xff5a4d : 0x330000);
  bulbo.material.emissiveIntensity = on ? 2.2 : 0.25;
  bulbo.material.color.setHex(on ? 0xff8a80 : 0xff3b30);
}

function moverServo(p, angulo) {
  const horn = p.grupo.getObjectByName('horn');
  if (!horn) return;
  const alvo = ((Math.max(0, Math.min(180, angulo)) - 90) * Math.PI) / 180;
  horn.userData.alvo = alvo;
}

function definirMotor(pino, valor) {
  if (pino === 'IN1') motor.in1 = valor;
  if (pino === 'IN2') motor.in2 = valor;
  if (pino === 'IN3') motor.in3 = valor;
  if (pino === 'IN4') motor.in4 = valor;
  const frente = (motor.in1 && !motor.in2) || (motor.in3 && !motor.in4);
  const tras = (!motor.in1 && motor.in2) || (!motor.in3 && motor.in4);
  motor.dir = frente ? 1 : tras ? -1 : 0;
  motor.vel = motor.dir ? 1 : 0;
}

function medirDistancia() {
  const sensor = [...mundo.partes.values()].find((p) => p.tipo === 'ultrasonic');
  if (!sensor) return 120;
  const origem = new THREE.Vector3();
  sensor.grupo.getWorldPosition(origem);
  const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(sensor.grupo.getWorldQuaternion(new THREE.Quaternion()));
  const raycaster = new THREE.Raycaster(origem, dir, 0.1, 60);
  const alvos = mundo.alvo.visible ? [mundo.alvo] : [];
  const hit = alvos.length ? raycaster.intersectObjects(alvos, true)[0] : null;
  if (!hit) return 200;
  return Math.max(2, Math.round(hit.distance * 5));
}

function rodar() {
  if (rodando) return;
  const cpp = painelCodigo.getCodigo();
  const r = compilar(cpp);
  compiladoAtual = r;
  document.getElementById('cLinhas').textContent = r.stats.linhas;
  document.getElementById('cFuncoes').textContent = r.stats.funcoes;
  document.getElementById('cVars').textContent = r.stats.vars;
  document.getElementById('cTempo').textContent = r.stats.tempo + ' ms';
  if (!r.ok) { for (const e of r.erros) painelCodigo.serial('erro: ' + e, 'erro'); aviso('Corrija o código para rodar', 'erro'); return; }

  rodando = true;
  motor = { dir: 0, vel: 0, in1: 0, in2: 0, in3: 0, in4: 0 };
  mundo.alvo.visible = [...mundo.partes.values()].some((p) => p.tipo === 'ultrasonic');
  maquina = new Maquina(r, apiSimulacao());
  t0 = performance.now();
  tUltimo = t0;
  painelCodigo.limparSerial();
  painelCodigo.serial('▶ Simulação iniciada');
  painelCodigo.marcarRodando(true);
  renderStatus();
  trocarAba('codigo');
}

function parar() {
  if (!rodando) return;
  rodando = false;
  maquina = null;
  motor = { dir: 0, vel: 0 };
  mundo.alvo.visible = false;
  painelCodigo?.marcarRodando(false);
  painelCodigo?.serial('■ Simulação parada');
  renderStatus();
}

// ------------------------------------------------------------------ animação
function loopSim(agora) {
  setTimeout(() => { mundo.redimensionar(); mundo.focarTudo(); }, 120);
  setTimeout(() => { mundo.redimensionar(); mundo.focarTudo(); }, 600);
  requestAnimationFrame(loopSim);
  const dt = Math.min(0.05, (agora - (tUltimo || agora)) / 1000);
  const dtSim = Math.min(0.3, (agora - (tUltimo || agora)) / 1000);
  tUltimo = agora;
  const t = (agora - t0) / 1000;

  // serras dos servos
  for (const [, p] of mundo.partes) {
    const horn = p.grupo.getObjectByName('horn');
    if (horn && horn.userData.alvo !== undefined) {
      horn.rotation.y += (horn.userData.alvo - horn.rotation.y) * Math.min(1, dt * 9);
    }
  }

  if (rodando && maquina) {
    maquina.passo(dtSim * 1000);
    // movimento do robô pelos motores
    if (motor.dir && maquina.espera > 0) {
      const perto = medirDistancia() <= 10;
      if (!(motor.dir > 0 && perto)) mundo.grupoRobo.position.z -= motor.dir * dtSim * 0.9;
    }
    // rodas girando
    for (const [, p] of mundo.partes) {
      if (p.tipo !== 'motor') continue;
      const roda = p.grupo.getObjectByName('roda');
      if (roda) roda.rotation.x -= motor.dir * dt * 9;
    }
    // corpo do robô: passada / gingado
    if (estado.demo) demoRobo(estado.demo, t, dt);
  }
}

function demoRobo(tipo, t, dt) {
  const p = (id) => mundo.partes.get(id)?.grupo;
  if (tipo === 'cao') {
    ['FL', 'FR', 'BL', 'BR'].forEach((k, i) => {
      const perna = p('perna' + k);
      if (perna) perna.rotation.x = (perna.userData.baseRot?.x || 0) + Math.sin(t * 5 + (i % 2 ? Math.PI : 0)) * 0.3;
      const servo = p('servo' + k);
      const horn = servo?.getObjectByName('horn');
      if (horn) horn.rotation.y = Math.sin(t * 5 + (i % 2 ? Math.PI : 0)) * 0.5;
    });
    const rabo = p('rabo')?.getObjectByName('horn');
    if (rabo) rabo.rotation.y = Math.sin(t * 7) * 0.8;
    const corpo = p('corpo');
    if (corpo) corpo.position.y = 0.62 + Math.sin(t * 10) * 0.015;
  } else if (tipo === 'rover' || tipo === 'solar') {
    const braco = p(tipo === 'rover' ? 'braco' : 'ombroE')?.getObjectByName('horn');
    if (braco) braco.rotation.y = Math.sin(t * 1.4) * 0.6;
    const garra = p('garra')?.getObjectByName('horn');
    if (garra) garra.rotation.y = Math.sin(t * 1.4 + 1) * 0.5;
    const tela = p('tela')?.getObjectByName('tela');
    if (tela) {
      const brilho = 0.55 + Math.sin(t * 2.2) * 0.25;
      tela.material.color.setRGB(0.35 * brilho, 0.85 * brilho, 1 * brilho);
    }
    const chassi = p('chassi');
    if (chassi && motor.dir) chassi.rotation.z = Math.sin(t * 14) * 0.012;
  } else if (tipo === 'humanoide') {
    ['ombroE', 'ombroD'].forEach((k, i) => {
      const horn = p(k)?.getObjectByName('horn');
      if (horn) horn.rotation.y = Math.sin(t * 3 + i * Math.PI) * 0.6;
    });
    ['pernaE', 'pernaD'].forEach((k, i) => {
      const perna = p(k);
      if (perna) perna.rotation.x = (perna.userData.baseRot?.x || 0) + Math.sin(t * 3 + i * Math.PI) * 0.22;
    });
    ['bracoE', 'bracoD'].forEach((k, i) => {
      const braco = p(k);
      if (braco) braco.rotation.x = (braco.userData.baseRot?.x || 0) + Math.sin(t * 2.4 + i * Math.PI) * 0.18;
    });
    const quadril = p('quadril');
    if (quadril) quadril.position.y = 0.9 + Math.sin(t * 6) * 0.02;
  }
}

// ------------------------------------------------------------------ modal + salvar
function abrirModalModelos() {
  const corpo = $('#modalCorpo');
  corpo.innerHTML = '';
  for (const [chave, m] of Object.entries(MODELOS)) {
    const b = document.createElement('button');
    b.className = 'modelo';
    b.innerHTML = `<div class="emo" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#fff;font-weight:800;font-size:12px;background:linear-gradient(140deg,${CORES_MODELO[chave]},${CORES_MODELO[chave]}bb)">${iniciais(m.nome)}</div><b>${m.nome}</b><span>${m.resumo}</span>`;
    b.onclick = () => abrirModelo(chave);
    corpo.appendChild(b);
  }
  $('#modalTitulo').textContent = 'Modelos prontos';
  $('#modalSub').textContent = 'Abra um robô montado, ligado e programado. Depois é só mexer.';
  $('#modal').classList.add('on');
}

function fecharModal() { $('#modal').classList.remove('on'); }

function salvarLocal() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({
      nome: estado.nome,
      partes: estado.partes,
      fios: estado.fios.map((f) => ({ a: f.a, b: f.b, tipo: f.tipo })),
      codigo: painelCodigo ? painelCodigo.getCodigo() : estado.codigo,
      blocos: painelCodigo?.blocos || estado.blocos,
      demo: estado.demo,
      template: estado.template
    }));
    $('#projSalvo').textContent = 'salvo';
    aviso('Projeto salvo neste navegador', 'ok');
  } catch (e) { aviso('Não consegui salvar: ' + e.message, 'erro'); }
}

function carregarLocal() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const d = JSON.parse(bruto);
    if (!d.partes?.length) return null;
    return d;
  } catch { return null; }
}

iniciar();
