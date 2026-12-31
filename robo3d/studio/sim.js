// Compilador/interpretador do Estúdio 3D — Academe
// Lê um sketch Arduino C++ de verdade (o subconjunto que aparece nas aulas):
// pinMode, digitalWrite, analogWrite, delay, Serial.print/println, Servo.attach/write,
// funções próprias que devolvem distância, for e if/else com comparações.

const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

// acha o corpo de uma função pelo nome
function corpoFuncao(src, nome) {
  const re = new RegExp('(^|[\\s\\w\\*\\[\\]]+)' + nome + '\\s*\\([^)]*\\)\\s*\\{', 'm');
  const m = re.exec(src);
  if (!m) return null;
  let i = m.index + m[0].length - 1;
  let nivel = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') nivel++;
    else if (src[j] === '}') { nivel--; if (nivel === 0) return src.slice(i + 1, j); }
  }
  return null;
}

// ---------- parser de comandos ----------
function parseBloco(src, ctx) {
  const saida = [];
  let i = 0;
  const pular = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  while (i < src.length) {
    pular();
    if (i >= src.length || src[i] === '}') break;
    // for (...)
    if (src.startsWith('for', i)) {
      const abre = src.indexOf('(', i);
      let nivel = 0, fecha = abre;
      for (let j = abre; j < src.length; j++) {
        if (src[j] === '(') nivel++;
        else if (src[j] === ')') { nivel--; if (nivel === 0) { fecha = j; break; } }
      }
      const cabeca = src.slice(abre + 1, fecha);
      let corpoAbre = src.indexOf('{', fecha);
      const proxPontoVirgula = src.indexOf(';', fecha);
      if (corpoAbre < 0 || (proxPontoVirgula >= 0 && proxPontoVirgula < corpoAbre)) corpoAbre = -1;
      if (corpoAbre < 0) {
        // for sem chaves: um comando só
        const fimCmd = src.indexOf(';', fecha);
        const corpo1 = parseBloco(src.slice(fecha + 1, fimCmd + 1), ctx);
        const mVar0 = /(?:int|long|byte)\s+(\w+)\s*=\s*(-?\d+)/.exec(cabeca);
        const mCond0 = new RegExp((mVar0 ? mVar0[1] : '\\w+') + '\\s*([<>]=?)\\s*(-?\\d+)').exec(cabeca);
        let vezes0 = 1;
        if (mVar0 && mCond0) {
          const ini = parseInt(mVar0[2], 10), fim = parseInt(mCond0[3], 10);
          vezes0 = mCond0[1].startsWith('<') ? Math.max(0, fim - ini) : Math.max(0, ini - fim);
          vezes0 = Math.min(vezes0, 60);
        }
        saida.push({ op: 'repetir', vezes: vezes0, corpo: corpo1, var: mVar0 ? mVar0[1] : null });
        i = fimCmd + 1;
        continue;
      }
      let nivel2 = 0, corpoFecha = corpoAbre;
      for (let j = corpoAbre; j < src.length; j++) {
        if (src[j] === '{') nivel2++;
        else if (src[j] === '}') { nivel2--; if (nivel2 === 0) { corpoFecha = j; break; } }
      }
      const corpo = parseBloco(src.slice(corpoAbre + 1, corpoFecha), ctx);
      const mVar = /(?:int|long|byte)\s+(\w+)\s*=\s*(-?\d+)/.exec(cabeca);
      const mCond = new RegExp((mVar ? mVar[1] : '\\w+') + '\\s*([<>]=?)\\s*(-?\\d+)').exec(cabeca);
      let vezes = 1;
      if (mVar && mCond) {
        const ini = parseInt(mVar[2], 10), fim = parseInt(mCond[3], 10);
        vezes = mCond[1].startsWith('<') ? Math.max(0, fim - ini) : Math.max(0, ini - fim);
        vezes = Math.min(vezes, 60);
      }
      saida.push({ op: 'repetir', vezes, corpo, var: mVar ? mVar[1] : null });
      i = corpoFecha + 1;
      continue;
    }
    // if (...)
    if (src.startsWith('if', i)) {
      const abre = src.indexOf('(', i);
      let nivel = 0, fecha = abre;
      for (let j = abre; j < src.length; j++) {
        if (src[j] === '(') nivel++;
        else if (src[j] === ')') { nivel--; if (nivel === 0) { fecha = j; break; } }
      }
      const cond = src.slice(abre + 1, fecha).trim();
      const corpoAbre = src.indexOf('{', fecha);
      let nivel2 = 0, corpoFecha = corpoAbre;
      for (let j = corpoAbre; j < src.length; j++) {
        if (src[j] === '{') nivel2++;
        else if (src[j] === '}') { nivel2--; if (nivel2 === 0) { corpoFecha = j; break; } }
      }
      const bloco = parseBloco(src.slice(corpoAbre + 1, corpoFecha), ctx);
      let fim = corpoFecha + 1;
      let senao = null;
      const resto = src.slice(fim);
      const mElse = /^\s*else\s*\{/.exec(resto);
      if (mElse) {
        const abreE = fim + mElse[0].length - 1;
        let nivel3 = 0, fechaE = abreE;
        for (let j = abreE; j < src.length; j++) {
          if (src[j] === '{') nivel3++;
          else if (src[j] === '}') { nivel3--; if (nivel3 === 0) { fechaE = j; break; } }
        }
        senao = parseBloco(src.slice(abreE + 1, fechaE), ctx);
        fim = fechaE + 1;
      }
      saida.push({ op: 'se', cond: condExpr(cond), corpo: bloco, senao });
      i = fim;
      continue;
    }
    // comando simples até ';'
    const fimStmt = src.indexOf(';', i);
    if (fimStmt < 0) break;
    const cmd = src.slice(i, fimStmt).trim();
    i = fimStmt + 1;
    const acao = compilarComando(cmd, ctx);
    if (acao) saida.push(acao);
  }
  return saida;
}

function condExpr(txt) {
  // d > 20 | digitalRead(5) == HIGH | temperatura < 30
  const mDig = /digitalRead\s*\(\s*(\d+)\s*\)\s*(==|!=)\s*(HIGH|LOW)/.exec(txt);
  if (mDig) return { tipo: 'digital', pino: +mDig[1], esperado: mDig[3], negar: mDig[2] === '!=' };
  const m = /([\w\[\]]+)\s*(<=|>=|==|!=|<|>)\s*(-?[\d.]+)/.exec(txt);
  if (m) return { tipo: 'num', var: m[1], cmp: m[2], valor: parseFloat(m[3]) };
  return { tipo: 'verdade' };
}

function compilarComando(cmd, ctx) {
  let m;
  if ((m = /digitalWrite\s*\(\s*(\d+)\s*,\s*(HIGH|LOW)\s*\)/.exec(cmd)))
    return { op: 'digital', pino: +m[1], valor: m[2] === 'HIGH' ? 1 : 0 };
  if ((m = /analogWrite\s*\(\s*(\d+)\s*,\s*(-?\d+)\s*\)/.exec(cmd)))
    return { op: 'analog', pino: +m[1], valor: +m[2] };
  if ((m = /delay\s*\(\s*(\d+)\s*\)/.exec(cmd))) return { op: 'esperar', ms: +m[1] };
  if ((m = /delayMicroseconds\s*\(\s*(\d+)\s*\)/.exec(cmd))) return { op: 'esperar', ms: 0, us: +m[1] };
  if ((m = /Serial\.(print|println)\s*\(\s*(.*?)\s*\)\s*$/.exec(cmd))) {
    const arg = m[2].replace(/\)\s*$/, '');
    return { op: 'serial', quebra: m[1] === 'println', arg: exprTexto(arg) };
  }
  if ((m = /(\w+)(?:\[(\d+)\])?\.write\s*\(\s*(-?\d+)\s*\)/.exec(cmd))) {
    return { op: 'servo', servo: m[1], idx: m[2] !== undefined ? +m[2] : null, angulo: +m[3] };
  }
  if ((m = /(\w+)(?:\[(\d+)\])?\.attach\s*\(\s*(\d+)\s*\)/.exec(cmd))) {
    ctx.attach.push({ servo: m[1], idx: m[2] !== undefined ? +m[2] : null, pino: +m[3] });
    return null;
  }
  if ((m = /(?:int|long|float|byte|unsigned\s+long)\s+(\w+)\s*=\s*(.+)$/.exec(cmd))) {
    return { op: 'atribuir', nome: m[1], expr: exprTexto(m[2]) };
  }
  if ((m = /(\w+)\s*=\s*(.+)$/.exec(cmd)) && !/^(pinMode|Serial)$/.test(m[1])) {
    return { op: 'atribuir', nome: m[1], expr: exprTexto(m[2]) };
  }
  if (/pinMode/.test(cmd)) return null;
  return null;
}

function exprTexto(txt) {
  txt = txt.trim();
  if (/^".*"$/.test(txt)) return { tipo: 'texto', valor: txt.slice(1, -1) };
  if (/^-?\d+$/.test(txt)) return { tipo: 'num', valor: +txt };
  const m = /^(\w+)\s*\(\s*\)$/.exec(txt);
  if (m) return { tipo: 'chamada', nome: m[1] };
  if (/^[\w\[\]]+$/.test(txt)) return { tipo: 'var', nome: txt };
  const m2 = /^(.+?)\s*\/\s*(\d+)$/.exec(txt);
  if (m2) return { tipo: 'divisao', de: exprTexto(m2[1]), por: +m2[2] };
  return { tipo: 'texto', valor: txt };
}

// ---------- compilar ----------
export function compilar(cpp) {
  const t0 = performance.now();
  const src = semComentarios(cpp);
  const ctx = { attach: [] };
  const setup = corpoFuncao(src, 'setup');
  const loop = corpoFuncao(src, 'loop');
  const erros = [];
  if (!setup) erros.push('Falta a função setup().');
  if (!loop) erros.push('Falta a função loop().');
  const funcoes = [...src.matchAll(/^\s*(?:void|int|long|float|bool)\s+(\w+)\s*\(/gm)].map((m) => m[1]);
  const helpers = funcoes.filter((f) => !['setup', 'loop'].includes(f));

  // servos declarados: Servo nome;
  const servos = [...src.matchAll(/Servo\s+(\w+)(\s*\[(\d+)\])?/g)].map((m) => ({ nome: m[1], tam: m[3] ? +m[3] : null }));
  // pinos declarados
  const consts = {};
  for (const m of src.matchAll(/(?:const\s+int|int|#define)\s+(\w+)\s*(?:=\s*)?(\d+)/g)) consts[m[1]] = +m[2];

  let programa = [];
  if (loop) programa = parseBloco(loop, ctx);
  const setupOps = setup ? parseBloco(setup, ctx) : [];
  const anexos = ctx.attach.slice();
  // attach dentro de setup já foi lido; varre também o corpo do loop
  for (const a of ctx.attach) if (!anexos.find((x) => x.servo === a.servo && x.idx === a.idx)) anexos.push(a);

  const vars = new Set([...src.matchAll(/(?:int|long|float|byte|bool)\s+(\w+)/g)].map((m) => m[1]));
  const linhas = cpp.split('\n').length;
  const tempo = Math.max(1, Math.round(performance.now() - t0 + linhas * 0.12));

  // expressões de distância: descobre qual função devolve distância
  const distanciaFn = helpers.find((f) => {
    const corpo = corpoFuncao(src, f) || '';
    return /pulseIn/.test(corpo);
  }) || null;

  return {
    ok: erros.length === 0,
    erros,
    stats: { linhas, funcoes: funcoes.length, vars: vars.size, tempo },
    programa,
    setupOps,
    anexos,
    servos,
    consts,
    distanciaFn,
    helpers
  };
}

// ---------- máquina de execução ----------
export class Maquina {
  constructor(compilado, api) {
    this.c = compilado;
    this.api = api;
    this.vars = {};
    this.serialBuf = '';
    this.espera = 0;
    this.pilha = [];
    this.reiniciar();
  }
  reiniciar() {
    this.pilha = [{ ops: this.c.programa, i: 0, repeticoes: 0 }];
    this.vars = {};
  }
  valor(expr) {
    if (!expr) return 0;
    switch (expr.tipo) {
      case 'num': return expr.valor;
      case 'texto': return expr.valor;
      case 'var': return this.vars[expr.nome] ?? this.c.consts[expr.nome] ?? 0;
      case 'chamada': return this.api.chamada(expr.nome);
      case 'divisao': return Math.round(this.valor(expr.de) / expr.por);
      default: return 0;
    }
  }
  condicao(c) {
    if (c.tipo === 'digital') {
      const v = this.api.digitalRead(c.pino);
      const esperado = c.esperado === 'HIGH' ? 1 : 0;
      return c.negar ? v !== esperado : v === esperado;
    }
    if (c.tipo === 'num') {
      const a = Number(this.vars[c.var] ?? this.c.consts[c.var] ?? 0);
      switch (c.cmp) {
        case '<': return a < c.valor;
        case '>': return a > c.valor;
        case '<=': return a <= c.valor;
        case '>=': return a >= c.valor;
        case '==': return a === c.valor;
        case '!=': return a !== c.valor;
      }
    }
    return true;
  }
  // avança até dtMs de tempo virtual; devolve true se ainda está rodando
  passo(dtMs) {
    let restante = dtMs;
    let guarda = 0;
    while (restante > 0 && guarda++ < 4000) {
      if (this.espera > 0) {
        const d = Math.min(restante, this.espera);
        this.espera -= d; restante -= d;
        continue;
      }
      const topo = this.pilha[this.pilha.length - 1];
      if (!topo) { this.reiniciar(); continue; }
      if (topo.i >= topo.ops.length) {
        if (topo.repeticoes !== undefined && topo.ops !== this.c.programa) {
          topo.repeticoes++;
          const limite = topo.limite ?? 1;
          if (topo.repeticoes < limite) { topo.i = 0; continue; }
        }
        this.pilha.pop();
        if (!this.pilha.length) { this.reiniciar(); return true; }
        continue;
      }
      const op = topo.ops[topo.i++];
      this.executar(op);
    }
    return true;
  }
  executar(op) {
    switch (op.op) {
      case 'digital': this.api.digitalWrite(op.pino, op.valor); break;
      case 'analog': this.api.analogWrite(op.pino, op.valor); break;
      case 'esperar': if (op.ms) this.espera = op.ms; break;
      case 'serial': {
        const v = this.valor(op.arg);
        this.serialBuf += (v === undefined || v === null ? '' : String(v)) + (op.quebra ? '\n' : '');
        if (op.quebra) { this.api.serial(this.serialBuf.replace(/\n$/, '')); this.serialBuf = ''; }
        break;
      }
      case 'servo': this.api.servoWrite(op.servo, op.idx, op.angulo); break;
      case 'atribuir': this.vars[op.nome] = this.valor(op.expr); break;
      case 'repetir': {
        if (op.vezes > 0) this.pilha.push({ ops: op.corpo, i: 0, repeticoes: 1, limite: op.vezes });
        break;
      }
      case 'se': {
        const escolha = this.condicao(op.cond) ? op.corpo : op.senao;
        if (escolha && escolha.length) this.pilha.push({ ops: escolha, i: 0 });
        break;
      }
    }
  }
}

// ---------- blocos ----------
export const BLOCOS_DISPONIVEIS = [
  { tipo: 'led', rotulo: 'Ligar/desligar pino' },
  { tipo: 'esperar', rotulo: 'Esperar' },
  { tipo: 'servo', rotulo: 'Mover servo' },
  { tipo: 'motor', rotulo: 'Motor' },
  { tipo: 'serial', rotulo: 'Escrever no monitor' },
  { tipo: 'ler', rotulo: 'Ler sensor de distância' },
  { tipo: 'repetir', rotulo: 'Repetir' }
];

export function blocosParaCpp(blocos) {
  const pinos = new Set();
  const anda = (lista) => {
    for (const b of lista) {
      if (b.tipo === 'led' || b.tipo === 'servo' || b.tipo === 'ler') pinos.add(+b.pino);
      if (b.tipo === 'motor') { pinos.add(2); pinos.add(3); pinos.add(4); pinos.add(5); }
      if (b.tipo === 'repetir') anda(b.corpo || []);
    }
  };
  anda(blocos);
  const gera = (lista, recuo) => {
    const pad = '  '.repeat(recuo);
    let out = '';
    for (const b of lista) {
      switch (b.tipo) {
        case 'led': out += `${pad}digitalWrite(${b.pino}, ${b.estado});\n${pad}delay(200);\n`; break;
        case 'esperar': out += `${pad}delay(${b.ms});\n`; break;
        case 'servo': out += `${pad}servo.write(${b.angulo});\n${pad}delay(300);\n`; break;
        case 'motor': out += `${pad}// motor ${b.dir} a ${b.vel}\n${pad}digitalWrite(2, ${b.dir === 'frente' ? 'HIGH' : 'LOW'});\n${pad}digitalWrite(3, ${b.dir === 'frente' ? 'LOW' : 'HIGH'});\n${pad}digitalWrite(4, ${b.dir === 'frente' ? 'HIGH' : 'LOW'});\n${pad}digitalWrite(5, ${b.dir === 'frente' ? 'LOW' : 'HIGH'});\n${pad}delay(600);\n`; break;
        case 'serial': out += `${pad}Serial.println("${(b.texto || '').replace(/"/g, "'")}");\n`; break;
        case 'ler': out += `${pad}long d = distanciaCm();\n${pad}Serial.print("Distancia: ");\n${pad}Serial.println(d);\n${pad}delay(300);\n`; break;
        case 'repetir': out += `${pad}for (int i = 0; i < ${b.vezes}; i++) {\n${gera(b.corpo || [], recuo + 1)}${pad}}\n`; break;
      }
    }
    return out;
  };
  const pinosSetup = [...pinos].map((p) => `  pinMode(${p}, OUTPUT);`).join('\n');
  return `// Gerado pelos blocos do Estúdio 3D — Academe
#include <Servo.h>
Servo servo;

void setup() {
  Serial.begin(9600);
  servo.attach(9);
${pinosSetup}
}

long distanciaCm() {
  digitalWrite(9, LOW);
  delayMicroseconds(2);
  digitalWrite(9, HIGH);
  delayMicroseconds(10);
  digitalWrite(9, LOW);
  return pulseIn(10, HIGH) / 58;
}

void loop() {
${gera(blocos, 1)}}`;
}
