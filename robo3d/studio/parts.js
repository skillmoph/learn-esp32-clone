// Catálogo de peças do Estúdio 3D — Academe
// 1 unidade = 5 cm. Y para cima. Cada peça é um THREE.Group com pinos nomeados.
import * as THREE from 'three';
import { texArduino, texEsp32, texBlindagem, texHC, texGrade, texL298, texServo,
  texMotorTT, texPneu, texOled } from './texturas.js';

const M = (cor, opts = {}) => new THREE.MeshStandardMaterial({
  color: cor, roughness: opts.rough ?? 0.55, metalness: opts.metal ?? 0.08,
  emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.ei ?? 1,
  transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1
});

export function caixa(w, h, d, cor, opts = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, M(cor, opts));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function cil(r, h, cor, seg = 24, opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), M(cor, opts));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function esfera(r, cor, opts = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), M(cor, opts));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------
// Texturas de serigrafia (criadas uma vez e reaproveitadas)
// ------------------------------------------------------------------
const _texCache = {};
const texturaUma = (k, fn) => (_texCache[k] || (_texCache[k] = fn()));

function matMapa(mapa, opts = {}) {
  return new THREE.MeshStandardMaterial({
    map: mapa, roughness: opts.rough ?? 0.62, metalness: opts.metal ?? 0.06
  });
}

// caixa com a serigrafia na face de cima (é assim que a placa é vista)
export function caixaTopo(w, h, d, mapa, corLateral, opts = {}) {
  const lat = M(corLateral, opts);
  const topo = matMapa(mapa, opts);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [lat, lat, topo, lat, lat, lat]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// caixa com a serigrafia na frente (+Z), para corpo de servo e motor
function caixaFrente(w, h, d, mapa, corLateral, opts = {}) {
  const lat = M(corLateral, opts);
  const frente = matMapa(mapa, opts);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [lat, lat, lat, lat, frente, lat]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// caixa com cantos arredondados: dá cara de acrílico/impressão 3D
export function caixaRedonda(w, h, d, r, cor, opts = {}) {
  // w = largura (x), h = altura (y), d = profundidade (z)
  const rr = Math.min(r, w / 2 - 0.001, d / 2 - 0.001);
  const forma = new THREE.Shape();
  const x0 = -w / 2, y0 = -d / 2;
  forma.moveTo(x0 + rr, y0);
  forma.lineTo(x0 + w - rr, y0);
  forma.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rr);
  forma.lineTo(x0 + w, y0 + d - rr);
  forma.quadraticCurveTo(x0 + w, y0 + d, x0 + w - rr, y0 + d);
  forma.lineTo(x0 + rr, y0 + d);
  forma.quadraticCurveTo(x0, y0 + d, x0, y0 + d - rr);
  forma.lineTo(x0, y0 + rr);
  forma.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: h, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 6
  });
  geo.translate(0, 0, -h / 2);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, M(cor, opts));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// disco com textura (grade do transdutor, mostrador etc.)
function disco(r, mapa, opts = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), matMapa(mapa, opts));
  return m;
}

// ------------------------------------------------------------------
// Catálogo
// ------------------------------------------------------------------
export const CATALOG = {
  arduino: {
    nome: 'Arduino Uno R3', grupo: 'Placas', emoji: '🔵', massa: 0.025,
    desc: 'A placa que roda o seu código',
    build() {
      const g = new THREE.Group();
      // PCB verde-azulada com a serigrafia da placa de verdade
      const placa = caixaTopo(1.5, 0.09, 1.1, texturaUma('uno', texArduino), 0x0a6d75, { rough: 0.72 });
      placa.position.y = 0.045; g.add(placa);

      // conector USB-B metálico, com a boca escura
      const usb = caixa(0.34, 0.2, 0.28, 0xb3b9c0, { metal: 0.95, rough: 0.18 });
      usb.position.set(-0.66, 0.19, -0.34); g.add(usb);
      const usbTopo = caixa(0.3, 0.02, 0.24, 0x9aa1a9, { metal: 0.95, rough: 0.22 });
      usbTopo.position.set(-0.66, 0.295, -0.34); g.add(usbTopo);
      const boca = caixa(0.02, 0.13, 0.19, 0x24242a); boca.position.set(-0.835, 0.19, -0.34); g.add(boca);
      // jack de alimentação
      const jack = caixa(0.28, 0.18, 0.22, 0x17171d, { rough: 0.7 });
      jack.position.set(-0.66, 0.18, 0.32); g.add(jack);
      const pinoJack = cil(0.03, 0.1, 0xbfc4ca, 12, { metal: 0.9, rough: 0.25 });
      pinoJack.rotation.z = Math.PI / 2; pinoJack.position.set(-0.8, 0.18, 0.32); g.add(pinoJack);

      // ATmega328P em DIP-28, com as pernas aparecendo
      const chip = caixa(0.62, 0.09, 0.22, 0x15151a, { rough: 0.6 });
      chip.position.set(0.02, 0.135, 0.03); g.add(chip);
      const marca = cil(0.028, 0.012, 0x6a6a72, 10); marca.position.set(-0.25, 0.185, 0.03); g.add(marca);
      for (let i = 0; i < 14; i++) {
        for (const lado of [-1, 1]) {
          const perna = caixa(0.024, 0.05, 0.028, 0xc9cdd3, { metal: 0.85, rough: 0.3 });
          perna.position.set(-0.26 + i * 0.042, 0.095, 0.03 + lado * 0.125); g.add(perna);
        }
      }
      // CH340 (conversor USB-serial)
      const ch340 = caixa(0.2, 0.05, 0.14, 0x1a1a20); ch340.position.set(0.5, 0.115, 0.28); g.add(ch340);
      // cristal e capacitores eletrolíticos
      const cristal = caixa(0.14, 0.06, 0.08, 0xc9ced4, { metal: 0.75, rough: 0.3 });
      cristal.position.set(0.24, 0.12, 0.3); g.add(cristal);
      for (const [x, z] of [[0.44, -0.02], [0.62, 0.12]]) {
        const cap = cil(0.07, 0.17, 0x1c1c22, 18); cap.position.set(x, 0.17, z); g.add(cap);
        const tampa = cil(0.062, 0.012, 0xb9bec5, 18, { metal: 0.9, rough: 0.25 });
        tampa.position.set(x, 0.257, z); g.add(tampa);
      }
      // botão reset e LEDs de bordo
      const botao = caixa(0.12, 0.05, 0.12, 0x2b2b33); botao.position.set(-0.5, 0.115, -0.05); g.add(botao);
      const botaoTopo = caixa(0.08, 0.03, 0.08, 0xd8443c); botaoTopo.position.set(-0.5, 0.152, -0.05); g.add(botaoTopo);
      const ledOn = caixa(0.05, 0.02, 0.05, 0x39d353, { emissive: 0x39d353, ei: 0.9 });
      ledOn.position.set(-0.36, 0.1, -0.05); g.add(ledOn);
      const ledL = caixa(0.05, 0.02, 0.05, 0xffd43b, { emissive: 0xffd43b, ei: 0.9 });
      ledL.position.set(-0.3, 0.1, -0.05); g.add(ledL);

      // headers: plástico preto com pinos dourados
      const hdr = (x, z, n, along) => {
        const h = caixa(along === 'x' ? n * 0.11 : 0.095, 0.075, along === 'z' ? n * 0.11 : 0.095, 0x0d0d12);
        h.position.set(x, 0.128, z); g.add(h);
        for (let i = 0; i < n; i++) {
          const p = caixa(0.026, 0.055, 0.026, 0xd9b04a, { metal: 0.9, rough: 0.24 });
          p.position.set(along === 'x' ? x - (n - 1) * 0.055 + i * 0.11 : x, 0.183,
            along === 'z' ? z - (n - 1) * 0.055 + i * 0.11 : z);
          g.add(p);
        }
      };
      hdr(-0.05, -0.44, 10, 'x');
      hdr(0.55, -0.44, 6, 'x');
      hdr(-0.45, 0.44, 8, 'x');
      hdr(0.42, 0.44, 6, 'x');
      g.userData.pinos = [
        { id: '5V', tipo: '5v', pos: [-0.6, 0.2, 0.44] },
        { id: '3V3', tipo: '3v3', pos: [-0.49, 0.2, 0.44] },
        { id: 'GND', tipo: 'gnd', pos: [-0.38, 0.2, 0.44] },
        { id: 'GND2', tipo: 'gnd', pos: [-0.27, 0.2, 0.44] },
        { id: 'VIN', tipo: 'vin', pos: [-0.16, 0.2, 0.44] },
        { id: 'A0', tipo: 'sig', pos: [-0.05, 0.2, 0.44] },
        { id: 'A1', tipo: 'sig', pos: [0.06, 0.2, 0.44] },
        { id: 'D2', tipo: 'sig', pos: [0.2, 0.2, -0.44] },
        { id: 'D3', tipo: 'sig', pos: [0.31, 0.2, -0.44] },
        { id: 'D4', tipo: 'sig', pos: [0.42, 0.2, -0.44] },
        { id: 'D5', tipo: 'sig', pos: [0.53, 0.2, -0.44] },
        { id: 'D6', tipo: 'sig', pos: [0.64, 0.2, -0.44] },
        { id: 'D9', tipo: 'sig', pos: [-0.38, 0.2, -0.44] },
        { id: 'D10', tipo: 'sig', pos: [-0.27, 0.2, -0.44] },
        { id: 'D11', tipo: 'sig', pos: [-0.16, 0.2, -0.44] },
        { id: 'D13', tipo: 'sig', pos: [-0.05, 0.2, -0.44] }
      ];
      return g;
    }
  },
  esp32: {
    nome: 'ESP32 DevKit', grupo: 'Placas', emoji: '⬛', massa: 0.012,
    desc: 'Placa com Wi-Fi e Bluetooth',
    build() {
      const g = new THREE.Group();
      const placa = caixaTopo(1.1, 0.08, 0.56, texturaUma('esp32', texEsp32), 0x101017, { rough: 0.75 });
      placa.position.y = 0.04; g.add(placa);
      // blindagem metálica com a gravação do módulo
      const blind = caixaTopo(0.5, 0.12, 0.36, texturaUma('blind', texBlindagem), 0xb9bec4, { metal: 0.85, rough: 0.34 });
      blind.position.set(0.08, 0.14, 0); g.add(blind);
      // USB micro
      const usb = caixa(0.2, 0.14, 0.24, 0xbfc4cb, { metal: 0.82, rough: 0.3 });
      usb.position.set(-0.55, 0.13, 0); g.add(usb);
      const boca = caixa(0.02, 0.08, 0.14, 0x1d1d23); boca.position.set(-0.66, 0.13, 0); g.add(boca);
      // botões EN e BOOT
      for (const z of [0.16, -0.16]) {
        const b = caixa(0.1, 0.05, 0.1, 0x2a2a34); b.position.set(-0.24, 0.095, z); g.add(b);
        const t = caixa(0.06, 0.02, 0.06, 0x3d3d49); t.position.set(-0.24, 0.13, z); g.add(t);
      }
      // fileiras de pinos
      for (const lado of [-1, 1]) {
        const h = caixa(0.94, 0.06, 0.085, 0x0b0b10);
        h.position.set(0, 0.09, lado * 0.22); g.add(h);
        for (let i = 0; i < 8; i++) {
          const p = caixa(0.024, 0.05, 0.024, 0xd9b04a, { metal: 0.9, rough: 0.24 });
          p.position.set(-0.42 + i * 0.12, 0.135, lado * 0.22); g.add(p);
        }
      }
      g.userData.pinos = [
        { id: '3V3', tipo: '3v3', pos: [-0.42, 0.16, 0.22] },
        { id: 'GND', tipo: 'gnd', pos: [-0.3, 0.16, 0.22] },
        { id: 'D13', tipo: 'sig', pos: [-0.18, 0.16, 0.22] },
        { id: 'D4', tipo: 'sig', pos: [-0.06, 0.16, 0.22] },
        { id: 'D5', tipo: 'sig', pos: [0.06, 0.16, 0.22] },
        { id: 'D18', tipo: 'sig', pos: [0.18, 0.16, 0.22] },
        { id: 'D19', tipo: 'sig', pos: [0.3, 0.16, 0.22] },
        { id: 'VIN', tipo: 'vin', pos: [-0.42, 0.16, -0.22] },
        { id: 'GND2', tipo: 'gnd', pos: [-0.3, 0.16, -0.22] },
        { id: 'D2', tipo: 'sig', pos: [-0.18, 0.16, -0.22] },
        { id: 'D15', tipo: 'sig', pos: [-0.06, 0.16, -0.22] },
        { id: 'D21', tipo: 'sig', pos: [0.06, 0.16, -0.22] },
        { id: 'D22', tipo: 'sig', pos: [0.18, 0.16, -0.22] },
        { id: 'D23', tipo: 'sig', pos: [0.3, 0.16, -0.22] }
      ];
      return g;
    }
  },
  servo: {
    nome: 'Servo SG90', grupo: 'Atuadores', emoji: '⚙️', massa: 0.009,
    desc: 'Gira até 180° com precisão',
    build() {
      const g = new THREE.Group();
      const corpo = caixaFrente(0.44, 0.42, 0.24, texturaUma('servo', texServo), 0x2f6fed, { rough: 0.42 });
      corpo.position.y = 0.21; g.add(corpo);
      // abas de fixação com furo
      const aba = caixa(0.62, 0.05, 0.18, 0x2f6fed); aba.position.y = 0.37; g.add(aba);
      for (const x of [-0.26, 0.26]) {
        const furo = cil(0.028, 0.06, 0x1a4bb0, 12); furo.position.set(x, 0.37, 0); g.add(furo);
      }
      // eixo, rolamento e horn branco
      const eixo = cil(0.05, 0.1, 0xe9e4f7, 16); eixo.position.y = 0.45; g.add(eixo);
      const horn = new THREE.Group(); horn.name = 'horn';
      const braco = caixa(0.3, 0.045, 0.08, 0xf3f0ff, { rough: 0.4 });
      braco.position.set(0.12, 0.02, 0); horn.add(braco);
      const cubo = cil(0.06, 0.06, 0xffffff, 16); cubo.position.y = 0.02; horn.add(cubo);
      for (const x of [0.06, 0.2]) {
        const f = cil(0.018, 0.05, 0xd7d2e6, 10); f.position.set(x, 0.02, 0); horn.add(f);
      }
      horn.position.y = 0.47; g.add(horn);
      // conector de 3 vias com o chicote de fios
      const con = caixa(0.1, 0.08, 0.1, 0x1b1b22); con.position.set(-0.21, 0.28, 0.17); g.add(con);
      const cores = [0x6b4a2f, 0xd8342b, 0xe08a1e];
      cores.forEach((cor, i) => {
        const fio = cil(0.012, 0.26, cor, 8, { rough: 0.75 });
        fio.rotation.z = Math.PI / 2; fio.position.set(-0.34, 0.3, 0.15 + i * 0.035); g.add(fio);
      });
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [-0.22, 0.32, 0.17] },
        { id: 'GND', tipo: 'gnd', pos: [-0.11, 0.32, 0.17] },
        { id: 'SIG', tipo: 'sig', pos: [0, 0.32, 0.17] }
      ];
      return g;
    }
  },
  ultrasonic: {
    nome: 'Sensor ultrassônico', grupo: 'Sensores', emoji: '📡', massa: 0.008,
    desc: 'Mede distância por som',
    build() {
      const g = new THREE.Group();
      const placa = caixaTopo(0.9, 0.04, 0.42, texturaUma('hc', texHC), 0x1c4f9c, { rough: 0.7 });
      placa.position.y = 0.02; g.add(placa);
      // os dois transdutores: corpo metálico e grade na frente
      for (const x of [-0.24, 0.24]) {
        const can = cil(0.16, 0.21, 0xb9bec6, 28, { metal: 0.62, rough: 0.32 });
        can.rotation.x = Math.PI / 2; can.position.set(x, 0.17, 0.02); g.add(can);
        const grade = disco(0.138, texturaUma('grade', texGrade), { metal: 0.45, rough: 0.5 });
        grade.position.set(x, 0.17, 0.135); g.add(grade);
        const aro = cil(0.161, 0.018, 0x9aa0a8, 28, { metal: 0.6, rough: 0.4 });
        aro.rotation.x = Math.PI / 2; aro.position.set(x, 0.17, 0.128); g.add(aro);
      }
      // cristal oscilador e header
      const cristal = caixa(0.14, 0.09, 0.06, 0xc8ccd2, { metal: 0.7, rough: 0.35 });
      cristal.position.set(0, 0.08, 0.02); g.add(cristal);
      const con = caixa(0.3, 0.08, 0.09, 0x101018); con.position.set(0, 0.06, -0.2); g.add(con);
      for (let i = 0; i < 4; i++) {
        const p = caixa(0.03, 0.03, 0.03, 0xe4bf5f, { metal: 0.85 });
        p.position.set(-0.12 + i * 0.08, 0.1, -0.2); g.add(p);
      }
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [-0.12, 0.09, -0.24] },
        { id: 'TRIG', tipo: 'sig', pos: [-0.04, 0.09, -0.24] },
        { id: 'ECHO', tipo: 'sig', pos: [0.04, 0.09, -0.24] },
        { id: 'GND', tipo: 'gnd', pos: [0.12, 0.09, -0.24] }
      ];
      return g;
    }
  },
  ir: {
    nome: 'Sensor IR', grupo: 'Sensores', emoji: '🔻', massa: 0.003,
    desc: 'Enxerga linha e obstáculo',
    build() {
      const g = new THREE.Group();
      const pcb = caixa(0.34, 0.03, 0.16, 0x1a4f9c); pcb.position.y = 0.015; g.add(pcb);
      const em = caixa(0.08, 0.09, 0.08, 0x15151c); em.position.set(-0.1, 0.07, 0); g.add(em);
      const rec = caixa(0.08, 0.09, 0.08, 0x2b0d0d); rec.position.set(0.1, 0.07, 0); g.add(rec);
      const con = caixa(0.2, 0.06, 0.06, 0x101018); con.position.set(0, 0.05, -0.1); g.add(con);
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [-0.07, 0.07, -0.11] },
        { id: 'GND', tipo: 'gnd', pos: [0, 0.07, -0.11] },
        { id: 'OUT', tipo: 'sig', pos: [0.07, 0.07, -0.11] }
      ];
      return g;
    }
  },

  dht11: {
    nome: 'DHT11', grupo: 'Sensores', emoji: '🌡️', massa: 0.004,
    desc: 'Temperatura e umidade',
    build() {
      const g = new THREE.Group();
      const pcb = caixa(0.3, 0.03, 0.42, 0x1f6b3a); pcb.position.y = 0.015; g.add(pcb);
      const domo = esfera(0.15, 0xf2f4f7, { rough: 0.65 });
      domo.scale.set(1, 0.85, 1); domo.position.y = 0.16; g.add(domo);
      for (let i = 0; i < 3; i++) {
        const f = caixa(0.26, 0.012, 0.02, 0xdfe3e8); f.position.set(0, 0.09 + i * 0.045, 0.13); g.add(f);
      }
      const con = caixa(0.2, 0.06, 0.06, 0x101018); con.position.set(0, 0.05, -0.2); g.add(con);
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [-0.06, 0.07, -0.21] },
        { id: 'DATA', tipo: 'sig', pos: [0, 0.07, -0.21] },
        { id: 'GND', tipo: 'gnd', pos: [0.06, 0.07, -0.21] }
      ];
      return g;
    }
  },

  l298n: {
    nome: 'Driver L298N', grupo: 'Atuadores', emoji: '🟥', massa: 0.03,
    desc: 'Dá força para dois motores',
    build() {
      const g = new THREE.Group();
      const placa = caixaTopo(0.9, 0.04, 0.68, texturaUma('l298', texL298), 0xa81d21, { rough: 0.72 });
      placa.position.y = 0.02; g.add(placa);
      // dissipador com aletas
      const base = caixa(0.34, 0.06, 0.3, 0x1d1d24, { metal: 0.55, rough: 0.45 });
      base.position.set(-0.12, 0.07, 0); g.add(base);
      for (let i = 0; i < 5; i++) {
        const a = caixa(0.028, 0.18, 0.3, 0x2b2b34, { metal: 0.55, rough: 0.45 });
        a.position.set(-0.26 + i * 0.06, 0.19, 0); g.add(a);
      }
      // bornes parafuso azuis
      const borne = (x, z, w, d) => {
        const b = caixa(w, 0.11, d, 0x1e5fbf); b.position.set(x, 0.095, z); g.add(b);
        const topo = caixa(w * 0.9, 0.015, d * 0.85, 0x14478f); topo.position.set(x, 0.157, z); g.add(topo);
        const parafuso = cil(Math.min(w, d) * 0.22, 0.02, 0xb9bec5, 12, { metal: 0.85, rough: 0.3 });
        parafuso.position.set(x, 0.168, z); g.add(parafuso);
      };
      borne(-0.34, -0.26, 0.18, 0.14); borne(-0.12, -0.26, 0.18, 0.14);
      borne(0.16, -0.26, 0.2, 0.14); borne(0.36, 0.2, 0.14, 0.2);
      // CI L298N e regulador
      const ci = caixa(0.26, 0.04, 0.2, 0x15151a); ci.position.set(0.16, 0.06, 0.1); g.add(ci);
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [0.3, 0.13, -0.26] },
        { id: 'GND', tipo: 'gnd', pos: [0.4, 0.13, -0.26] },
        { id: 'IN1', tipo: 'sig', pos: [-0.4, 0.13, 0.28] },
        { id: 'IN2', tipo: 'sig', pos: [-0.3, 0.13, 0.28] },
        { id: 'IN3', tipo: 'sig', pos: [-0.2, 0.13, 0.28] },
        { id: 'IN4', tipo: 'sig', pos: [-0.1, 0.13, 0.28] },
        { id: 'OUT1', tipo: 'out', pos: [-0.34, 0.2, -0.26] },
        { id: 'OUT2', tipo: 'out', pos: [-0.12, 0.2, -0.26] },
        { id: 'OUT3', tipo: 'out', pos: [0.16, 0.2, -0.26] },
        { id: 'OUT4', tipo: 'out', pos: [0.36, 0.2, -0.26] }
      ];
      return g;
    }
  },
  motor: {
    nome: 'Motor BO + roda', grupo: 'Atuadores', emoji: '🟡', massa: 0.02,
    desc: 'Gira a roda do robô',
    build() {
      const g = new THREE.Group();
      // caixa amarela da caixa de redução TT
      const caixaMot = caixaTopo(0.3, 0.26, 0.22, texturaUma('tt', texMotorTT), 0xf0b429, { rough: 0.45 });
      caixaMot.position.set(0, 0.13, 0); g.add(caixaMot);
      // parafusos e eixo
      const eixo = cil(0.035, 0.14, 0xcfd4da, 12, { metal: 0.8, rough: 0.3 });
      eixo.rotation.z = Math.PI / 2; eixo.position.set(-0.2, 0.13, 0); g.add(eixo);
      for (const [x, z] of [[0.12, 0.09], [0.12, -0.09]]) {
        const par = cil(0.018, 0.03, 0xb8bec4, 10, { metal: 0.85 });
        par.position.set(x, 0.26, z); g.add(par);
      }
      // roda: pneu com banda de rodagem + aro claro
      const roda = new THREE.Group(); roda.name = 'roda';
      const pneu = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.16, 32),
        [matMapa(texturaUma('pneu', texPneu), { rough: 0.92, metal: 0.02 }), M(0x22222a, { rough: 0.9 }), M(0x22222a, { rough: 0.9 })]
      );
      pneu.rotation.z = Math.PI / 2; pneu.castShadow = true; pneu.receiveShadow = true; roda.add(pneu);
      const aro = cil(0.125, 0.172, 0xf0f1f4, 26, { metal: 0.25, rough: 0.45 });
      aro.rotation.z = Math.PI / 2; roda.add(aro);
      for (let i = 0; i < 4; i++) {
        const raio = caixa(0.02, 0.13, 0.028, 0xd7dae0, { metal: 0.2, rough: 0.5 });
        const a = (i / 4) * Math.PI * 2;
        raio.position.set(0.001, Math.sin(a) * 0.07, Math.cos(a) * 0.07);
        raio.rotation.x = -a; roda.add(raio);
      }
      const cubo = cil(0.045, 0.18, 0x9aa1a9, 18, { metal: 0.7 }); cubo.rotation.z = Math.PI / 2; roda.add(cubo);
      roda.position.set(-0.29, 0.13, 0); g.add(roda);
      const con = caixa(0.09, 0.045, 0.05, 0x101018); con.position.set(0.1, 0.205, 0.12); g.add(con);
      g.userData.pinos = [
        { id: 'M+', tipo: 'out', pos: [0.06, 0.22, 0.13] },
        { id: 'M-', tipo: 'out', pos: [0.14, 0.22, 0.13] }
      ];
      return g;
    }
  },
  led: {
    nome: 'LED', grupo: 'Atuadores', emoji: '💡', massa: 0.001,
    desc: 'Acende com o código',
    build() {
      const g = new THREE.Group();
      const base = cil(0.09, 0.05, 0xd9dde3, 18); base.position.y = 0.025; g.add(base);
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14),
        M(0xff3b30, { emissive: 0x330000, ei: 1, rough: 0.25, transparent: true, opacity: 0.95 }));
      c.scale.set(1, 1.25, 1); c.position.y = 0.15; c.name = 'bulbo'; g.add(c);
      g.userData.pinos = [
        { id: 'A', tipo: 'sig', pos: [0.05, 0.03, 0] },
        { id: 'C', tipo: 'gnd', pos: [-0.05, 0.03, 0] }
      ];
      return g;
    }
  },

  buzzer: {
    nome: 'Buzzer', grupo: 'Atuadores', emoji: '🔔', massa: 0.002,
    desc: 'Faz som',
    build() {
      const g = new THREE.Group();
      const c = cil(0.14, 0.11, 0x1b1b22, 24); c.position.y = 0.055; g.add(c);
      const f = cil(0.03, 0.02, 0x000000, 12); f.position.y = 0.11; g.add(f);
      g.userData.pinos = [
        { id: '+', tipo: 'sig', pos: [0.07, 0.02, 0] },
        { id: '-', tipo: 'gnd', pos: [-0.07, 0.02, 0] }
      ];
      return g;
    }
  },

  oled: {
    nome: 'Tela OLED', grupo: 'Atuadores', emoji: '🖥️', massa: 0.006,
    desc: 'Mostra olhos e dados',
    build() {
      const g = new THREE.Group();
      const placa = caixa(0.56, 0.03, 0.4, 0x1c4f9c, { rough: 0.7 }); placa.position.y = 0.015; g.add(placa);
      const vidro = caixa(0.46, 0.025, 0.3, 0x05060a, { rough: 0.18, metal: 0.1 }); vidro.position.set(0, 0.04, 0.02); g.add(vidro);
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24), matMapa(texturaUma('oled', texOled), { rough: 0.3 }));
      tela.rotation.x = -Math.PI / 2; tela.position.set(0, 0.053, 0.02);
      tela.name = 'tela'; g.add(tela);
      const con = caixa(0.24, 0.05, 0.05, 0x101018); con.position.set(0, 0.045, -0.2); g.add(con);
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [-0.15, 0.05, -0.2] },
        { id: 'GND', tipo: 'gnd', pos: [-0.05, 0.05, -0.2] },
        { id: 'SDA', tipo: 'sig', pos: [0.05, 0.05, -0.2] },
        { id: 'SCL', tipo: 'sig', pos: [0.15, 0.05, -0.2] }
      ];
      return g;
    }
  },
  imu: {
    nome: 'Giroscópio MPU6050', grupo: 'Sensores', emoji: '🧭', massa: 0.003,
    desc: 'Sente o equilíbrio do robô',
    build() {
      const g = new THREE.Group();
      const pcb = caixa(0.34, 0.03, 0.24, 0x1a4f9c); pcb.position.y = 0.015; g.add(pcb);
      const chip = caixa(0.12, 0.05, 0.12, 0x15151c); chip.position.y = 0.05; g.add(chip);
      g.userData.pinos = [
        { id: 'VCC', tipo: 'pwr', pos: [-0.1, 0.05, -0.13] },
        { id: 'GND', tipo: 'gnd', pos: [0, 0.05, -0.13] },
        { id: 'SDA', tipo: 'sig', pos: [0.1, 0.05, -0.13] }
      ];
      return g;
    }
  },

  bateria: {
    nome: 'Bateria 9 V', grupo: 'Energia', emoji: '🔋', massa: 0.045,
    desc: 'Liga tudo sem USB',
    build() {
      const g = new THREE.Group();
      const c = caixa(0.36, 0.6, 0.22, 0x1b1b22); c.position.y = 0.3; g.add(c);
      const t = caixa(0.3, 0.06, 0.18, 0xc8ccd2, { metal: 0.7 }); t.position.y = 0.62; g.add(t);
      const mais = cil(0.05, 0.04, 0xd4a017, 14); mais.position.set(-0.07, 0.66, 0); g.add(mais);
      const menos = cil(0.05, 0.04, 0xb0b6bd, 14); menos.position.set(0.07, 0.66, 0); g.add(menos);
      g.userData.pinos = [
        { id: '+', tipo: 'vin', pos: [-0.07, 0.68, 0] },
        { id: '-', tipo: 'gnd', pos: [0.07, 0.68, 0] }
      ];
      return g;
    }
  },

  chassi: {
    nome: 'Chassi', grupo: 'Estrutura', emoji: '🟪', massa: 0.06,
    desc: 'A base onde tudo encaixa',
    build() {
      const g = new THREE.Group();
      const base = caixaRedonda(2.4, 0.09, 1.7, 0.12, 0x7a3fc0, { rough: 0.38, transparent: true, opacity: 0.92 });
      base.position.y = 0.045; g.add(base);
      // furos de parafuso (os mesmos do chassi de acrílico)
      for (const [x, z] of [[-1, -0.65], [1, -0.65], [-1, 0.65], [1, 0.65]]) {
        const furo = cil(0.055, 0.098, 0x3c1866, 16); furo.position.set(x, 0.048, z); g.add(furo);
        const parafuso = cil(0.032, 0.02, 0xb9bec5, 12, { metal: 0.85, rough: 0.3 });
        parafuso.position.set(x, 0.1, z); g.add(parafuso);
      }
      // rasgos de montagem (como o chassi real)
      for (const x of [-0.45, 0, 0.45]) {
        const rasgo = caixa(0.18, 0.012, 0.06, 0x4a1f7a); rasgo.position.set(x, 0.092, -0.35); g.add(rasgo);
      }
      g.userData.pinos = [];
      return g;
    }
  },

  placa: {
    nome: 'Placa de ligação', grupo: 'Estrutura', emoji: '🧱', massa: 0.02,
    desc: 'Peça reta para montar',
    build() {
      const g = new THREE.Group();
      const b = caixaRedonda(0.9, 0.07, 0.5, 0.06, 0x8b5cf6, { rough: 0.35, transparent: true, opacity: 0.93 });
      b.position.y = 0.035; g.add(b);
      for (const [x, z] of [[-0.38, -0.19], [0.38, -0.19], [-0.38, 0.19], [0.38, 0.19]]) {
        const furo = cil(0.03, 0.075, 0x5b2fa8, 12); furo.position.set(x, 0.036, z); g.add(furo);
      }
      g.userData.pinos = [];
      return g;
    }
  },

  tronco: {
    nome: 'Tronco', grupo: 'Estrutura', emoji: '🟪', massa: 0.05,
    desc: 'Corpo alongado do robô',
    build() {
      const g = new THREE.Group();
      const b = caixaRedonda(0.9, 0.5, 1.4, 0.1, 0x7a3fc0, { rough: 0.42 });
      b.position.y = 0.25; g.add(b);
      const faixa = caixaRedonda(0.94, 0.08, 0.3, 0.04, 0x9a5ce0, { rough: 0.4 });
      faixa.position.set(0, 0.36, 0); g.add(faixa);
      for (const x of [-0.3, 0.3]) {
        const parafuso = cil(0.03, 0.02, 0xb9bec5, 12, { metal: 0.85, rough: 0.3 });
        parafuso.position.set(x, 0.505, 0.45); g.add(parafuso);
      }
      g.userData.pinos = [];
      return g;
    }
  },

  haste: {
    nome: 'Haste', grupo: 'Estrutura', emoji: '▮', massa: 0.01,
    desc: 'Barra para pernas e braços',
    build() {
      const g = new THREE.Group();
      const b = caixaRedonda(0.16, 1.0, 0.16, 0.04, 0x8b5cf6, { rough: 0.42 });
      b.position.y = 0.5; g.add(b);
      const ponta = caixaRedonda(0.2, 0.08, 0.2, 0.03, 0x6d3bc0, { rough: 0.4 });
      ponta.position.y = 0.98; g.add(ponta);
      const eixo = cil(0.045, 0.22, 0xb9bec5, 12, { metal: 0.85, rough: 0.3 });
      eixo.position.y = 0.5; g.add(eixo);
      g.userData.pinos = [];
      return g;
    }
  },

  bloco: {
    nome: 'Bloco', grupo: 'Estrutura', emoji: '⬛', massa: 0.015,
    desc: 'Cubo para montar o corpo',
    build() {
      const g = new THREE.Group();
      const b = caixaRedonda(0.6, 0.6, 0.6, 0.07, 0x7a3fc0, { rough: 0.42 });
      b.position.y = 0.3; g.add(b);
      for (const x of [-0.2, 0.2]) {
        const parafuso = cil(0.028, 0.02, 0xb9bec5, 12, { metal: 0.85, rough: 0.3 });
        parafuso.position.set(x, 0.605, 0); g.add(parafuso);
      }
      g.userData.pinos = [];
      return g;
    }
  },

  roldana: {
    nome: 'Roda boba', grupo: 'Estrutura', emoji: '⚪', massa: 0.005,
    desc: 'Apoio que gira livre',
    build() {
      const g = new THREE.Group();
      const esf = esfera(0.1, 0xcfd4da, { metal: 0.5, rough: 0.4 }); esf.position.y = 0.1; g.add(esf);
      const sup = caixa(0.16, 0.05, 0.16, 0x4a4a55); sup.position.y = 0.2; g.add(sup);
      g.userData.pinos = [];
      return g;
    }
  }
};

export const GRUPOS = ['Placas', 'Sensores', 'Atuadores', 'Estrutura', 'Energia'];

// ------------------------------------------------------------------
// Modelos prontos (réplica dos 4 robôs que aparecem no reel)
// ------------------------------------------------------------------
// cada peça: {id, tipo, pos:[x,y,z], rot:[x,y,z], escala}
const P = (id, tipo, pos, rot = [0, 0, 0], escala = 1) => ({ id, tipo, pos, rot, escala });

export const MODELOS = {
  cao: {
    nome: 'Cão robô', emoji: '🐕', resumo: '12 servos, anda e abana o rabo',
    partes: [
      P('corpo', 'tronco', [0, 0.52, 0]),
      P('placa', 'placa', [0, 1.02, 0.1], [0, 0, 0], 0.62),
      P('cerebro', 'esp32', [0.16, 1.08, 0.18], [0, 0.15, 0], 0.5),
      P('bateria', 'bateria', [-0.2, 1.08, 0.2], [0, 0, 0], 0.45),
      P('cabeca', 'bloco', [0, 0.62, -0.92], [0, 0, 0], 0.72),
      P('olhos', 'ultrasonic', [0, 0.76, -1.14], [0, Math.PI, 0], 0.5),
      P('servoFL', 'servo', [-0.56, 0.48, -0.42], [0, 0, 0], 0.8),
      P('servoFR', 'servo', [0.56, 0.48, -0.42], [0, 0, 0], 0.8),
      P('servoBL', 'servo', [-0.56, 0.48, 0.45], [0, 0, 0], 0.8),
      P('servoBR', 'servo', [0.56, 0.48, 0.45], [0, 0, 0], 0.8),
      P('pernaFL', 'haste', [-0.56, 0.46, -0.42], [Math.PI, 0, 0], 0.5),
      P('pernaFR', 'haste', [0.56, 0.46, -0.42], [Math.PI, 0, 0], 0.5),
      P('pernaBL', 'haste', [-0.56, 0.46, 0.45], [Math.PI, 0, 0], 0.5),
      P('pernaBR', 'haste', [0.56, 0.46, 0.45], [Math.PI, 0, 0], 0.5),
      P('rabo', 'servo', [0, 1.0, 0.66], [0, 0, 0], 0.6)
    ],
    fios: [
      ['cerebro:3V3', 'olhos:VCC'], ['cerebro:GND', 'olhos:GND'],
      ['cerebro:D13', 'olhos:TRIG'], ['cerebro:D4', 'olhos:ECHO'],
      ['cerebro:D5', 'servoFL:SIG'], ['cerebro:D18', 'servoFR:SIG'],
      ['cerebro:D19', 'servoBL:SIG'], ['cerebro:D2', 'servoBR:SIG'],
      ['cerebro:VIN', 'bateria:+'], ['cerebro:GND2', 'bateria:-']
    ],
    codigo: `// Cão robô — anda e abana o rabo
#include <Servo.h>
Servo pernas[4];
Servo rabo;
const int TRIG = 13, ECHO = 4;

void setup() {
  Serial.begin(9600);
  pernas[0].attach(5);
  pernas[1].attach(18);
  pernas[2].attach(19);
  pernas[3].attach(2);
  rabo.attach(12);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.println("Cao pronto");
}

long distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
}

void loop() {
  long d = distanciaCm();
  Serial.print("Distancia: ");
  Serial.print(d);
  Serial.println(" cm");
  if (d > 20) {
    for (int p = 0; p < 4; p++) {
      pernas[p].write(35);
      delay(120);
      pernas[p].write(90);
      delay(120);
    }
    rabo.write(70);
    delay(200);
    rabo.write(110);
    delay(200);
  } else {
    Serial.println("Obstaculo: parar");
    delay(600);
  }
}`,
    demo: 'cao'
  },

  rover: {
    nome: 'Rover marciano', emoji: '🛞', resumo: 'Rodas mecanum, braço e sensor de distância',
    partes: [
      P('chassi', 'chassi', [0, 0.3, 0]),
      P('cerebro', 'arduino', [0, 0.42, 0.1], [0, 0, 0], 0.85),
      P('driver', 'l298n', [0, 0.42, 0.68], [0, 0, 0], 0.85),
      P('bateria', 'bateria', [0.85, 0.42, 0.1], [0, 0, 0], 0.8),
      P('mFL', 'motor', [-1.2, 0.16, -0.55], [0, 0, 0]),
      P('mFR', 'motor', [1.2, 0.16, -0.55], [0, Math.PI, 0]),
      P('mBL', 'motor', [-1.2, 0.16, 0.55], [0, 0, 0]),
      P('mBR', 'motor', [1.2, 0.16, 0.55], [0, Math.PI, 0]),
      P('roldana', 'roldana', [0, 0.06, -0.8]),
      P('braco', 'servo', [0.55, 0.46, -0.6], [0, 0, 0]),
      P('garra', 'servo', [0.55, 0.7, -0.75], [Math.PI / 2, 0, 0]),
      P('sonar', 'ultrasonic', [0, 0.5, -0.85], [0, Math.PI, 0], 0.9),
      P('linha', 'ir', [0, 0.1, -0.92], [0, 0, 0])
    ],
    fios: [
      ['cerebro:5V', 'sonar:VCC'], ['cerebro:GND', 'sonar:GND'],
      ['cerebro:D9', 'sonar:TRIG'], ['cerebro:D10', 'sonar:ECHO'],
      ['cerebro:5V', 'driver:VCC'], ['cerebro:GND', 'driver:GND'],
      ['cerebro:D2', 'driver:IN1'], ['cerebro:D3', 'driver:IN2'],
      ['cerebro:D4', 'driver:IN3'], ['cerebro:D5', 'driver:IN4'],
      ['driver:OUT1', 'mFL:M+'], ['driver:OUT2', 'mBL:M+'],
      ['driver:OUT3', 'mFR:M+'], ['driver:OUT4', 'mBR:M+'],
      ['cerebro:D11', 'braco:SIG'], ['cerebro:D6', 'garra:SIG'],
      ['cerebro:VIN', 'bateria:+'], ['cerebro:GND2', 'bateria:-']
    ],
    codigo: `// Rover marciano — anda, desvia e pega a amostra
const int TRIG = 9, ECHO = 10;
const int IN1 = 2, IN2 = 3, IN3 = 4, IN4 = 5;
const int BRACO = 11, GARRA = 6;

void setup() {
  Serial.begin(9600);
  for (int p = 2; p <= 6; p++) pinMode(p, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.println("Rover em solo");
}

long distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
}

void loop() {
  long d = distanciaCm();
  Serial.print("Distancia: ");
  Serial.println(d);
  if (d > 15) {
    digitalWrite(IN1, HIGH);
    digitalWrite(IN2, LOW);
    digitalWrite(IN3, HIGH);
    digitalWrite(IN4, LOW);
    delay(900);
  } else {
    digitalWrite(IN1, LOW);
    digitalWrite(IN2, HIGH);
    digitalWrite(IN3, LOW);
    digitalWrite(IN4, HIGH);
    delay(500);
    digitalWrite(IN1, LOW);
    digitalWrite(IN3, HIGH);
    delay(600);
  }
}`,
    demo: 'rover'
  },

  solarvision: {
    nome: 'Rover Solarvision', emoji: '☀️', resumo: 'Cara na tela e dois braços que carregam a bola',
    partes: [
      P('chassi', 'chassi', [0, 0.34, 0]),
      P('cerebro', 'esp32', [0, 0.46, 0.34], [0, 0, 0], 0.85),
      P('bateria', 'bateria', [0.82, 0.44, 0.36], [0, 0, 0], 0.65),
      P('painel', 'placa', [0, 0.52, -0.55], [0, 0, 0], 0.85),
      P('tela', 'oled', [0, 0.98, -0.42], [Math.PI / 2, 0, 0], 1.5),
      P('mE', 'motor', [-1.15, 0.16, 0.3], [0, 0, 0]),
      P('mD', 'motor', [1.15, 0.16, 0.3], [0, Math.PI, 0]),
      P('roldana', 'roldana', [0, 0.06, -0.72]),
      P('ombroE', 'servo', [-0.72, 0.56, -0.12], [0, 0, 0], 0.85),
      P('ombroD', 'servo', [0.72, 0.56, -0.12], [0, 0, 0], 0.85),
      P('bracoE', 'haste', [-0.72, 0.54, -0.12], [Math.PI, 0, 0], 0.6),
      P('bracoD', 'haste', [0.72, 0.54, -0.12], [Math.PI, 0, 0], 0.6),
      P('bola', 'roldana', [0, 0.52, -0.62], [0, 0, 0], 1.3),
      P('sonar', 'ultrasonic', [0, 0.44, -0.92], [0, Math.PI, 0], 0.7)
    ],
    fios: [
      ['cerebro:3V3', 'tela:VCC'], ['cerebro:GND', 'tela:GND'],
      ['cerebro:D21', 'tela:SDA'], ['cerebro:D22', 'tela:SCL'],
      ['cerebro:D13', 'ombroE:SIG'], ['cerebro:D4', 'ombroD:SIG'],
      ['cerebro:3V3', 'sonar:VCC'], ['cerebro:GND2', 'sonar:GND'],
      ['cerebro:D5', 'sonar:TRIG'], ['cerebro:D18', 'sonar:ECHO'],
      ['cerebro:VIN', 'bateria:+'], ['cerebro:GND', 'bateria:-']
    ],
    codigo: `// Solarvision — olha, sorri e levanta a bola
const int TRIG = 5, ECHO = 18;
const int BRACO_E = 13, BRACO_D = 4;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.println("Solarvision acordou");
}

long distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
}

void loop() {
  long d = distanciaCm();
  Serial.print("Vejo algo a ");
  Serial.print(d);
  Serial.println(" cm");
  if (d < 30) {
    Serial.println("Ola! Pegando a bola");
    digitalWrite(BRACO_E, HIGH);
    delay(600);
    digitalWrite(BRACO_D, HIGH);
    delay(600);
  } else {
    digitalWrite(BRACO_E, LOW);
    digitalWrite(BRACO_D, LOW);
    delay(800);
  }
}`,
    demo: 'solar'
  },

  humanoide: {
    nome: 'Humanoide', emoji: '🤖', resumo: '18 servos e IMU: anda e acena',
    partes: [
      P('quadril', 'placa', [0, 0.88, 0], [0, 0, 0], 0.9),
      P('torso', 'bloco', [0, 1.2, 0], [0, 0, 0], 1.05),
      P('cerebro', 'arduino', [0, 1.5, 0.12], [0, 0, 0], 0.5),
      P('imu', 'imu', [0, 1.56, -0.12], [0, 0, 0], 0.9),
      P('cabeca', 'bloco', [0, 1.72, 0], [0, 0, 0], 0.7),
      P('olhos', 'ultrasonic', [0, 1.78, -0.3], [0, Math.PI, 0], 0.45),
      P('bateria', 'bateria', [0, 1.25, 0.42], [0, 0, 0], 0.5),
      P('ombroE', 'servo', [-0.5, 1.42, 0], [0, 0, 0], 0.9),
      P('ombroD', 'servo', [0.5, 1.42, 0], [0, 0, 0], 0.9),
      P('bracoE', 'haste', [-0.5, 1.4, 0], [Math.PI, 0, 0], 0.8),
      P('bracoD', 'haste', [0.5, 1.4, 0], [Math.PI, 0, 0], 0.8),
      P('quadrilE', 'servo', [-0.24, 0.86, 0], [0, 0, 0], 0.9),
      P('quadrilD', 'servo', [0.24, 0.86, 0], [0, 0, 0], 0.9),
      P('pernaE', 'haste', [-0.24, 0.86, 0], [Math.PI, 0, 0], 0.84),
      P('pernaD', 'haste', [0.24, 0.86, 0], [Math.PI, 0, 0], 0.84),
      P('peE', 'bloco', [-0.24, 0.0, -0.06], [0, 0, 0], 0.32),
      P('peD', 'bloco', [0.24, 0.0, -0.06], [0, 0, 0], 0.32)
    ],
    fios: [
      ['cerebro:5V', 'olhos:VCC'], ['cerebro:GND', 'olhos:GND'],
      ['cerebro:D9', 'olhos:TRIG'], ['cerebro:D10', 'olhos:ECHO'],
      ['cerebro:D5', 'ombroE:SIG'], ['cerebro:D6', 'ombroD:SIG'],
      ['cerebro:D3', 'quadrilE:SIG'], ['cerebro:D11', 'quadrilD:SIG'],
      ['cerebro:VIN', 'bateria:+'], ['cerebro:GND2', 'bateria:-']
    ],
    codigo: `// Humanoide — anda no lugar e acena
const int TRIG = 9, ECHO = 10;
const int OMBRO_E = 5, OMBRO_D = 6;
const int QUADRIL_E = 3, QUADRIL_D = 11;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.println("Humanoide de pe");
}

long distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
}

void loop() {
  long d = distanciaCm();
  Serial.print("Distancia: ");
  Serial.println(d);
  if (d < 40) {
    Serial.println("Ola! Acenando");
    digitalWrite(OMBRO_D, HIGH);
    delay(400);
    digitalWrite(OMBRO_D, LOW);
    delay(400);
  } else {
    digitalWrite(QUADRIL_E, HIGH);
    digitalWrite(QUADRIL_D, LOW);
    delay(500);
    digitalWrite(QUADRIL_E, LOW);
    digitalWrite(QUADRIL_D, HIGH);
    delay(500);
  }
}`,
    demo: 'humanoide'
  }
};
