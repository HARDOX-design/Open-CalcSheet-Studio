/** Het lint van de module van het open blad (modules.ts) en het venster met de gegevens. */
import { useTranslation } from "react-i18next";
import { bouwBestekIfcx, leesBestekIfcx, leesNodes, leesObjecten } from "@ifc-calc/core";
import { useProjectStore } from "../store/projectStore";
import { useEditorViewStore } from "../store/editorViewStore";
import { useModuleLintVoor, type LintGroep } from "../store/moduleLint";
import { usePrintStore } from "../store/printStore";
import { vraagCode } from "../store/codeVerzoek";
import { actieveBron, artikelCatalogus, gekoppeld, leesModel, modelElementen, objectOpRegel, useObjectVenster } from "./artikelen";
import { bewaarBestek, BESTEK_EXTENSIES } from "./bestekBestand";
import { isOsf, naarOsf, uitOsf } from "./osf";
import { isSuf, leesBestandTekst, naarSuf, naarWindows1252, uitSuf } from "./suf";
import ObjectVenster from "./ObjectVenster";
import NodeAanvuller, { nodeOpties } from "./NodeAanvuller";
import { zetNodeBron } from "../components/calc/ifcCalcLanguage";

zetNodeBron(() => nodeOpties(document.documentElement.lang || "nl"));
import { voegIn } from "../components/ribbon/invoegen";
import { MODULES, moduleVan } from "./modules";
import { nodesNu, useGegevensVenster } from "./nodes";
import GegevensVenster from "./GegevensVenster";
import InvulplekVenster, { volgendeInvulplek } from "./Invulplek";

export default function ModuleLaag() {
  const id = useProjectStore((s) => s.activeId);
  const module = useProjectStore((s) => {
    const ex = s.exemplaren.find((e) => e.id === s.activeId);
    return ex ? moduleVan(ex.source) : null;
  });
  return (
    <>
      {module && <ModuleLint id={id} module={module} />}
      <NodeAanvuller />
      <GegevensVenster />
      <InvulplekVenster />
      <ObjectVenster />
    </>
  );
}

/** Het bestek als IFCX, met de gegevens waar het naar verwijst. */
export function bestekIfcxVan(id: string, taal: string): { naam: string; json: string } | null {
  const s = useProjectStore.getState();
  const ex = s.exemplaren.find((e) => e.id === id);
  if (!ex) return null;
  const project = s.gegevens.project_naam || s.projectNaam;
  return {
    naam: [s.gegevens.project_nummer, project, ex.naam].filter(Boolean).join(" "),
    json: JSON.stringify(bouwBestekIfcx({ naam: ex.naam, project, projectId: `${s.gegevens.project_nummer ?? ""}/${project}`, bron: ex.source, nodes: nodesNu(), taal, elementen: (k) => gekoppeld(k, modelElementen()) })),
  };
}

/** Kiest een bestekbestand; in de app met het venster van het systeem, anders met een bestandsveld. */
async function kiesBestekbestand(): Promise<{ naam: string; bytes: Uint8Array } | null> {
  if ("__TAURI_INTERNALS__" in window) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const { readFile } = await import("@tauri-apps/plugin-fs");
    const pad = await open({ multiple: false, directory: false, filters: [{ name: "Specification", extensions: [...BESTEK_EXTENSIES] }] });
    if (!pad || typeof pad !== "string") return null;
    return { naam: pad.split(/[\\/]/).pop() ?? pad, bytes: await readFile(pad) };
  }
  return new Promise((klaar) => {
    const kies = document.createElement("input");
    kies.type = "file";
    kies.accept = BESTEK_EXTENSIES.map((e) => `.${e}`).join(",");
    kies.onchange = async () => {
      const f = kies.files?.[0];
      klaar(f ? { naam: f.name, bytes: new Uint8Array(await f.arrayBuffer()) } : null);
    };
    kies.oncancel = () => klaar(null);
    kies.click();
  });
}

async function openIfcx(fout: string, gegevensNaam: string) {
  const bestand = await kiesBestekbestand();
  if (!bestand) return;
  try {
    const tekst = leesBestandTekst(bestand.bytes, bestand.naam);
    const osf = isOsf(tekst) ? uitOsf(tekst) : isSuf(tekst) ? uitSuf(tekst, (await artikelCatalogus()).koppen) : null;
    const b = osf ? { naam: bestand.naam.replace(/\.[^.]+$/, ""), bron: osf.bron, gegevens: "" } : leesBestekIfcx(JSON.parse(tekst));
    if (!b) throw new Error(fout);
    const s = useProjectStore.getState();
    // Een gegeven dat het project al heeft, blijft zoals het is.
    const nu = new Set(s.exemplaren.flatMap((e) => leesNodes(e.source).map((n) => n.naam)));
    const nieuw = leesNodes(b.gegevens).some((n) => !nu.has(n.naam));
    if (nieuw) s.voegToe("leeg", gegevensNaam, b.gegevens.split(/\n\n(?=@node)/).filter((x) => !nu.has(leesNodes(x)[0]?.naam)).join("\n\n"));
    useProjectStore.getState().voegToe("leeg", b.naam, b.bron);
  } catch (err) {
    window.alert(err instanceof SyntaxError ? fout : (err as Error).message || fout);
  }
}

/** Het bestek opslaan: als eigen bestekbestand, als IFCX of als OSF; de extensie kies je in het venster. */
async function bewaar(id: string, taal: string) {
  await leesModel().catch(() => undefined);
  const x = bestekIfcxVan(id, taal);
  const s = useProjectStore.getState();
  const ex = s.exemplaren.find((e) => e.id === id);
  if (!x || !ex) return;
  const project = s.gegevens.project_naam || s.projectNaam;
  await bewaarBestek(x.naam, (extensie) => extensie === "s01"
    ? naarWindows1252(naarSuf(ex.source, nodesNu(), { naam: project, nummer: s.gegevens.project_nummer ?? "", auteur: s.rapport.bureau?.naam ?? "" }, taal))
    : extensie === "osf"
    ? naarOsf(ex.source, nodesNu(), { naam: project, nummer: s.gegevens.project_nummer ?? "", opdrachtgever: s.gegevens.opdrachtgever ?? "", auteur: s.rapport.bureau?.naam ?? "" }, taal)
    : JSON.stringify(JSON.parse(x.json), null, 2));
}

/** Een klik op de code van een artikel in de uitwerking: het venster van dat artikel. */
export function klikOpArtikel(doel: EventTarget | null): boolean {
  const code = doel instanceof Element ? doel.closest(".calc-kopcode")?.textContent?.trim() : null;
  const bron = code && actieveBron()?.source;
  if (!bron || !leesObjecten(bron).some((o) => o.code === code)) return false;
  useObjectVenster.getState().toon(code);
  return true;
}

function ModuleLint({ id, module }: { id: string; module: string }) {
  const { i18n } = useTranslation();
  const nl = i18n.language.startsWith("nl");
  const m = MODULES[module];
  const toon = useGegevensVenster((s) => s.toon);
  const invoegen = (tekst: string) => {
    const view = useEditorViewStore.getState().view;
    if (view) voegIn(view, { tekst, regel: true } as Parameters<typeof voegIn>[1]);
    else vraagCode();
  };
  const groepen: LintGroep[] = [
    { label: nl ? "Gegevens" : "Data", knoppen: [
      { id: "gegevens", label: nl ? "Gegevens" : "Data", icoon: "project.properties", sprite: "standard", doe: () => toon() },
      { id: "open", label: nl ? "Nog invullen" : "To fill in", icoon: "status.warning", sprite: "standard", doe: () => { if (!volgendeInvulplek()) toon("", true); } },
      { id: "node", label: nl ? "Nieuw gegeven" : "New data node", icoon: "file.new", doe: () => invoegen('@node ⟨Naam⟩ "Omschrijving" : IfcLabel\n  waarde = ?\n@end') },
    ] },
    ...(module === "bestek" ? [{ label: nl ? "Artikel" : "Article", knoppen: [
      { id: "artikel", label: nl ? "Nieuw artikel" : "New article", icoon: "file.new", doe: () => useObjectVenster.getState().toon() },
      { id: "artikel-nu", label: nl ? "Dit artikel" : "This article", titel: nl ? "Code en model van het artikel bij de cursor" : "Code and model link of the article at the cursor", icoon: "project.properties", sprite: "standard", doe: () => {
        const view = useEditorViewStore.getState().view;
        const bron = actieveBron()?.source ?? "";
        const o = view && objectOpRegel(bron, view.state.doc.lineAt(view.state.selection.main.head).number - 1);
        useObjectVenster.getState().toon(o ? o.code : "");
      } },
    ] } as LintGroep] : []),
    ...m.groepen.map((g): LintGroep => ({ label: nl ? g.nl : g.en, knoppen: g.knoppen.map((k) => ({ id: k.id, label: nl ? k.nl : k.en, icoon: k.icoon, sprite: k.sprite, doe: () => invoegen(k.tekst) })) })),
    ...(module === "bestek" ? [{ label: nl ? "Bestand" : "File", knoppen: [
      { id: "ifcx-op", label: nl ? "Bestek opslaan" : "Save specification", titel: "IFCX, .ifcspecification, OSF, SUF (.s01)", icoon: "file.export", doe: () => void bewaar(id, i18n.language) },
      { id: "ifcx-in", label: nl ? "Bestek openen" : "Open specification", titel: "IFCX, .ifcspecification, OSF, SUF (.s01)", icoon: "ifc.import", doe: () => void openIfcx(nl ? "Dit is geen bestek als IFCX, OSF of SUF." : "This is not a specification as IFCX, OSF or SUF.", nl ? "Gegevens" : "Data") },
    ] } as LintGroep] : []),
    { label: nl ? "Uitvoer" : "Output", knoppen: [
      { id: "voorbeeld", label: nl ? "Afdrukvoorbeeld" : "Print preview", icoon: "view.report-preview", sprite: "standard", doe: () => usePrintStore.getState().toonVoorbeeld([id], "bladen") },
    ] },
  ];
  useModuleLintVoor(id, nl ? m.nl : m.en, groepen);
  return null;
}
