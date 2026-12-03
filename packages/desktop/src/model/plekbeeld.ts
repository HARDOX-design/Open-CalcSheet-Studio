/**
 * Het plekbeeld van een rekenblad: de modellen van het project in grijs, met de elementen
 * waar het blad over gaat in de accentkleur. Eén stilstaand beeld voor op papier, vanuit
 * het standaardaanzicht van het scherm Model.
 *
 * De vormen komen uit model/ifcLezen.ts (meters, z omhoog). Elke tekening heeft een eigen
 * WebGL-context die na afloop meteen wordt vrijgegeven; er loopt er één tegelijk.
 */
import * as THREE from "three";
import type { GelezenModel, ModelElement } from "./ifcLezen";

/** Een gelezen model met de hash van zijn lezing; die bepaalt of een bewaard beeld nog klopt. */
export interface PlekModel {
  hash: string;
  model: GelezenModel;
}

const BEWAARD = 24;
const beelden = new Map<string, string>();
let rij: Promise<unknown> = Promise.resolve();

const START = new THREE.Vector3(12, 10, 12).normalize();

function vorm(e: ModelElement): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(e.posities, 3));
  g.setIndex(new THREE.BufferAttribute(e.indices, 1));
  g.computeVertexNormals();
  return g;
}

function teken(modellen: readonly PlekModel[], ids: ReadonlySet<string>, breedte: number, hoogte: number, schaal: number): string {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  const vormen: THREE.BufferGeometry[] = [];
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--oa-accent").trim() || "#d97706";
  const grijs = new THREE.MeshStandardMaterial({ color: "#c9c9c6", roughness: 0.8, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
  const kleur = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5, side: THREE.DoubleSide });
  const lijn = new THREE.LineBasicMaterial({ color: "#8a8a86", transparent: true, opacity: 0.6 });
  const lijnKleur = new THREE.LineBasicMaterial({ color: "#3a2a10" });
  try {
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(breedte * schaal), Math.round(hoogte * schaal), false);
    renderer.setClearColor("#ffffff", 1);
    const wereld = new THREE.Scene();
    wereld.add(new THREE.AmbientLight(0xffffff, 0.75));
    const zon = new THREE.DirectionalLight(0xffffff, 0.8);
    zon.position.set(10, 15, 10);
    wereld.add(zon);
    // Het model heeft z omhoog, het beeld y.
    const inhoud = new THREE.Group();
    inhoud.rotation.x = -Math.PI / 2;
    wereld.add(inhoud);
    const driehoeken = modellen.reduce((n, m) => n + m.model.elementen.reduce((k, e) => k + e.indices.length / 3, 0), 0);
    for (const { model } of modellen) {
      for (const e of model.elementen) {
        const g = vorm(e);
        vormen.push(g);
        const gekozen = ids.has(e.id);
        const mesh = new THREE.Mesh(g, gekozen ? kleur : grijs);
        mesh.renderOrder = gekozen ? 2 : 1;
        if (gekozen || driehoeken <= 400_000) {
          const randen = new THREE.EdgesGeometry(g, 30);
          vormen.push(randen);
          mesh.add(new THREE.LineSegments(randen, gekozen ? lijnKleur : lijn));
        }
        inhoud.add(mesh);
      }
    }
    inhoud.updateMatrixWorld(true);
    const bol = new THREE.Box3().setFromObject(inhoud).getBoundingSphere(new THREE.Sphere());
    const camera = new THREE.PerspectiveCamera(35, breedte / hoogte, 0.1, 1000);
    const halveHoek = THREE.MathUtils.degToRad(camera.fov / 2);
    const afstand = (bol.radius / Math.sin(Math.min(halveHoek, Math.atan(Math.tan(halveHoek) * camera.aspect)))) * 1.02;
    camera.position.copy(bol.center).addScaledVector(START, afstand);
    camera.near = Math.max(afstand / 500, 0.01);
    camera.far = afstand * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(bol.center);
    renderer.render(wereld, camera);
    return renderer.domElement.toDataURL("image/png");
  } finally {
    for (const g of vormen) g.dispose();
    for (const m of [grijs, kleur, lijn, lijnKleur]) m.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}

/**
 * Het plekbeeld als PNG (data-URL). `breedte` × `hoogte` in CSS-pixels, getekend op
 * `schaal` maal die maat zodat het op papier scherp blijft. Hetzelfde beeld wordt niet
 * twee keer getekend.
 */
export function plekbeeld(modellen: readonly PlekModel[], ids: readonly string[], breedte: number, hoogte: number, schaal = 2.5): Promise<string> {
  const sleutel = `${modellen.map((m) => m.hash).join(" ")}|${[...ids].sort().join(" ")}|${breedte}x${hoogte}`;
  const klaar = beelden.get(sleutel);
  if (klaar) return Promise.resolve(klaar);
  const taak = rij.then(() => {
    const url = beelden.get(sleutel) ?? teken(modellen, new Set(ids), breedte, hoogte, schaal);
    beelden.set(sleutel, url);
    while (beelden.size > BEWAARD) beelden.delete(beelden.keys().next().value!);
    return url;
  });
  rij = taak.catch(() => undefined);
  return taak;
}
