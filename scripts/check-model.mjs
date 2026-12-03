/**
 * Controle van de 3D-modellen van een project (packages/desktop/src/store/modellen.ts) en
 * van het lezen van een modelbestand (packages/desktop/src/model/ifcLezen.ts).
 *
 * Het proefmodel is scripts/fixtures/model/proef.ifc, met de hand geschreven, in mm:
 *   • kolom K1 300 × 300, hoog 3000, hart op (2000, 1000), op de begane grond;
 *   • ligger L1 200 × 400, lang 4000, vanaf (2000, 1000) in de x-richting, hart op 3000,
 *     op de verdieping;
 *   • een stramien met een eigen plaatsing op x = 1000: A op x = 2000, B op x = 6000,
 *     1 op y = 1000, 2 op y = 5000.
 * De verwachte waarden hieronder volgen daar met de hand uit, in meters.
 *
 * Toetst:
 *   • het model in het project: de ids, het soort bestand, en wat er van een kapotte lijst
 *     overblijft;
 *   • het lezen van een `.ifc`: de elementen op hun plek in meters met z omhoog, hun naam,
 *     klasse en bouwlaag, de peilen, het stramien met zijn plaatsing; en van een `.ifcx`;
 *   • de store: koppelen, aan en uit, opnieuw gelezen, verwijderen, ongedaan maken; een
 *     model is van het project en blijft bij een ander rapport; een nieuw project heeft er
 *     geen;
 *   • het bestand: zonder modellen niets extra's; met modellen komen ze terug zoals ze
 *     waren, en tellen ze niet als gegevens van een ander programma;
 *   • de rekendienst: laden en weer opslaan houdt de modellen;
 *   • de vertalingen en de documentatie.
 *
 * Draaien:  node scripts/check-model.mjs
 */
import { readFileSync } from "node:fs";
import { IfcAPI } from "web-ifc";
import { leesModellen, modelSoort, modellenVoorOpslag, nieuweModelId } from "../packages/desktop/src/store/modellen.ts";
import { leesIfcModel, leesIfcxModel, modelGrenzen } from "../packages/desktop/src/model/ifcLezen.ts";
import { elementMaten, inEenheid } from "../packages/desktop/src/model/elementMaten.ts";
import { bouwProjectBestand, leesProjectBestand, PROJECT_FORMAAT_VERSIE } from "../packages/desktop/src/store/projectBestand.ts";
import { maakGeheugenProject } from "../packages/desktop/src/mcp/dienst/geheugen.ts";

let fouten = 0;
const meld = (ok, wat, detail = "") => {
  if (!ok) fouten++;
  console.log(`  ${ok ? "OK  " : "FOUT"} ${wat}${ok || !detail ? "" : "  -> " + detail}`);
};
const gelijk = (wat, kreeg, verwacht) => meld(JSON.stringify(kreeg) === JSON.stringify(verwacht), wat, `${JSON.stringify(kreeg)} in plaats van ${JSON.stringify(verwacht)}`);
const lees = (pad) => readFileSync(new URL(`../${pad}`, import.meta.url), "utf8");
const bytes = (pad) => new Uint8Array(readFileSync(new URL(`../${pad}`, import.meta.url)));
const mm = (n) => Math.round(n * 1000) / 1000;
/** Dezelfde velden met dezelfde waarden; de volgorde van de velden telt niet. */
const opVolgorde = (x) => JSON.parse(JSON.stringify(x, (_k, w) => (w && typeof w === "object" && !Array.isArray(w) ? Object.fromEntries(Object.entries(w).sort(([a], [b]) => a.localeCompare(b))) : w)));

console.log("Het model in het project");
gelijk("het eerste vrije id", [nieuweModelId([]), nieuweModelId(["m1"]), nieuweModelId(["m1", "m3"])], ["m1", "m2", "m4"]);
gelijk("het soort bestand volgt uit de naam", [modelSoort("C:\\werk\\Gebouw.IFC"), modelSoort("gebouw.ifcx"), modelSoort("gebouw.dwg"), modelSoort("ifc")], ["ifc", "ifcx", null, null].map((x) => x ?? undefined));
const MODEL = {
  id: "m1", naam: "Constructie", soort: "ifc", pad: "C:\\werk\\2685\\model\\constructie.ifc", relatief: "model/constructie.ifc",
  zichtbaar: true, gelezenOp: "2026-12-03T08:00:00.000Z", hash: "0123abcd-ddc",
  peilen: [{ naam: "Begane grond", peil: 0 }, { naam: "Verdieping 1", peil: 3 }],
  stramien: [{ naam: "A", van: [2, -1], naar: [2, 6] }],
};
gelijk("een goed model komt ongewijzigd terug", opVolgorde(leesModellen([MODEL])), opVolgorde([MODEL]));
gelijk("wat onbruikbaar is valt weg: geen lijst, een dubbel id, geen pad, geen modelbestand, een vreemd id",
  [leesModellen({ m1: MODEL }).length, leesModellen([MODEL, MODEL]).length, leesModellen([{ ...MODEL, pad: "" }]).length, leesModellen([{ id: "m1", pad: "tekening.dwg" }]).length, leesModellen([{ ...MODEL, id: "x" }]).length],
  [0, 1, 0, 0, 0]);
gelijk("wat ontbreekt krijgt een waarde: de naam uit het pad, in beeld, geen peilen",
  leesModellen([{ id: "m2", pad: "C:\\werk\\gebouw.ifcx", peilen: [{ naam: "x" }, { naam: "ok", peil: 1.5 }], stramien: [{ naam: "A", van: [0], naar: [1, 1] }] }]),
  [{ id: "m2", naam: "gebouw.ifcx", soort: "ifcx", pad: "C:\\werk\\gebouw.ifcx", zichtbaar: true, gelezenOp: "", hash: "", peilen: [{ naam: "ok", peil: 1.5 }], stramien: [] }]);
gelijk("zonder modellen komt er niets in het bestand", [modellenVoorOpslag([]), modellenVoorOpslag([MODEL])?.length], [undefined, 1]);

console.log("\nEen .ifc lezen");
const api = new IfcAPI();
await api.Init();
const gelezen = leesIfcModel(api, bytes("scripts/fixtures/model/proef.ifc"));
gelijk("twee elementen, met hun GlobalId, naam, klasse en bouwlaag",
  gelezen.elementen.map((e) => [e.id, e.naam, e.klasse, e.bouwlaag]),
  [["0PROEF000000000000KOL1", "Kolom K1", "IfcColumn", "Begane grond"], ["0PROEF000000000000LIG1", "Ligger L1", "IfcBeam", "Verdieping 1"]]);
const doos = (e) => {
  const g = modelGrenzen([e]);
  return [g.min.map(mm), g.max.map(mm)];
};
// Kolom: hart (2,000; 1,000), 0,300 breed, van 0 tot 3,000.
gelijk("de kolom staat op zijn plek, in meters, z omhoog", doos(gelezen.elementen[0]), [[1.85, 0.85, 0], [2.15, 1.15, 3]]);
// Ligger: van x = 2,000 tot 6,000, 0,200 breed om y = 1,000, 0,400 hoog om z = 3,000.
gelijk("de ligger ook: gedraaid in zijn plaatsing en op het peil van zijn bouwlaag", doos(gelezen.elementen[1]), [[2, 0.9, 2.8], [6, 1.1, 3.2]]);

console.log("\nDe maten van een element");
const rond = (m) => m && Object.fromEntries(Object.entries(m).map(([k, v]) => [k, mm(v)]));
// Kolom 0,300 × 0,300, hoog 3,000: de lengte is de hoogte van de kolom; volume 0,27 m³.
gelijk("de kolom: lengte langs de as, de doorsnede dwars erop, onder- en bovenkant, volume",
  rond(elementMaten(gelezen.elementen[0])), { lengte: 3, breedte: 0.3, hoogte: 0.3, onderkant: 0, bovenkant: 3, volume: 0.27 });
// Ligger 4,000 lang, 0,200 breed, 0,400 hoog: volume 0,32 m³.
gelijk("de ligger: de breedte ligt horizontaal, de hoogte staat verticaal",
  rond(elementMaten(gelezen.elementen[1])), { lengte: 4, breedte: 0.2, hoogte: 0.4, onderkant: 2.8, bovenkant: 3.2, volume: 0.32 });
// Dezelfde ligger 30° gedraaid om de verticale as: de omhullende doos wordt groter, de maten blijven.
{
  const e = gelezen.elementen[1];
  const [c, s] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  const p = new Float32Array(e.posities.length);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = c * e.posities[i] - s * e.posities[i + 1];
    p[i + 1] = s * e.posities[i] + c * e.posities[i + 1];
    p[i + 2] = e.posities[i + 2];
  }
  const m = elementMaten({ posities: p, indices: e.indices });
  gelijk("een schuine ligger houdt zijn eigen lengte, breedte en hoogte", [m.lengte, m.breedte, m.hoogte, m.volume].map(mm), [4, 0.2, 0.4, 0.32]);
}
gelijk("een lengte in de eenheid van het invoerveld; een andere eenheid niet", [inEenheid(3.0000001, "mm"), inEenheid(0.2, "cm"), inEenheid(4, "m"), inEenheid(1, "kN")], [3000, 20, 4, null]);
gelijk("een balk heeft twaalf driehoeken", gelezen.elementen.map((e) => e.indices.length / 3), [12, 12]);
gelijk("de peilen, van mm naar m, van laag naar hoog", gelezen.peilen, [{ naam: "Begane grond", peil: 0 }, { naam: "Verdieping 1", peil: 3 }]);
// Het stramien is 1,000 in x geplaatst: A staat op 1,000 + 1,000, B op 1,000 + 5,000.
gelijk("het stramien, met de plaatsing van het raster erbij", gelezen.stramien, [
  { naam: "A", van: [2, -1], naar: [2, 6] }, { naam: "B", van: [6, -1], naar: [6, 6] },
  { naam: "1", van: [1, 1], naar: [7, 1] }, { naam: "2", van: [1, 5], naar: [7, 5] },
]);
gelijk("niets te melden", gelezen.meldingen, []);
gelijk("de grenzen van het hele model", (() => { const g = modelGrenzen(gelezen.elementen); return [g.min.map(mm), g.max.map(mm)]; })(), [[1.85, 0.85, 0], [6, 1.15, 3.2]]);
{
  let leeg;
  try {
    leeg = leesIfcModel(api, new TextEncoder().encode("dit is geen ifc"));
  } catch (err) {
    leeg = { elementen: [], meldingen: [String(err)] };
  }
  meld(leeg.elementen.length === 0 && leeg.meldingen.length > 0, "een bestand dat geen IFC is geeft geen elementen en een melding", JSON.stringify(leeg.meldingen));
  gelijk("en daarna leest de lezer weer gewoon", leesIfcModel(api, bytes("scripts/fixtures/model/proef.ifc")).elementen.length, 2);
}

console.log("\nEen .ifcx lezen");
{
  const x = leesIfcxModel(bytes("scripts/fixtures/palenplan-proef.ifcx"));
  gelijk("de elementen met een vorm: hun aantal en het eerste", [x.elementen.length, x.elementen[0].naam, x.elementen[0].klasse, x.elementen[0].indices.length / 3], [11, "Poer P1", "IfcFooting", 12]);
  meld(x.elementen.every((e) => e.posities.length % 3 === 0 && Math.max(...e.indices) < e.posities.length / 3), "elke driehoek wijst naar bestaande punten");
  gelijk("een IFCX-document heeft hier geen peilen of stramien", [x.peilen, x.stramien], [[], []]);
  gelijk("geen JSON: geen elementen en een melding", [leesIfcxModel(new TextEncoder().encode("{")).elementen.length, leesIfcxModel(new TextEncoder().encode("{")).meldingen.length], [0, 1]);
}

console.log("\nDe store");
const { laadRapportAfdruk } = await import("./lib/rapport-html.mjs");
const m = await laadRapportAfdruk();
const st = () => m.useProjectStore.getState();
st().laadProject({ projectNaam: "Proef", gegevens: { project_nummer: "2685" }, exemplaren: [] });
gelijk("een project begint zonder modellen", [st().modellen, st().dirty], [[], false]);
const { id: _weg, ...zonderId } = MODEL;
const m1 = st().voegModelToe({ ...zonderId, peilen: [], stramien: [] });
gelijk("een model koppelen: het krijgt een id en het project is gewijzigd", [m1, st().modellen.length, st().dirty], ["m1", 1, true]);
st().markeerOpgeslagen("proef.ifccalculation");
st().werkModelBij(m1, { gelezenOp: "2026-12-03T09:00:00.000Z" });
gelijk("opnieuw gelezen zonder verschil: geen wijziging van het project", [st().dirty, st().modellen[0].gelezenOp], [false, "2026-12-03T09:00:00.000Z"]);
st().werkModelBij(m1, { hash: "nieuw-1", peilen: gelezen.peilen, stramien: gelezen.stramien });
gelijk("opnieuw gelezen met een andere inhoud: de peilen en het stramien komen in het project", [st().dirty, st().modellen[0].peilen.length, st().modellen[0].stramien.length], [true, 2, 4]);
const stappen = st().verleden.length;
st().wijzigModel(m1, { zichtbaar: true });
gelijk("aanzetten wat al aan staat is geen stap", st().verleden.length, stappen);
st().wijzigModel(m1, { zichtbaar: false });
gelijk("uitzetten wel", [st().modellen[0].zichtbaar, st().verleden.length], [false, stappen + 1]);
st().ongedaan();
gelijk("en dat gaat ongedaan", st().modellen[0].zichtbaar, true);
const m2 = st().voegModelToe({ ...zonderId, naam: "Installaties", pad: "installaties.ifcx", soort: "ifcx", relatief: undefined });
gelijk("een tweede model", [m2, st().modellen.map((x) => x.naam)], ["m2", ["Constructie", "Installaties"]]);
st().voegRapportToe("Fundering");
gelijk("een model is van het project: bij een ander rapport staat het er nog", [st().rapportId, st().modellen.length], ["r2", 2]);
st().verwijderModel(m1);
gelijk("een model uit het project halen", st().modellen.map((x) => x.id), ["m2"]);
gelijk("het volgende model krijgt geen id dat nog in gebruik is", nieuweModelId(st().modellen.map((x) => x.id)), "m3");
st().ongedaan();
gelijk("verwijderen gaat ongedaan", st().modellen.map((x) => x.id), ["m1", "m2"]);
st().verwijderModel("m9");
gelijk("een model dat er niet is: niets", st().modellen.length, 2);

console.log("\nHet bestand");
const payloadVan = (s) => ({
  versie: PROJECT_FORMAAT_VERSIE, id: s.projectId, naam: s.projectNaam, gegevens: s.gegevens,
  exemplaren: s.exemplaren, rapport: s.rapport, modellen: s.modellen,
});
const tekst = bouwProjectBestand(payloadVan(st()), null);
const project = JSON.parse(tekst).data.find((k) => k.attributes?.["ocss::project"]).attributes["ocss::project"];
gelijk("de modellen staan bij het project", project.modellen.map((x) => [x.id, x.naam, x.soort]), [["m1", "Constructie", "ifc"], ["m2", "Installaties", "ifcx"]]);
meld(!tekst.includes("posities") && tekst.length < 60000, "zonder geometrie: het bestand blijft klein", String(tekst.length));
const terug = leesProjectBestand(tekst, "proef");
gelijk("lezen geeft dezelfde modellen terug", opVolgorde(terug.modellen), opVolgorde(st().modellen));
meld(terug.vreemd === undefined, "ze tellen niet als gegevens van een ander programma", JSON.stringify(terug.vreemd)?.slice(0, 200));
st().laadProject(terug);
gelijk("een geopend project heeft zijn modellen", [st().modellen.map((x) => x.id), st().modellen[0].stramien.length, st().dirty], [["m1", "m2"], 4, false]);
{
  const zonder = bouwProjectBestand({ ...payloadVan(st()), modellen: [] }, null);
  meld(!("modellen" in JSON.parse(zonder).data.find((k) => k.attributes?.["ocss::project"]).attributes["ocss::project"]), "een project zonder modellen schrijft niets extra's");
  gelijk("en leest er ook geen", leesProjectBestand(zonder, "proef").modellen, undefined);
  const kapot = JSON.parse(tekst);
  kapot.data.find((k) => k.attributes?.["ocss::project"]).attributes["ocss::project"].modellen = [{ id: "m1" }, project.modellen[1]];
  gelijk("een kapot model valt weg, het andere blijft", leesProjectBestand(JSON.stringify(kapot), "proef").modellen?.map((x) => x.id), ["m2"]);
}

console.log("\nDe rekendienst");
{
  const dienst = maakGeheugenProject({ taal: "nl" });
  dienst.laad(tekst, "proef");
  const p = JSON.parse(dienst.inhoud()).data.find((k) => k.attributes?.["ocss::project"]).attributes["ocss::project"];
  gelijk("laden en opslaan houdt de modellen", p.modellen?.map((x) => [x.id, x.peilen.length]), [["m1", 2], ["m2", 2]]);
}

console.log("\nEen nieuw project");
st().nieuwProject();
gelijk("heeft geen modellen", st().modellen, []);

console.log("\nDe vertalingen en de documentatie");
const SLEUTELS = ["browser", "browserUitleg", "modellen", "koppelen", "koppelenUitleg", "kies", "filter", "geenModel", "leeg", "leegUitleg", "nietsInBeeld", "laden",
  "geenBron", "geenBronBrowser", "fout", "kiesBestand", "verwijderen", "verwijderenVraag", "weergave", "stramien", "peilen", "bouwlagen", "zonderBouwlaag", "categorieen",
  "eigenschappen", "geenKeuze", "naam", "soort", "bouwlaag", "inModel", "kenmerk", "bladen", "geenBladen", "koppelBlad", "openBlad", "ontkoppel",
  "kleurBladen", "overnemen", "geenVelden", "naarBlad", "welkeMaat", "naarVeld", "neemOver", "nuWaarde", "geenWebgl"];
const MATEN = ["lengte", "breedte", "hoogte", "onderkant", "bovenkant", "volume"];
// De teksten van de kubus rechtsboven, en de namen van de categorieën.
const KUBUS = ["top", "bottom", "front", "back", "left", "right", "home", "hint"];
const klassen = Object.keys(JSON.parse(lees("packages/desktop/src/i18n/locales/nl/werkruimte.json")).model?.klasse ?? {});
for (const taal of ["nl", "en", "lt"]) {
  const blok = JSON.parse(lees(`packages/desktop/src/i18n/locales/${taal}/werkruimte.json`)).model ?? {};
  meld(SLEUTELS.every((k) => typeof blok[k] === "string" && blok[k]) && Object.keys(blok).length === SLEUTELS.length + 3, `de teksten in ${taal}`, SLEUTELS.filter((k) => !blok[k]).join());
  gelijk(`de namen van de maten in ${taal}`, Object.keys(blok.maat ?? {}), MATEN);
  gelijk(`de teksten van de kubus in ${taal}`, Object.keys(blok.kubus ?? {}), KUBUS);
  gelijk(`de categorieën in ${taal}`, Object.keys(blok.klasse ?? {}), klassen);
}
const paneel = lees("packages/desktop/src/components/model/ModelPaneel.tsx");
gelijk("elke tekst van het scherm bestaat", [...paneel.matchAll(/"model\.([A-Za-z]+)"/g)].map((x) => x[1]).filter((k) => !SLEUTELS.includes(k)), []);
meld(lees("docs/projectmodel.md").includes("## 3D-modellen van het project"), "het scherm Model staat in de documentatie");
meld(lees("docs/CHANGELOG.md").includes("IFC-model koppelen"), "de wijziging staat in het logboek");

// ── Een blad bij een element, en het plekbeeld op papier ─────────────────────
meld(/zetElementen\(blad\.id/.test(paneel), "het scherm Model koppelt een blad via elementen op het blad");
meld(lees("packages/desktop/src/components/calc/PrintBlad.tsx").includes("<Plekbeeld ex={ex} />"), "een blad op papier heeft zijn plekbeeld");
const plek = lees("packages/desktop/src/components/model/Plekbeeld.tsx");
meld(plek.includes("data-afdruk-laadt") && !/from "three"|from "\.\.\/\.\.\/model\/plekbeeld";\s*$/m.test(plek.replace(/import type[^\n]*\n/g, "")), "het plekbeeld houdt het afdrukken tegen zolang het laadt, en laadt three.js pas als het nodig is");
for (const taal of ["nl", "en", "lt"]) {
  const afdruk = JSON.parse(lees(`packages/desktop/src/i18n/locales/${taal}/beelden.json`)).afdruk ?? {};
  meld(["plek", "plekAlt", "plekMeer"].every((k) => typeof afdruk[k] === "string" && afdruk[k]), `de teksten van het plekbeeld in ${taal}`);
}
meld(lees("docs/projectmodel.md").includes("### Een blad bij een element"), "koppelen en het plekbeeld staan in de documentatie");
meld(/zetWaarde\(neemBlad\.id/.test(paneel) && lees("docs/projectmodel.md").includes("### Een maat uit het model als invoer"), "een maat overnemen zet de invoer van het blad, en staat in de documentatie");

console.log(fouten ? `\n${fouten} fout(en)` : "\nAlles in orde");
process.exit(fouten ? 1 : 0);
