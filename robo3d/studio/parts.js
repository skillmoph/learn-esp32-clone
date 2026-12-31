// Catálogo de peças do Estúdio 3D — Academe
// 1 unidade = 5 cm. Y para cima. Cada peça é um THREE.Group com pinos nomeados.
import * as THREE from 'three';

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
// Catálogo
// ------------------------------------------------------------------
export const CATALOG = {
  arduino: {
    nome: 'Arduino Uno R3', grupo: 'Placas', emoji: '🔵', massa: 0.025,
    desc: 'A placa que roda o seu código',
    build() {
      const g = new THREE.Group();
      const pcb = caixa(1.5, 0.09, 1.1, 0x0a5fa8, { rough: 0.7 });
      pcb.position.y = 0.045; g.add(pcb);
      // furo de fixação
      const usb = caixa(0.34, 0.2, 0.28, 0xc8ccd2, { metal: 0.6, rough: 0.35 });
      usb.position.set(-0.66, 0.19, -0.34); g.add(usb);
      const jack = caixa(0.28, 0.18, 0.22, 0x1b1b22); jack.position.set(-0.66, 0.18, 0.32); g.add(jack);
      // chip DIP
      const chip = caixa(0.62, 0.09, 0.22, 0x1a1a20); chip.position.set(0.02, 0.13, 0.03); g.add(chip);
      const chip2 = caixa(0.34, 0.07, 0.2, 0x24242c); chip2.position.set(0.46, 0.12, 0.28); g.add(chip2);
      // headers
      const hdr = (x, z, n, along) => {
        const h = caixa(along === 'x' ? n * 0.11 : 0.11, 0.1, along === 'z' ? n * 0.11 : 0.11, 0x101018);
        h.position.set(x, 0.14, z); g.add(h);
        for (let i = 0; i < n; i++) {
          const p = caixa(0.045, 0.03, 0.045, 0xe4bf5f, { metal: 0.8, rough: 0.3 });
          p.position.set(along === 'x' ? x - (n - 1) * 0.055 + i * 0.11 : x, 0.19,
            along === 'z' ? z - (n - 1) * 0.055 + i * 0.11 : z);
          g.add(p);
        }
      };
      hdr(-0.05, -0.44, 10, 'x'); // digitais 0..9 do lado de cima (z-)
      hdr(0.55, -0.44, 6, 'x');
      hdr(-0.45, 0.44, 8, 'x');   // alimentação/analógicos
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
      const pcb = caixa(1.1, 0.08, 0.56, 0x15151c, { rough: 0.7 });
      pcb.position.y = 0.04; g.add(pcb);
      const shield = caixa(0.5, 0.12, 0.36, 0xc9ced6, { metal: 0.75, rough: 0.3 });
      shield.position.set(0.08, 0.14, 0); g.add(shield);
      const usb = caixa(0.2, 0.14, 0.24, 0xbfc4cb, { metal: 0.7, rough: 0.3 });
      usb.position.set(-0.55, 0.13, 0); g.add(usb);
      for (const lado of [-1, 1]) {
        const h = caixa(0.94, 0.08, 0.1, 0x0b0b10);
        h.position.set(0, 0.1, lado * 0.22); g.add(h);
        for (let i = 0; i < 8; i++) {
          const p = caixa(0.04, 0.03, 0.04, 0xe4bf5f, { metal: 0.8 });
          p.position.set(-0.42 + i * 0.12, 0.15, lado * 0.22); g.add(p);
        }
      }
      const boot = caixa(0.11, 0.06, 0.11, 0x2a2a34); boot.position.set(-0.2, 0.1, 0.14); g.add(boot);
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
      const corpo = caixa(0.44, 0.42, 0.24, 0x2f6fed, { rough: 0.5 });
      corpo.position.y = 0.21; g.add(corpo);
      const aba = caixa(0.62, 0.06, 0.18, 0x2f6fed); aba.position.y = 0.36; g.add(aba);
      const eixo = cil(0.05, 0.1, 0xe9e4f7, 16); eixo.position.y = 0.45; g.add(eixo);
      const horn = new THREE.Group(); horn.name = 'horn';
      const braco = caixa(0.3, 0.05, 0.08, 0xf3f0ff, { rough: 0.4 });
      braco.position.set(0.12, 0.02, 0); horn.add(braco);
      const cubo = cil(0.06, 0.06, 0xffffff, 16); cubo.position.y = 0.02; horn.add(cubo);
      horn.position.y = 0.47; g.add(horn);
      const con = caixa(0.14, 0.09, 0.1, 0x1b1b22); con.position.set(-0.16, 0.3, 0.17); g.add(con);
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
      const pcb = caixa(0.9, 0.04, 0.42, 0x1a4f9c); pcb.position.y = 0.02; g.add(pcb);
      for (const x of [-0.24, 0.24]) {
        const can = cil(0.17, 0.22, 0xb9bec6, 26, { metal: 0.55, rough: 0.35 });
        can.rotation.x = Math.PI / 2; can.position.set(x, 0.17, 0.02); g.add(can);
        const face = cil(0.145, 0.02, 0x3c3c44, 26); face.rotation.x = Math.PI / 2;
        face.position.set(x, 0.17, 0.14); g.add(face);
      }
      const cristal = caixa(0.14, 0.1, 0.06, 0xc8ccd2, { metal: 0.6 }); cristal.position.set(0, 0.09, 0.02); g.add(cristal);
      const con = caixa(0.3, 0.08, 0.08, 0x101018); con.position.set(0, 0.06, -0.22); g.add(con);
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
      const pcb = caixa(0.9, 0.04, 0.68, 0xb02222); pcb.position.y = 0.02; g.add(pcb);
      const diss = caixa(0.34, 0.24, 0.3, 0x1d1d24, { metal: 0.4, rough: 0.5 }); diss.position.set(-0.12, 0.16, 0); g.add(diss);
      for (let i = 0; i < 5; i++) {
        const a = caixa(0.03, 0.2, 0.3, 0x2b2b34); a.position.set(-0.26 + i * 0.06, 0.16, 0); g.add(a);
      }
      const bloco = (x, z, w, d) => { const b = caixa(w, 0.14, d, 0x1f7a45); b.position.set(x, 0.11, z); g.add(b); };
      bloco(-0.34, -0.26, 0.18, 0.14); bloco(-0.12, -0.26, 0.18, 0.14);
      bloco(0.16, -0.26, 0.2, 0.14); bloco(0.36, 0.2, 0.14, 0.2);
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
      const caixaMot = caixa(0.3, 0.26, 0.22, 0xf0b429, { rough: 0.5 });
      caixaMot.position.set(0, 0.13, 0); g.add(caixaMot);
      const eixo = cil(0.035, 0.14, 0xcfd4da, 12, { metal: 0.7 });
      eixo.rotation.z = Math.PI / 2; eixo.position.set(-0.2, 0.13, 0); g.add(eixo);
      const roda = new THREE.Group(); roda.name = 'roda';
      const pneu = cil(0.3, 0.16, 0x2a2a32, 30, { rough: 0.9 });
      pneu.rotation.z = Math.PI / 2; roda.add(pneu);
      for (let i = 0; i < 14; i++) {
        const t = caixa(0.17, 0.05, 0.06, 0x3a3a44);
        const a = (i / 14) * Math.PI * 2;
        t.position.set(0, Math.sin(a) * 0.29, Math.cos(a) * 0.29);
        t.rotation.x = -a; roda.add(t);
      }
      const aro = cil(0.19, 0.17, 0xd9dde3, 24, { metal: 0.6, rough: 0.35 });
      aro.rotation.z = Math.PI / 2; roda.add(aro);
      roda.position.set(-0.29, 0.13, 0); g.add(roda);
      const con = caixa(0.12, 0.06, 0.06, 0x101018); con.position.set(0.1, 0.2, 0.12); g.add(con);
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
      const pcb = caixa(0.56, 0.03, 0.4, 0x1a4f9c); pcb.position.y = 0.015; g.add(pcb);
      const vidro = caixa(0.44, 0.02, 0.28, 0x08080c); vidro.position.set(0, 0.035, 0.02); g.add(vidro);
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x66e0ff }));
      tela.rotation.x = -Math.PI / 2; tela.position.set(0, 0.048, 0.02);
      tela.name = 'tela'; g.add(tela);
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
      const base = caixa(2.4, 0.09, 1.7, 0x7a3fc0, { rough: 0.6 }); base.position.y = 0.045; g.add(base);
      for (const [x, z] of [[-1, -0.65], [1, -0.65], [-1, 0.65], [1, 0.65]]) {
        const f = cil(0.05, 0.1, 0x4a1f7a, 14); f.position.set(x, 0.05, z); g.add(f);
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
      const b = caixa(0.9, 0.07, 0.5, 0x8b5cf6, { rough: 0.6 }); b.position.y = 0.035; g.add(b);
      g.userData.pinos = [];
      return g;
    }
  },

  tronco: {
    nome: 'Tronco', grupo: 'Estrutura', emoji: '🟪', massa: 0.05,
    desc: 'Corpo alongado do robô',
    build() {
      const g = new THREE.Group();
      const b = caixa(0.9, 0.5, 1.4, 0x7a3fc0, { rough: 0.55 });
      b.position.y = 0.25; g.add(b);
      const faixa = caixa(0.94, 0.08, 0.3, 0x9a5ce0); faixa.position.set(0, 0.36, 0); g.add(faixa);
      g.userData.pinos = [];
      return g;
    }
  },

  haste: {
    nome: 'Haste', grupo: 'Estrutura', emoji: '▮', massa: 0.01,
    desc: 'Barra para pernas e braços',
    build() {
      const g = new THREE.Group();
      const b = caixa(0.16, 1.0, 0.16, 0x8b5cf6, { rough: 0.55 });
      b.position.y = 0.5; g.add(b);
      const ponta = caixa(0.2, 0.08, 0.2, 0x6d3bc0); ponta.position.y = 0.98; g.add(ponta);
      g.userData.pinos = [];
      return g;
    }
  },

  bloco: {
    nome: 'Bloco', grupo: 'Estrutura', emoji: '⬛', massa: 0.015,
    desc: 'Cubo para montar o corpo',
    build() {
      const g = new THREE.Group();
      const b = caixa(0.6, 0.6, 0.6, 0x7a3fc0, { rough: 0.55 });
      b.position.y = 0.3; g.add(b);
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
