// Cena 3D do Estúdio — Academe
import * as THREE from 'three';
import { OrbitControls } from './vendor-controls.js';
import { CATALOG } from './parts.js';

const COR_FIO = { '5v': 0xe03131, '3v3': 0xff8c42, 'vin': 0xe03131, gnd: 0x1b1b22, sig: 0xf5b301, out: 0x892cdd, pwr: 0xe03131 };

export class Mundo {
  constructor(canvas, aoMudar) {
    this.canvas = canvas;
    this.aoMudar = aoMudar || (() => {});
    this.partes = new Map(); // id -> {def, grupo, dados}
    this.fios = new Map();
    this.selecionado = null;
    this.modoFiacao = false;
    this.encaixar = false;
    this.ferramenta = 'mover';
    this.arrastando = null;
    this.pinoAtivo = null;
    this.rodando = false;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // resposta mais fotográfica para metal, plástico e acrílico
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf1f5ef);
    this.criarAmbiente();

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    this.camera.position.set(5.2, 4.6, 6.4);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.target.set(0, 0.5, 0);
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 40;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    this.controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
    this.controls.addEventListener('change', () => { this.precisaRender = true; });

    this.montarCena();
    this.raycaster = new THREE.Raycaster();
    this.ponteiro = new THREE.Vector2();
    this.plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.ligarEventos();
    this.redimensionar();
    new ResizeObserver(() => this.redimensionar()).observe(canvas);
    window.addEventListener('resize', () => this.redimensionar());
    this.animar();
  }

  // ambiente suave gerado na hora: é o que faz metal, vidro e plástico
  // refletirem como componente de verdade em vez de bloco chapado
  criarAmbiente() {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 128;
    const x = cv.getContext('2d');
    const ceu = x.createLinearGradient(0, 0, 0, 128);
    ceu.addColorStop(0, '#ffffff');
    ceu.addColorStop(0.5, '#eef4f0');
    ceu.addColorStop(0.52, '#d6ddd8');
    ceu.addColorStop(1, '#9faaa4');
    x.fillStyle = ceu; x.fillRect(0, 0, 256, 128);
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.beginPath(); x.arc(70, 34, 16, 0, Math.PI * 2); x.fill();
    const tex = new THREE.CanvasTexture(cv);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromEquirectangular(tex).texture;
    pmrem.dispose();
    tex.dispose();
  }

  montarCena() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd8e2d4, 1.05);
    this.scene.add(hemi);
    const sol = new THREE.DirectionalLight(0xffffff, 1.55);
    sol.position.set(6, 11, 7);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const d = 9;
    Object.assign(sol.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 40 });
    sol.shadow.bias = -0.0006;
    this.scene.add(sol);
    const contraluz = new THREE.DirectionalLight(0xdfe8ff, 0.45);
    contraluz.position.set(-7, 5, -6);
    this.scene.add(contraluz);

    // piso
    const piso = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0xf7faf5, roughness: 0.95, metalness: 0 })
    );
    piso.rotation.x = -Math.PI / 2;
    piso.position.y = -0.002;
    piso.receiveShadow = true;
    this.scene.add(piso);

    const grade = new THREE.GridHelper(40, 80, 0x9ec9a9, 0xc9e0d1);
    grade.material.transparent = true;
    grade.material.opacity = 1;
    this.scene.add(grade);
    this.grade = grade;

    // contorno do chão (bancada)
    const borda = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(16, 16)),
      new THREE.LineBasicMaterial({ color: 0xc9dccd })
    );
    borda.rotation.x = -Math.PI / 2;
    borda.position.y = 0.001;
    this.scene.add(borda);

    // obstáculo de referência (só aparece rodando)
    const alvo = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.4, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xd9c9f7, roughness: 0.7 })
    );
    alvo.position.set(0, 0.7, -6.5);
    alvo.castShadow = true; alvo.receiveShadow = true;
    alvo.visible = false;
    this.scene.add(alvo);
    this.alvo = alvo;

    this.grupoRobo = new THREE.Group();
    this.scene.add(this.grupoRobo);
    this.grupoFios = new THREE.Group();
    this.scene.add(this.grupoFios);
  }

  redimensionar() {
    const w = this.canvas.clientWidth || this.canvas.parentElement.clientWidth;
    const h = this.canvas.clientHeight || this.canvas.parentElement.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.precisaRender = true;
  }

  // ---------------- peças ----------------
  adicionarPeca(id, tipo, pos = [0, 0, 0], rot = [0, 0, 0], escala = 1) {
    const def = CATALOG[tipo];
    if (!def) return null;
    const grupo = def.build();
    grupo.position.set(...pos);
    grupo.rotation.set(...rot);
    grupo.scale.setScalar(escala);
    grupo.userData.partId = id;
    grupo.userData.baseRot = { x: rot[0], y: rot[1], z: rot[2] };
    grupo.userData.tipo = tipo;
    grupo.traverse((o) => { if (o.isMesh) { o.userData.partId = id; } });

    // pinos visíveis
    const pinosG = new THREE.Group();
    pinosG.name = 'pinosG';
    for (const p of grupo.userData.pinos || []) {
      const esfera = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf5b301, emissive: 0x3a2a00, roughness: 0.4 })
      );
      esfera.position.set(...p.pos);
      esfera.userData.partId = id;
      esfera.userData.pino = p.id;
      esfera.visible = this.modoFiacao;
      pinosG.add(esfera);
    }
    grupo.add(pinosG);

    this.grupoRobo.add(grupo);
    this.partes.set(id, { id, tipo, def, grupo, pos: [...pos], rot: [...rot], escala, nome: def.nome });
    this.aoMudar('adicionar', id);
    return grupo;
  }

  removerPeca(id) {
    const p = this.partes.get(id);
    if (!p) return;
    this.grupoRobo.remove(p.grupo);
    this.partes.delete(id);
    // remove fios ligados
    for (const [wid, f] of [...this.fios]) {
      if (f.a.part === id || f.b.part === id) this.removerFio(wid);
    }
    if (this.selecionado === id) this.selecionado = null;
    this.aoMudar('remover', id);
  }

  limpar() {
    for (const id of [...this.partes.keys()]) this.removerPeca(id);
    this.selecionado = null;
    this.pinoAtivo = null;
  }

  selecionar(id) {
    if (this.selecionado === id) return;
    this.selecionado = id;
    this.aplicarDestaques();
    this.aoMudar('selecionar', id);
  }

  aplicarDestaques() {
    for (const [id, p] of this.partes) {
      const sel = id === this.selecionado;
      p.grupo.traverse((o) => {
        if (!o.isMesh || !o.material || !o.material.emissive) return;
        if (!o.userData._em0) o.userData._em0 = o.material.emissive.getHex();
        o.material.emissive.setHex(sel ? 0x3a1a66 : o.userData._em0);
        o.material.emissiveIntensity = sel ? 1 : 1;
      });
    }
  }

  definirModoFiacao(ligado) {
    this.modoFiacao = ligado;
    for (const [, p] of this.partes) {
      const pg = p.grupo.getObjectByName('pinosG');
      if (pg) pg.children.forEach((e) => { e.visible = ligado; });
    }
    if (!ligado) this.pinoAtivo = null;
  }

  // ---------------- fios ----------------
  corFio(tipo) { return COR_FIO[tipo] ?? 0x892cdd; }

  posicaoPino(partId, pinoId) {
    const p = this.partes.get(partId);
    if (!p) return null;
    const def = p.grupo.userData.pinos?.find((x) => x.id === pinoId);
    if (!def) return null;
    const v = new THREE.Vector3(...def.pos);
    p.grupo.localToWorld(v);
    return v;
  }

  adicionarFio(id, a, b, tipo) {
    const pa = this.posicaoPino(a.part, a.pino);
    const pb = this.posicaoPino(b.part, b.pino);
    if (!pa || !pb) return null;
    const curva = new THREE.CatmullRomCurve3(this.curvaFio(pa, pb));
    const geo = new THREE.TubeGeometry(curva, 40, 0.022, 8, false);
    const mat = new THREE.MeshStandardMaterial({ color: this.corFio(tipo), roughness: 0.5, metalness: 0.05 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.userData.wireId = id;
    this.grupoFios.add(mesh);
    this.fios.set(id, { id, a, b, tipo, mesh });
    this.aoMudar('fio', id);
    return mesh;
  }

  curvaFio(pa, pb) {
    const meio = pa.clone().add(pb).multiplyScalar(0.5);
    const dist = pa.distanceTo(pb);
    meio.y += Math.min(0.55, 0.16 + dist * 0.14);
    const p1 = pa.clone().lerp(meio, 0.4); p1.y += 0.08;
    const p2 = pb.clone().lerp(meio, 0.4); p2.y += 0.08;
    return [pa, p1, meio, p2, pb];
  }

  atualizarFios() {
    for (const [, f] of this.fios) {
      const pa = this.posicaoPino(f.a.part, f.a.pino);
      const pb = this.posicaoPino(f.b.part, f.b.pino);
      if (!pa || !pb) continue;
      const curva = new THREE.CatmullRomCurve3(this.curvaFio(pa, pb));
      f.mesh.geometry.dispose();
      f.mesh.geometry = new THREE.TubeGeometry(curva, 40, 0.022, 8, false);
    }
  }

  removerFio(id) {
    const f = this.fios.get(id);
    if (!f) return;
    this.grupoFios.remove(f.mesh);
    f.mesh.geometry.dispose();
    this.fios.delete(id);
    this.aoMudar('fio', id);
  }

  // ---------------- câmera ----------------
  focarTudo() {
    const caixa = new THREE.Box3();
    let tem = false;
    for (const [, p] of this.partes) { caixa.expandByObject(p.grupo); tem = true; }
    if (!tem) { caixa.set(new THREE.Vector3(-2, 0, -2), new THREE.Vector3(2, 1.5, 2)); }
    const tam = caixa.getSize(new THREE.Vector3());
    const centro = caixa.getCenter(new THREE.Vector3());
    const raio = Math.max(tam.x, tam.y, tam.z) * 0.5 + 0.35;
    const fov = (this.camera.fov * Math.PI) / 180;
    const dV = raio / Math.tan(fov / 2);
    const dH = raio / (Math.tan(fov / 2) * this.camera.aspect);
    const dist = Math.max(dV, dH) * 1.45;
    const dir = new THREE.Vector3(1, 0.62, 1.15).normalize();
    this.controls.target.copy(centro);
    this.camera.position.copy(centro.clone().add(dir.multiplyScalar(dist)));
    this.controls.update();
  }

  vista(modo) {
    const alvo = this.controls.target.clone();
    const caixa = new THREE.Box3();
    for (const [, p] of this.partes) caixa.expandByObject(p.grupo);
    const tam = caixa.isEmpty() ? new THREE.Vector3(3, 1, 3) : caixa.getSize(new THREE.Vector3());
    const raio = Math.max(tam.x, tam.y, tam.z) * 0.5 + 0.4;
    const fov = (this.camera.fov * Math.PI) / 180;
    const dist = (raio / Math.tan(fov / 2)) * 1.45;
    const dir = modo === 'topo' ? new THREE.Vector3(0.0001, 1, 0.0001)
      : modo === 'frente' ? new THREE.Vector3(0, 0.18, 1)
      : new THREE.Vector3(1, 0.62, 1.15);
    dir.normalize();
    this.camera.position.copy(alvo.clone().add(dir.multiplyScalar(dist)));
    this.camera.up.set(0, 1, 0);
    this.controls.update();
  }

  zoom(f) {
    const alvo = this.controls.target;
    const dir = this.camera.position.clone().sub(alvo).multiplyScalar(f);
    this.camera.position.copy(alvo.clone().add(dir));
    this.controls.update();
  }

  // ---------------- interação ----------------
  ligarEventos() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this.aoPressionar(e));
    c.addEventListener('pointermove', (e) => this.aoMover(e));
    c.addEventListener('pointerup', (e) => this.aoSoltar(e));
    c.addEventListener('pointercancel', (e) => this.aoSoltar(e));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('wheel', () => { this.precisaRender = true; }, { passive: true });
  }

  raio(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ponteiro.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    this.ponteiro.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ponteiro, this.camera);
    return this.raycaster;
  }

  aoPressionar(e) {
    if (e.button !== 0) return;
    const r = this.raio(e);
    const alvos = [];
    if (this.modoFiacao) {
      for (const [, p] of this.partes) {
        const pg = p.grupo.getObjectByName('pinosG');
        if (pg) alvos.push(...pg.children);
      }
      const hit = r.intersectObjects(alvos, false)[0];
      if (hit) { this.clicarPino(hit.object.userData.partId, hit.object.userData.pino); return; }
    }
    const hits = r.intersectObjects(this.grupoRobo.children, true);
    const hit = hits.find((h) => h.object.userData.partId);
    if (!hit) { this.selecionar(null); return; }
    const id = hit.object.userData.partId;
    this.selecionar(id);
    if (this.ferramenta === 'apagar') { this.removerPeca(id); return; }
    if (this.ferramenta === 'clonar') { this.aoMudar('clonar', id); return; }
    this.arrastando = { id, x: e.clientX, y: e.clientY, pos0: [...this.partes.get(id).pos], rot0: [...this.partes.get(id).rot] };
    this.canvas.setPointerCapture?.(e.pointerId);
  }

  aoMover(e) {
    if (!this.arrastando) return;
    const { id, x, y, pos0, rot0 } = this.arrastando;
    const p = this.partes.get(id);
    if (!p) return;
    const dx = (e.clientX - x) / 90;
    const dy = (e.clientY - y) / 90;
    if (this.ferramenta === 'mover') {
      const r = this.raio(e);
      const alvo = new THREE.Vector3();
      const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -pos0[1]);
      if (r.ray.intersectPlane(plano, alvo)) {
        let nx = alvo.x, nz = alvo.z;
        if (this.encaixar) { nx = Math.round(nx * 4) / 4; nz = Math.round(nz * 4) / 4; }
        p.pos[0] = nx; p.pos[2] = nz;
        p.grupo.position.set(p.pos[0], p.pos[1], p.pos[2]);
        this.atualizarFios();
      }
    } else if (this.ferramenta === 'girar') {
      p.rot[1] = rot0[1] + dx * 2;
      if (this.encaixar) p.rot[1] = Math.round(p.rot[1] / (Math.PI / 12)) * (Math.PI / 12);
      p.grupo.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      this.atualizarFios();
    } else if (this.ferramenta === 'escalar') {
      const f = Math.min(2.4, Math.max(0.35, p.escala * (1 + dx)));
      p.escala = f;
      p.grupo.scale.setScalar(f);
      this.atualizarFios();
    }
    this.precisaRender = true;
    this.aoMudar('transformar', id);
  }

  aoSoltar() {
    if (this.arrastando) { this.arrastando = null; this.aoMudar('soltar', null); }
  }

  clicarPino(partId, pinoId) {
    if (!this.pinoAtivo) {
      this.pinoAtivo = { part: partId, pino: pinoId };
      this.aoMudar('pino', null);
      return;
    }
    if (this.pinoAtivo.part === partId && this.pinoAtivo.pino === pinoId) { this.pinoAtivo = null; this.aoMudar('pino', null); return; }
    this.aoMudar('ligar', { a: this.pinoAtivo, b: { part: partId, pino: pinoId } });
    this.pinoAtivo = null;
  }

  // ---------------- animação ----------------
  animar() {
    const loop = () => {
      requestAnimationFrame(loop);
      const t = performance.now() / 1000;
      if (this.demo) this.demo(t);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }
}
