// Texturas desenhadas em canvas para o Estúdio 3D — Academe
// Cada peça ganha a serigrafia e as cores do componente de verdade.
import * as THREE from 'three';

function novoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d') };
}

function textura(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------
// Arduino Uno R3 — placa verde-azulada (#00878f) com serigrafia branca
// ---------------------------------------------------------------
export function texArduino() {
  const { c, x } = novoCanvas(1024, 768);
  // PCB
  x.fillStyle = '#087b84';
  x.fillRect(0, 0, 1024, 768);
  // leve variação do cobre sob a máscara
  const g = x.createLinearGradient(0, 0, 1024, 768);
  g.addColorStop(0, 'rgba(255,255,255,.07)');
  g.addColorStop(0.5, 'rgba(0,0,0,.05)');
  g.addColorStop(1, 'rgba(0,0,0,.10)');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 768);
  // trilhas discretas
  x.strokeStyle = 'rgba(0,60,70,.35)'; x.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    x.beginPath();
    x.moveTo(60 + i * 42, 240);
    x.lineTo(60 + i * 42, 470 + (i % 3) * 24);
    x.lineTo(60 + i * 42 + 26, 520);
    x.stroke();
  }
  // furos de fixação
  x.fillStyle = '#063f46';
  for (const [px, py] of [[54, 90], [54, 690], [968, 90], [968, 690]]) {
    x.beginPath(); x.arc(px, py, 22, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#c9d2d4'; x.lineWidth = 4; x.stroke();
  }
  // serigrafia
  x.fillStyle = '#f2f7f7';
  x.font = 'bold 34px Arial';
  x.fillText('ARDUINO', 600, 120);
  // infinito + sinal de mais
  x.lineWidth = 6; x.strokeStyle = '#f2f7f7';
  x.beginPath(); x.arc(838, 108, 18, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(866, 108, 18, 0, Math.PI * 2); x.stroke();
  x.font = 'bold 26px Arial';
  x.fillText('+5V', 900, 118);
  x.font = 'bold 20px Arial';
  x.fillText('RESET', 120, 300);
  x.fillText('POWER', 96, 520);
  x.fillText('ANALOG IN', 300, 640);
  x.fillText('DIGITAL (PWM~)', 380, 190);
  x.fillText('ICSP', 700, 300);
  x.fillText('ICSP2', 900, 560);
  x.fillText('ON', 250, 350);
  x.fillText('L', 330, 350);
  x.fillText('TX', 400, 350);
  x.fillText('RX', 460, 350);
  x.font = '18px Arial';
  x.fillText('MADE IN ITALY', 600, 700);
  // números dos pinos digitais (lado de cima)
  x.font = 'bold 17px Arial';
  for (let i = 0; i < 14; i++) {
    x.fillText(String(13 - i), 372 + i * 42, 232);
  }
  // números dos analógicos
  for (let i = 0; i < 6; i++) {
    x.fillText('A' + i, 300 + i * 42, 604);
  }
  return textura(c);
}

// ---------------------------------------------------------------
// ESP32 DevKit V1 — preto, blindagem prateada, antena desenhada
// ---------------------------------------------------------------
export function texEsp32() {
  const { c, x } = novoCanvas(1024, 520);
  x.fillStyle = '#14141a'; x.fillRect(0, 0, 1024, 520);
  const g = x.createLinearGradient(0, 0, 1024, 520);
  g.addColorStop(0, 'rgba(255,255,255,.06)');
  g.addColorStop(1, 'rgba(0,0,0,.18)');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 520);
  // antena em ziguezague (trilha de cobre no topo)
  x.strokeStyle = '#c8a23a'; x.lineWidth = 5;
  x.beginPath();
  x.moveTo(120, 60);
  for (let i = 0; i < 8; i++) {
    x.lineTo(140 + i * 34, i % 2 ? 60 : 96);
  }
  x.stroke();
  // serigrafia
  x.fillStyle = '#e8ecef';
  x.font = 'bold 26px Arial';
  x.fillText('ESP32 DEVKIT V1', 300, 120);
  x.font = '18px Arial';
  x.fillText('WROOM-32', 330, 150);
  x.fillText('EN', 250, 330);
  x.fillText('BOOT', 250, 390);
  x.font = 'bold 15px Arial';
  const esq = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13', 'GND', 'VIN'];
  const dir = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', 'D13', 'D12'];
  for (let i = 0; i < 16; i++) {
    x.fillText(esq[i], 96, 190 + i * 20);
    x.fillText(dir[i], 860, 190 + i * 20);
  }
  // trilhas finas
  x.strokeStyle = 'rgba(120,140,150,.20)'; x.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    x.beginPath(); x.moveTo(140, 186 + i * 20); x.lineTo(300, 186 + i * 20); x.stroke();
    x.beginPath(); x.moveTo(760, 186 + i * 20); x.lineTo(850, 186 + i * 20); x.stroke();
  }
  return textura(c);
}

// blindagem metálica do ESP32 (face de cima)
export function texBlindagem() {
  const { c, x } = novoCanvas(512, 384);
  x.fillStyle = '#cfd4d8'; x.fillRect(0, 0, 512, 384);
  const g = x.createLinearGradient(0, 0, 512, 384);
  g.addColorStop(0, 'rgba(255,255,255,.55)');
  g.addColorStop(0.45, 'rgba(180,190,196,.25)');
  g.addColorStop(1, 'rgba(120,132,140,.35)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 384);
  x.fillStyle = '#6f767c';
  x.font = 'bold 34px Arial';
  x.fillText('ESP32-WROOM-32', 60, 190);
  x.font = '20px Arial';
  x.fillText('FCC ID: 2AC7Z-ESPWROOM32', 60, 232);
  x.fillText('ACADEME · 3D LAB', 60, 268);
  return textura(c);
}

// ---------------------------------------------------------------
// HC-SR04 — PCB azul, dois transdutores, serigrafia
// ---------------------------------------------------------------
export function texHC() {
  const { c, x } = novoCanvas(640, 320);
  x.fillStyle = '#1c4f9c'; x.fillRect(0, 0, 640, 320);
  const g = x.createLinearGradient(0, 0, 640, 320);
  g.addColorStop(0, 'rgba(255,255,255,.10)');
  g.addColorStop(1, 'rgba(0,0,0,.14)');
  x.fillStyle = g; x.fillRect(0, 0, 640, 320);
  x.fillStyle = '#eef3fb';
  x.font = 'bold 40px Arial';
  x.fillText('HC-SR04', 236, 60);
  x.font = 'bold 24px Arial';
  x.fillText('VCC', 60, 300);
  x.fillText('TRIG', 190, 300);
  x.fillText('ECHO', 330, 300);
  x.fillText('GND', 480, 300);
  // círculos de referência dos transdutores
  x.strokeStyle = '#dfe8f5'; x.lineWidth = 4;
  for (const px of [160, 480]) {
    x.beginPath(); x.arc(px, 170, 96, 0, Math.PI * 2); x.stroke();
  }
  // header preto
  x.fillStyle = '#101015'; x.fillRect(52, 236, 420, 46);
  x.fillStyle = '#d9b04a';
  for (let i = 0; i < 4; i++) x.fillRect(66 + i * 128, 246, 26, 26);
  return textura(c);
}

// grade metálica dos transdutores
export function texGrade() {
  const { c, x } = novoCanvas(256, 256);
  x.fillStyle = '#b9bec6'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#6d737b';
  for (let i = 0; i < 13; i++) {
    for (let j = 0; j < 13; j++) {
      x.beginPath(); x.arc(10 + i * 20, 10 + j * 20, 5.2, 0, Math.PI * 2); x.fill();
    }
  }
  return textura(c);
}

// ---------------------------------------------------------------
// L298N — PCB vermelho, serigrafia dos bornes
// ---------------------------------------------------------------
export function texL298() {
  const { c, x } = novoCanvas(640, 480);
  x.fillStyle = '#9e1b1f'; x.fillRect(0, 0, 640, 480);
  const g = x.createLinearGradient(0, 0, 640, 480);
  g.addColorStop(0, 'rgba(255,255,255,.10)');
  g.addColorStop(1, 'rgba(0,0,0,.16)');
  x.fillStyle = g; x.fillRect(0, 0, 640, 480);
  x.fillStyle = '#f6f1ee';
  x.font = 'bold 46px Arial';
  x.fillText('L298N', 60, 74);
  x.font = 'bold 22px Arial';
  x.fillText('MOTOR DRIVER · 2A', 300, 72);
  x.font = 'bold 20px Arial';
  const rot = ['IN1', 'IN2', 'IN3', 'IN4'];
  rot.forEach((t, i) => x.fillText(t, 96 + i * 74, 420));
  const out = ['OUT1', 'OUT2', 'OUT3', 'OUT4'];
  out.forEach((t, i) => x.fillText(t, 70 + i * 96, 150));
  x.fillText('12V', 420, 420);
  x.fillText('GND', 480, 420);
  x.fillText('5V', 552, 420);
  x.fillText('ENA', 60, 300);
  x.fillText('ENB', 560, 300);
  return textura(c);
}

// ---------------------------------------------------------------
// Servo SG90 — etiqueta no corpo azul
// ---------------------------------------------------------------
export function texServo() {
  const { c, x } = novoCanvas(256, 256);
  x.fillStyle = '#2f6fed'; x.fillRect(0, 0, 256, 256);
  const g = x.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(255,255,255,.18)');
  g.addColorStop(1, 'rgba(0,0,0,.22)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#f4f7ff';
  x.font = 'bold 44px Arial';
  x.fillText('SG90', 62, 120);
  x.font = 'bold 22px Arial';
  x.fillText('9g · 180°', 66, 160);
  return textura(c);
}

// ---------------------------------------------------------------
// Motor TT — caixa amarela com etiqueta
// ---------------------------------------------------------------
export function texMotorTT() {
  const { c, x } = novoCanvas(256, 256);
  x.fillStyle = '#f0b429'; x.fillRect(0, 0, 256, 256);
  const g = x.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(255,255,255,.25)');
  g.addColorStop(1, 'rgba(120,80,0,.20)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#4a3500';
  x.font = 'bold 40px Arial';
  x.fillText('TT', 88, 120);
  x.font = 'bold 18px Arial';
  x.fillText('1:48', 96, 156);
  return textura(c);
}

// pneu com banda de rodagem
export function texPneu() {
  const { c, x } = novoCanvas(256, 256);
  x.fillStyle = '#22222a'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#33333d';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    x.save(); x.translate(128, 128); x.rotate(a);
    x.fillRect(-8, -128, 16, 26);
    x.restore();
  }
  x.fillStyle = '#15151b';
  x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.fill();
  return textura(c);
}

// ---------------------------------------------------------------
// Tela OLED — conteúdo simples
// ---------------------------------------------------------------
export function texOled() {
  const { c, x } = novoCanvas(256, 128);
  x.fillStyle = '#04070a'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#63e6ff';
  x.font = 'bold 18px monospace';
  x.fillText('ACADEME', 62, 34);
  x.fillText('dist: 24 cm', 26, 70);
  x.fillText('ok', 108, 104);
  return textura(c);
}

// ---------------------------------------------------------------
// DHT11 — corpo branco com grade
// ---------------------------------------------------------------
export function texDHT() {
  const { c, x } = novoCanvas(256, 256);
  x.fillStyle = '#f2f4f7'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#d7dbe0';
  for (let i = 0; i < 6; i++) x.fillRect(24, 40 + i * 30, 208, 12);
  x.fillStyle = '#5a6068';
  x.font = 'bold 22px Arial';
  x.fillText('DHT11', 80, 230);
  return textura(c);
}
