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

  const k = (id: string, n: string, e: string, icoon: string, klein = true): LintKnop => ({ id, label: nl ? n : e, icoon, sprite: "standard", klein, doe: () => bimOpdracht(id) });
  useModuleLintVoor(MODEL_ID, nl ? "Model" : "Model", [
    { label: "Model", knoppen: [{ id: "koppelen", label: t("model.koppelen"), icoon: "ifc.import", doe: () => void koppelModel() }] },
    { label: "Camera", knoppen: [
      k("camera.fit", "Passend", "Fit", "view.fit", false), k("camera.iso", "Iso", "Iso", "view.orbit"), k("camera.top", "Boven", "Top", "view.orbit"), k("camera.front", "Voor", "Front", "view.orbit"),
      k("camera.right", "Rechts", "Right", "view.orbit"), k("camera.perspective", "Perspectief", "Perspective", "view.orbit"), k("camera.ortho", "Orthografisch", "Orthographic", "view.fit"),
    ] },
    { label: nl ? "Weergave" : "Display", knoppen: [
      k("view.solid", "Volledig", "Solid", "view.orbit"), k("view.wireframe", "Draadmodel", "Wireframe", "view.orbit"), k("view.edges", "Randen", "Edges", "view.orbit"),
      k("view.hidden", "Verborgen lijnen", "Hidden line", "view.orbit"), k("view.shadows", "Schaduw", "Shadows", "view.orbit"), k("view.grid", "Raster", "Grid", "view.orbit"),
    ] },
    { label: nl ? "Selectie" : "Selection", knoppen: [k("object.hide", "Verbergen", "Hide", "view.orbit"), k("object.isolate", "Isoleren", "Isolate", "view.orbit"), k("object.show-all", "Alles tonen", "Show all", "view.orbit")] },
    { label: nl ? "Doorsnede" : "Section", knoppen: [
      k("section.box", "Doorsnedebox", "Section box", "section.box", false), k("section.plane", "Doorsnedevlak", "Section plane", "section.box", false),
      k("section.flip", "Omdraaien", "Flip", "view.orbit"), k("section.selection", "Om selectie", "To selection", "view.fit"), k("section.reset", "Herstellen", "Reset", "view.reset-camera"),
    ] },
    { label: nl ? "Meten" : "Measure", knoppen: [k("measure.distance", "Afstand", "Distance", "measure.distance", false), k("measure.angle", "Hoek", "Angle", "measure.distance"), k("measure.area", "Oppervlakte", "Area", "measure.distance"), k("measure.clear", "Wissen", "Clear", "status.error")] },
    { label: nl ? "Panelen" : "Panels", knoppen: [k("view.left", "Verkenner", "Explorer", "panel.left"), k("view.right", "Eigenschappen", "Properties", "panel.right"), k("view.explode", "Uit elkaar", "Explode", "view.orbit")] },
  ]);
  return (
    <div ref={plek} className="bim-kern-plek">
      {stand === "laden" && <p className="model-melding">{nl ? "De 3D-kern start…" : "The 3D kernel is starting…"}</p>}
      {stand === "fout" && <p className="model-melding">{(nl ? "De 3D-kern start niet: " : "The 3D kernel does not start: ") + melding}</p>}
    </div>
  );
}
