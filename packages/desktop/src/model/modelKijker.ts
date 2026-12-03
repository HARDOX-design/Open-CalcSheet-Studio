/**
 * Het draaibare beeld van het scherm Model: de gekoppelde 3D-modellen van het project, met
 * het stramien en de peilen eruit.
 *
 * De vormen komen uit model/ifcLezen.ts, in meters met z omhoog. Elk element is een eigen
 * mesh, zodat een model, een bouwlaag of een soort element aan en uit kan zonder het beeld
 * opnieuw op te bouwen. Slepen draait, rechts slepen schuift, scrollen zoomt. Er wordt
 * alleen getekend als er iets verandert.
 *
 * Wordt pas geladen als het scherm Model opent; three.js zit zo niet in het startpakket.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { belichting, FOV, PAPIER, pasIn, type Standpunt } from "../components/calc/drieDWeergave";
import type { GelezenModel, ModelElement } from "./ifcLezen";
import type { ModelAs, ModelPeil } from "../store/modellen";

/** Wat er van een model in beeld moet. */
export interface ModelInBeeld {
  id: string;
  model: GelezenModel;
}

/** Welke elementen zichtbaar zijn; `modelId` is het id van het model in het project. */
export type ElementFilter = (modelId: string, element: ModelElement) => boolean;

const LIJN = 0x57534e;
const PEIL = 0x0369a1;

/** Een etiket dat naar de camera kijkt: de naam van een stramienlijn of een peil. */
function etiket(tekst: string, kleur: string, rond: boolean): THREE.Sprite {
  const hoogte = 64;
  const doek = document.createElement("canvas");
  const ctx = doek.getContext("2d")!;
  const font = "600 34px system-ui, sans-serif";
  ctx.font = font;
  const breedte = Math.max(hoogte, Math.ceil(ctx.measureText(tekst).width) + 28);
  doek.width = breedte;
  doek.height = hoogte;
  ctx.font = font;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.strokeStyle = kleur;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (rond && breedte === hoogte) ctx.arc(hoogte / 2, hoogte / 2, hoogte / 2 - 3, 0, Math.PI * 2);
  else ctx.roundRect(2, 2, breedte - 4, hoogte - 4, rond ? hoogte / 2 : 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = kleur;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tekst, breedte / 2, hoogte / 2 + 2);
  const kaart = new THREE.CanvasTexture(doek);
  kaart.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: kaart, depthTest: false, transparent: true }));
  sprite.userData.verhouding = breedte / hoogte;
  sprite.renderOrder = 10;
  return sprite;
}

function ruimOp(groep: THREE.Object3D) {
  groep.traverse((o) => {
    const ding = o as THREE.Mesh;
    ding.geometry?.dispose();
    const mats = Array.isArray(ding.material) ? ding.material : ding.material ? [ding.material] : [];
    for (const m of mats) {
      (m as THREE.SpriteMaterial).map?.dispose();
      m.dispose();
    }
  });
}

export class ModelKijker {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(FOV, 2, 0.1, 1000);
  private readonly wereld = new THREE.Scene();
  private readonly controls: OrbitControls;
  private readonly ro: ResizeObserver;
  private readonly doel = new THREE.Vector3();
  private readonly modellen = new Map<string, { bron: GelezenModel; groep: THREE.Group }>();
  private readonly materialen = new Map<string, THREE.MeshLambertMaterial>();
  private stramien = new THREE.Group();
  private peilen = new THREE.Group();
  private grenzen = new THREE.Box3();
  /** Waar het stramien en de peilen liggen; telt mee bij het passend maken zolang ze aan staan. */
  private stramienDoos = new THREE.Box3();
  private peilDoos = new THREE.Box3();
  private standpunt: Standpunt = "iso";
  private aangeraakt = false;
  private gepland = 0;
  private weg = false;

  /** Gooit als er geen WebGL is. */
  constructor(private readonly vak: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(PAPIER, 1);
    const canvas = this.renderer.domElement;
    canvas.className = "model-canvas";
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    belichting(this.wereld);
    this.wereld.add(this.stramien, this.peilen);
    // z wijst omhoog. Vóór de besturing instellen: die legt bij het maken vast om welke as hij draait.
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener("change", this.plan);
    this.controls.addEventListener("start", () => (this.aangeraakt = true));
    vak.appendChild(canvas);
    this.ro = new ResizeObserver(() => this.maat());
    this.ro.observe(vak);
    this.maat();
  }

  /** Het aantal elementen in beeld per model; voor de controle en de status. */
  get aantal(): number {
    let n = 0;
    for (const m of this.modellen.values()) m.groep.traverse((o) => { if (o instanceof THREE.Mesh && o.visible && m.groep.visible) n++; });
    return n;
  }

  /** De modellen in beeld. Een model dat er al staat (dezelfde lezing) blijft staan. */
  zetModellen(lijst: readonly ModelInBeeld[]) {
    if (this.weg) return;
    let anders = false;
    for (const [id, m] of this.modellen) {
      if (lijst.some((l) => l.id === id && l.model === m.bron)) continue;
      this.wereld.remove(m.groep);
      ruimOp(m.groep);
      this.modellen.delete(id);
      anders = true;
    }
    for (const { id, model } of lijst) {
      if (this.modellen.has(id)) continue;
      const groep = new THREE.Group();
      for (const e of model.elementen) {
        const vorm = new THREE.BufferGeometry();
        vorm.setAttribute("position", new THREE.BufferAttribute(e.posities, 3));
        vorm.setIndex(new THREE.BufferAttribute(e.indices, 1));
        vorm.computeVertexNormals();
        const mesh = new THREE.Mesh(vorm, this.materiaal(e));
        mesh.userData = { modelId: id, element: e };
        groep.add(mesh);
      }
      this.wereld.add(groep);
      this.modellen.set(id, { bron: model, groep });
      anders = true;
    }
    if (!anders) return;
    this.meet();
    if (!this.aangeraakt) this.pas();
    else this.plan();
  }

  private materiaal(e: ModelElement): THREE.MeshLambertMaterial {
    // Een element zonder kleur in het model is daar wit; op papier valt dat weg.
    const wit = e.kleur[0] > 0.97 && e.kleur[1] > 0.97 && e.kleur[2] > 0.97;
    const [r, g, b] = wit ? [0.78, 0.78, 0.76] : e.kleur;
    const sleutel = `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} ${e.opaciteit.toFixed(2)}`;
    let m = this.materialen.get(sleutel);
    if (!m) {
      m = new THREE.MeshLambertMaterial({
        color: new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace),
        side: THREE.DoubleSide,
        transparent: e.opaciteit < 1,
        opacity: e.opaciteit,
        depthWrite: e.opaciteit >= 1,
      });
      this.materialen.set(sleutel, m);
    }
    return m;
  }

  /** Welke elementen in beeld staan. */
  zetFilter(filter: ElementFilter) {
    for (const m of this.modellen.values()) {
      for (const mesh of m.groep.children) mesh.visible = filter(mesh.userData.modelId, mesh.userData.element);
    }
    this.plan();
  }

  /** Het stramien en de peilen; een lege lijst haalt ze weg. */
  zetOrientatie(stramien: readonly ModelAs[], peilen: readonly ModelPeil[]) {
    for (const g of [this.stramien, this.peilen]) {
      this.wereld.remove(g);
      ruimOp(g);
    }
    this.stramien = new THREE.Group();
    this.peilen = new THREE.Group();
    this.wereld.add(this.stramien, this.peilen);
    const doos = this.grenzen.isEmpty() ? new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1)) : this.grenzen;
    const maat = doos.getSize(new THREE.Vector3()).length() || 1;
    const hoog = maat * 0.04;
    this.stramienDoos = new THREE.Box3();
    this.peilDoos = new THREE.Box3();

    if (stramien.length) {
      // Het stramien ligt op het laagste peil, of onder het model.
      const z = peilen.length ? Math.min(...peilen.map((p) => p.peil)) : doos.min.z;
      const punten: number[] = [];
      for (const a of stramien) {
        punten.push(a.van[0], a.van[1], z, a.naar[0], a.naar[1], z);
        this.stramienDoos.expandByPoint(new THREE.Vector3(a.van[0], a.van[1], z)).expandByPoint(new THREE.Vector3(a.naar[0], a.naar[1], z));
        for (const p of [a.van, a.naar]) {
          const bol = etiket(a.naam, "#57534e", true);
          bol.position.set(p[0], p[1], z);
          bol.scale.set(hoog * 1.6 * bol.userData.verhouding, hoog * 1.6, 1);
          this.stramien.add(bol);
        }
      }
      const vorm = new THREE.BufferGeometry();
      vorm.setAttribute("position", new THREE.Float32BufferAttribute(punten, 3));
      const lijnen = new THREE.LineSegments(vorm, new THREE.LineDashedMaterial({ color: LIJN, dashSize: maat * 0.012, gapSize: maat * 0.006 }));
      lijnen.computeLineDistances();
      this.stramien.add(lijnen);
    }

    if (peilen.length) {
      // Elk peil als een omtrek om het model en het stramien heen.
      const rand = doos.clone();
      for (const a of stramien) for (const p of [a.van, a.naar]) rand.expandByPoint(new THREE.Vector3(p[0], p[1], rand.min.z));
      const marge = maat * 0.03;
      const [x0, y0, x1, y1] = [rand.min.x - marge, rand.min.y - marge, rand.max.x + marge, rand.max.y + marge];
      const punten: number[] = [];
      for (const p of peilen) {
        const z = p.peil;
        this.peilDoos.expandByPoint(new THREE.Vector3(x0, y0, z)).expandByPoint(new THREE.Vector3(x1, y1, z));
        punten.push(x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z);
        const teken = p.peil > 0 ? "+" : p.peil < 0 ? "−" : "±";
        const naam = etiket(`${p.naam}  ${teken}${Math.abs(p.peil).toFixed(3).replace(".", ",")}`, "#0369a1", false);
        naam.center.set(1, 0.5);
        naam.position.set(x0, y0, z);
        naam.scale.set(hoog * 1.3 * naam.userData.verhouding, hoog * 1.3, 1);
        // Het etiket steekt links van de omtrek uit: ook dat moet in beeld passen.
        const breed = hoog * 1.3 * naam.userData.verhouding;
        this.peilDoos.expandByPoint(new THREE.Vector3(x0 - breed * 0.75, y0 - breed * 0.75, z));
        this.peilen.add(naam);
      }
      const vorm = new THREE.BufferGeometry();
      vorm.setAttribute("position", new THREE.Float32BufferAttribute(punten, 3));
      this.peilen.add(new THREE.LineSegments(vorm, new THREE.LineBasicMaterial({ color: PEIL, transparent: true, opacity: 0.55 })));
    }
    if (!this.aangeraakt) this.pas();
    else this.plan();
  }

  zetZichtbaar(stramien: boolean, peilen: boolean) {
    this.stramien.visible = stramien;
    this.peilen.visible = peilen;
    if (!this.aangeraakt) this.pas();
    else this.plan();
  }

  /** Kiest een standpunt en maakt het beeld passend. */
  kies(standpunt: Standpunt) {
    this.standpunt = standpunt;
    this.aangeraakt = false;
    this.pas();
  }

  private meet() {
    this.grenzen = new THREE.Box3();
    for (const m of this.modellen.values()) this.grenzen.expandByObject(m.groep);
  }

  private pas() {
    if (this.grenzen.isEmpty()) {
      this.plan();
      return;
    }
    const doos = this.grenzen.clone();
    if (this.stramien.visible) doos.union(this.stramienDoos);
    if (this.peilen.visible) doos.union(this.peilDoos);
    pasIn(this.camera, this.doel, doos, this.standpunt);
    this.controls.target.copy(this.doel);
    this.controls.update();
    this.plan();
  }

  private maat() {
    if (this.weg) return;
    const b = Math.max(1, this.vak.clientWidth);
    const h = Math.max(1, this.vak.clientHeight);
    this.renderer.setSize(b, h, false);
    this.camera.aspect = b / h;
    this.camera.updateProjectionMatrix();
    if (!this.aangeraakt) this.pas();
    else this.plan();
  }

  private readonly plan = () => {
    if (this.gepland || this.weg) return;
    this.gepland = requestAnimationFrame(() => {
      this.gepland = 0;
      if (this.weg) return;
      // Ver uitzoomen mag niet door het achtervlak heen.
      const d = this.camera.position.distanceTo(this.controls.target);
      this.camera.near = Math.max(d / 200, 0.01);
      this.camera.far = d * 40 + 1000;
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.wereld, this.camera);
    });
  };

  dispose() {
    this.weg = true;
    cancelAnimationFrame(this.gepland);
    this.ro.disconnect();
    this.controls.dispose();
    for (const m of this.modellen.values()) ruimOp(m.groep);
    ruimOp(this.stramien);
    ruimOp(this.peilen);
    this.modellen.clear();
    this.materialen.clear();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
