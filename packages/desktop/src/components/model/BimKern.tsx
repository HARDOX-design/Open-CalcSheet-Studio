/** De 3D-kern van Open BIM Suite als tab van het scherm Model, met zijn eigen lint. */
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { MODEL_ID, useProjectStore } from "../../store/projectStore";
import { useModuleLintVoor, type LintKnop } from "../../store/moduleLint";
import { bimOpdracht, bimOpenModel, toonBimKern, useBimKern } from "../../model/bimKern";
import { koppelModel } from "../../model/modelLader";

export default function BimKern() {
  const { t, i18n } = useTranslation("werkruimte");
  const nl = i18n.language.startsWith("nl");
  const plek = useRef<HTMLDivElement>(null);
  const stand = useBimKern((s) => s.stand);
  const melding = useBimKern((s) => s.melding);
  const modellen = useProjectStore((s) => s.modellen);
  const ids = modellen.map((m) => `${m.id}:${m.hash}:${m.zichtbaar}`).join(" ");
  useEffect(() => (plek.current ? toonBimKern(plek.current) : undefined), []);
  useEffect(() => void bimOpenModel(), [ids, stand]);

  const k = (id: string, n: string, e: string, icoon: string, klein = true): LintKnop => ({ id, label: nl ? n : e, icoon: icoon.replace("rapport:", ""), sprite: icoon.startsWith("rapport:") ? "rapport" : "standard", klein, doe: () => bimOpdracht(id) });
  useModuleLintVoor(MODEL_ID, nl ? "Model" : "Model", [
    { label: "Model", knoppen: [{ id: "koppelen", label: t("model.koppelen"), icoon: "ifc.import", doe: () => void koppelModel() }] },
    // In de volgorde van het werk: kijken, hoe het eruitziet, welke elementen, doorsnijden, meten.
    { label: nl ? "Aanzicht" : "View", knoppen: [
      k("camera.fit", "Passend", "Fit", "view.fit", false), k("camera.iso", "Schuin", "Isometric", "rapport:view.isometric", false),
      k("camera.top", "Boven", "Top", "rapport:view.top"), k("camera.front", "Voor", "Front", "rapport:view.front"), k("camera.right", "Rechts", "Right", "rapport:view.right"),
      k("camera.perspective", "Perspectief", "Perspective", "rapport:camera.open"), k("camera.ortho", "Evenwijdig", "Parallel", "rapport:drawing.plan"),
    ] },
    { label: nl ? "Stijl" : "Style", knoppen: [
      k("view.solid", "Volledig", "Solid", "rapport:mesh.closed"), k("view.hidden", "Verborgen lijnen", "Hidden line", "rapport:mesh.faces"), k("view.wireframe", "Draadmodel", "Wireframe", "rapport:mesh.surface"),
    ] },
    { label: nl ? "Aan en uit" : "On and off", knoppen: [
      k("view.edges", "Randen", "Edges", "rapport:draw.polygon"), k("view.shadows", "Schaduw", "Shadows", "rapport:theme.light"), k("view.grid", "Raster", "Grid", "rapport:view.grid"),
    ] },
    { label: nl ? "Elementen" : "Elements", knoppen: [
      k("object.isolate", "Isoleren", "Isolate", "rapport:section.fit-selection", false),
      k("object.hide", "Verbergen", "Hide", "rapport:object.hide"), k("object.show-all", "Alles tonen", "Show all", "rapport:object.show"), k("view.explode", "Uit elkaar", "Explode", "rapport:object.layers"),
    ] },
    { label: nl ? "Doorsnede" : "Section", knoppen: [
      k("section.box", "Doorsnedebox", "Section box", "section.box", false), k("section.plane", "Doorsnedevlak", "Section plane", "rapport:section.plane-x", false),
      k("section.selection", "Om selectie", "To selection", "rapport:section.fit-selection"), k("section.flip", "Omdraaien", "Flip", "rapport:transform.mirror"), k("section.reset", "Doorsnede wissen", "Clear section", "rapport:section.reset-box"),
    ] },
    { label: nl ? "Meten" : "Measure", knoppen: [
      k("measure.distance", "Afstand", "Distance", "measure.distance", false),
      k("measure.angle", "Hoek", "Angle", "rapport:measure.angle"), k("measure.area", "Oppervlakte", "Area", "rapport:measure.area"), k("measure.clear", "Maten wissen", "Clear measures", "status.error"),
    ] },
    { label: nl ? "Panelen" : "Panels", knoppen: [k("view.left", "Verkenner", "Explorer", "panel.left"), k("view.right", "Eigenschappen", "Properties", "panel.right")] },
  ]);
  return (
    <div ref={plek} className="bim-kern-plek">
      {stand === "laden" && <p className="model-melding">{nl ? "De 3D-kern start…" : "The 3D kernel is starting…"}</p>}
      {stand === "fout" && <p className="model-melding">{(nl ? "De 3D-kern start niet: " : "The 3D kernel does not start: ") + melding}</p>}
    </div>
  );
}
