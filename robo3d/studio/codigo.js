// Painel de código do Estúdio 3D — Academe (blocos + Arduino C++ + monitor serial)
import { blocosParaCpp } from './sim.js';

const PINOS = [2, 3, 4, 5, 6, 9, 10, 11, 12, 13];

export class PainelCodigo {
  constructor({ aoCompilar, aoRodar, aoEditar }) {
    this.aoCompilar = aoCompilar;
    this.aoRodar = aoRodar;
    this.aoEditar = aoEditar;
    this.lingua = 'blocos';
    this.blocos = [];
    this.cpp = '';

    this.elEditor = document.getElementById('editor');
    this.elGutter = document.getElementById('gutter');
    this.elBlocos = document.getElementById('blocos');
    this.elSerial = document.getElementById('serial');
    this.elPill = document.getElementById('serialPill');

    document.getElementById('segLingua').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      this.trocarLingua(b.dataset.lingua);
    });

    this.elEditor.addEventListener('input', () => {
      this.cpp = this.elEditor.value;
      this.desenharGutter();
      this.aoEditar?.(this.cpp);
    });
    this.elEditor.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = this.elEditor.selectionStart;
        this.elEditor.value = this.elEditor.value.slice(0, s) + '  ' + this.elEditor.value.slice(this.elEditor.selectionEnd);
        this.elEditor.selectionStart = this.elEditor.selectionEnd = s + 2;
        this.cpp = this.elEditor.value;
        this.desenharGutter();
      }
    });

    this.trocarLingua('blocos');
    document.getElementById('btnCompilar').addEventListener('click', () => this.compilarAgora());
    document.getElementById('btnRodarCodigo').addEventListener('click', () => {
      const r = this.compilarAgora();
      if (r?.ok) this.aoRodar?.();
    });
  }

  trocarLingua(lingua) {
    this.lingua = lingua;
    document.querySelectorAll('#segLingua button').forEach((b) => b.classList.toggle('on', b.dataset.lingua === lingua));
    const blocos = lingua === 'blocos';
    this.elBlocos.style.display = blocos ? 'flex' : 'none';
    this.elEditor.style.display = blocos ? 'none' : 'block';
    this.elGutter.style.display = blocos ? 'none' : 'block';
    document.getElementById('arqNome').textContent = blocos ? 'blocos.ino (gerado)' : 'sketch.ino';
    if (blocos) this.desenharBlocos();
  }

  setBlocos(blocos) {
    this.blocos = blocos || [];
    this.desenharBlocos();
  }

  setCodigo(cpp) {
    this.cpp = cpp || '';
    this.elEditor.value = this.cpp;
    this.desenharGutter();
  }

  getCodigo() {
    return this.lingua === 'blocos' ? blocosParaCpp(this.blocos) : this.elEditor.value;
  }

  desenharGutter() {
    const n = this.elEditor.value.split('\n').length;
    this.elGutter.textContent = Array.from({ length: Math.max(n, 1) }, (_, i) => i + 1).join('\n');
    this.elGutter.scrollTop = this.elEditor.scrollTop;
  }

  compilarAgora() {
    const r = this.aoCompilar?.(this.getCodigo());
    if (!r) return r;
    document.getElementById('cLinhas').textContent = r.stats.linhas;
    document.getElementById('cFuncoes').textContent = r.stats.funcoes;
    document.getElementById('cVars').textContent = r.stats.vars;
    document.getElementById('cTempo').textContent = r.stats.tempo + ' ms';
    return r;
  }

  serial(texto, tipo = '') {
    const div = document.createElement('div');
    if (tipo === 'erro') div.className = 'e';
    const h = new Date();
    const carimbo = `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}:${String(h.getSeconds()).padStart(2, '0')}`;
    div.innerHTML = `<span class="t">${carimbo}</span> ${escapar(texto)}`;
    this.elSerial.appendChild(div);
    while (this.elSerial.children.length > 260) this.elSerial.removeChild(this.elSerial.firstChild);
    this.elSerial.scrollTop = this.elSerial.scrollHeight;
  }

  limparSerial() { this.elSerial.innerHTML = ''; }

  marcarRodando(ligado) {
    this.elPill.textContent = ligado ? 'rodando' : 'parado';
    this.elPill.style.color = ligado ? 'var(--ok)' : 'var(--cinza)';
  }

  // ---------------- blocos ----------------
  desenharBlocos() {
    this.elBlocos.innerHTML = '';
    this.elBlocos.appendChild(this.linhaBlocos(this.blocos, 0));
  }

  linhaBlocos(lista, nivel) {
    const wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '6px';
    lista.forEach((b, idx) => wrap.appendChild(this.blocoEl(b, lista, idx, nivel)));
    const add = document.createElement('div');
    add.className = 'add-bloco';
    for (const t of [
      { tipo: 'led', txt: 'pino' },
      { tipo: 'esperar', txt: 'esperar' },
      { tipo: 'servo', txt: 'servo' },
      { tipo: 'motor', txt: 'motor' },
      { tipo: 'serial', txt: 'monitor' },
      { tipo: 'ler', txt: 'ler distância' },
      { tipo: 'repetir', txt: 'repetir' }
    ]) {
      const bt = document.createElement('button');
      bt.textContent = '+ ' + t.txt;
      bt.onclick = () => {
        lista.push(novoBloco(t.tipo));
        this.desenharBlocos();
        this.atualizarCpp();
      };
      add.appendChild(bt);
    }
    wrap.appendChild(add);
    return wrap;
  }

  blocoEl(b, lista, idx, nivel) {
    const el = document.createElement('div');
    el.className = 'bloco' + (b.tipo === 'repetir' ? ' rep' : '');
    const cab = document.createElement('div');
    cab.style.display = 'flex';
    cab.style.flexWrap = 'wrap';
    cab.style.gap = '5px';
    cab.style.alignItems = 'center';
    cab.style.width = '100%';

    const sel = (valor, opcoes, ao) => {
      const s = document.createElement('select');
      for (const o of opcoes) {
        const op = document.createElement('option');
        op.value = o.v ?? o; op.textContent = o.t ?? o;
        if (String(op.value) === String(valor)) op.selected = true;
        s.appendChild(op);
      }
      s.onchange = () => { ao(s.value); this.atualizarCpp(); };
      return s;
    };
    const num = (valor, ao, min = 0, max = 10000) => {
      const i = document.createElement('input');
      i.type = 'number'; i.min = min; i.max = max; i.value = valor;
      i.onchange = () => { ao(+i.value); this.atualizarCpp(); };
      return i;
    };
    const txt = (valor, ao, ph) => {
      const i = document.createElement('input');
      i.type = 'text'; i.value = valor; i.placeholder = ph || '';
      i.style.width = '150px';
      i.onchange = () => { ao(i.value); this.atualizarCpp(); };
      return i;
    };
    const kw = (t) => { const s = document.createElement('span'); s.className = 'kw'; s.textContent = t; return s; };

    switch (b.tipo) {
      case 'led':
        cab.append(kw('pino'), sel(b.pino, PINOS, (v) => (b.pino = +v)), kw('em'), sel(b.estado, [{ v: 'HIGH', t: 'ligado' }, { v: 'LOW', t: 'desligado' }], (v) => (b.estado = v)));
        break;
      case 'esperar':
        cab.append(kw('esperar'), num(b.ms, (v) => (b.ms = v), 10, 20000), kw('ms'));
        break;
      case 'servo':
        cab.append(kw('servo no pino'), sel(b.pino, [9, 10, 5, 6, 11], (v) => (b.pino = +v)), kw('em'), num(b.angulo, (v) => (b.angulo = v), 0, 180), kw('graus'));
        break;
      case 'motor':
        cab.append(kw('motor'), sel(b.dir, [{ v: 'frente', t: 'para frente' }, { v: 'tras', t: 'para trás' }], (v) => (b.dir = v)), kw('velocidade'), num(b.vel, (v) => (b.vel = v), 0, 255));
        break;
      case 'serial':
        cab.append(kw('monitor:'), txt(b.texto, (v) => (b.texto = v), 'texto'));
        break;
      case 'ler':
        cab.append(kw('ler distância do sensor'));
        break;
      case 'repetir':
        cab.append(kw('repetir'), num(b.vezes, (v) => (b.vezes = v), 1, 60), kw('vezes'));
        break;
    }
    const del = document.createElement('button');
    del.className = 'del'; del.textContent = '✕';
    del.onclick = () => { lista.splice(idx, 1); this.desenharBlocos(); this.atualizarCpp(); };
    cab.appendChild(del);
    el.appendChild(cab);

    if (b.tipo === 'repetir') {
      b.corpo = b.corpo || [];
      const dentro = document.createElement('div');
      dentro.className = 'dentro';
      dentro.appendChild(this.linhaBlocos(b.corpo, nivel + 1));
      el.appendChild(dentro);
    }
    return el;
  }

  atualizarCpp() {
    // os blocos geram código na hora de compilar/rodar; o C++ escrito à mão fica guardado
    if (this.lingua === 'blocos') this.elEditor.value = blocosParaCpp(this.blocos);
  }
}

function novoBloco(tipo) {
  switch (tipo) {
    case 'led': return { tipo, pino: 13, estado: 'HIGH' };
    case 'esperar': return { tipo, ms: 500 };
    case 'servo': return { tipo, pino: 9, angulo: 90 };
    case 'motor': return { tipo, dir: 'frente', vel: 200 };
    case 'serial': return { tipo, texto: 'Olá, Academe!' };
    case 'ler': return { tipo };
    case 'repetir': return { tipo, vezes: 4, corpo: [] };
  }
  return { tipo };
}

function escapar(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
