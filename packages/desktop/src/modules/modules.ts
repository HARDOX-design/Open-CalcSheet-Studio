/**
 * De modules: welk lint er bij een rekenblad hoort. Een blad noemt zijn module met
 * `@module naam` (rapporttemplates zetten dat er zelf bij); een blad met `@style specification`
 * is een bestek. Een module is hier alleen een lijst: de groepen met fragmenten rekentaal die
 * het lint invoegt. De groepen Gegevens en Uitvoer heeft elke module (ModuleLaag.tsx).
 */
export interface ModuleFragment { id: string; nl: string; en: string; icoon: string; sprite?: "standard"; tekst: string }
export interface ModuleGroep { nl: string; en: string; knoppen: ModuleFragment[] }
export interface Module { nl: string; en: string; groepen: ModuleGroep[] }

const f = (id: string, nl: string, en: string, icoon: string, tekst: string, sprite?: "standard"): ModuleFragment => ({ id, nl, en, icoon, tekst, sprite });
const tabel = (id: string, nl: string, en: string, kop: string[]) =>
  f(id, nl, en, "data.table", [`'| ${kop.join(" | ")} |`, `'|${kop.map(() => "---").join("|")}|`, `'| ⟨…⟩ |${" … |".repeat(kop.length - 1)}`].join("\n"), "standard");
const opzet: ModuleGroep = { nl: "Opzet", en: "Structure", knoppen: [
  f("h", "Hoofdstuk", "Chapter", "file.new", "# ⟨Hoofdstuk⟩"),
  f("p", "Paragraaf", "Section", "report.check-block", "## ⟨Paragraaf⟩"),
  f("t", "Tekst", "Text", "file.save", "'⟨tekst⟩"),
] };
const rapport = (nl: string, en: string, ...knoppen: ModuleFragment[]): Module => ({ nl, en, groepen: [opzet, { nl: "Invoegen", en: "Insert", knoppen }] });
const bron = tabel("bron", "Bronnen", "Sources", ["Bron", "Datum", "Gebruikt voor"]);
const actie = tabel("actie", "Acties", "Actions", ["Actie", "Wie", "Wanneer"]);
const voor = f("voor", "Vooraanzicht", "Front view", "view.orbit", 'image("model_front"; 165)', "standard");
const boven = f("boven", "Bovenaanzicht", "Top view", "view.fit", 'image("model_top"; 165)', "standard");

export const MODULES: Record<string, Module> = {
  bestek: { nl: "Bestek", en: "Specification", groepen: [
    { nl: "Opbouw", en: "Structure", knoppen: [
      f("hoofdstuk", "Hoofdstuk", "Chapter", "file.new", "# 22 ⟨HOOFDSTUK⟩"),
      f("paragraaf", "Paragraaf", "Section", "report.check-block", "## 22.31 ⟨PARAGRAAF⟩"),
      f("post", "Post", "Item", "data.apply", "@article 22.31.10-a ⟨POST⟩\n#### 0. UITVOERING\n'Kenmerk: waarde.\n##### .01 PLAATS IN HET WERK\n'Zoals aangegeven op de tekeningen.\n@end"),
      f("bepaling", "Bepaling", "Clause", "report.validate", "@article 22.00.20 EISEN EN UITVOERING: ALGEMEEN\n#### 01. ⟨BEPALING⟩\n'Tekst.\n@end"),
    ] },
    { nl: "Invoegen", en: "Insert", knoppen: [
      f("plaats", "Plaats (.01)", "Location (.01)", "measure.distance", "##### .01 ⟨PLAATS IN HET WERK⟩\n'Zoals aangegeven op de tekeningen.", "standard"),
      tabel("staat", "Staat", "Schedule", ["Onderdeel", "Omschrijving", "Aantal"]),
    ] },
  ] },
  plan: rapport("Plan", "Plan", tabel("risico", "Risico's", "Risks", ["Risico", "Maatregel", "Wie"]), actie, tabel("contact", "Contacten", "Contacts", ["Rol", "Naam", "Telefoon"]), boven, voor),
  onderzoek: rapport("Onderzoek", "Survey", tabel("uitkomst", "Uitkomst", "Result", ["Onderdeel", "Uitkomst", "Advies"]), bron, actie, boven),
  stikstof: rapport("Stikstof", "Nitrogen", tabel("materieel", "Materieel", "Equipment", ["Materieel", "Vermogen kW", "Uren", "NOx kg"]), tabel("verkeer", "Verkeer", "Traffic", ["Voertuig", "Aantal", "NOx kg"]), bron),
  bouwfysica: rapport("Energie", "Energy", tabel("schil", "Schil", "Envelope", ["Onderdeel", "Opbouw", "Rc / U"]), tabel("installatie", "Installaties", "Systems", ["Installatie", "Type", "Rendement"]), voor),
  bbl: rapport("Bbl-toets", "Building code", tabel("toets", "Toetsing", "Check", ["Artikel", "Eis", "Ontwerp", "Oordeel"]), boven),
  pve: rapport("Programma van eisen", "Brief", tabel("ruimten", "Ruimten", "Rooms", ["Ruimte", "Aantal", "m²", "Eisen"]), tabel("eisen", "Eisen", "Requirements", ["Nr", "Eis", "Bron"])),
  balans: rapport("Balans", "Balance", tabel("balans", "Balans", "Balance", ["Post", "Aantal", "Norm", "Totaal"]), bron, boven),
  kosten: rapport("Kosten", "Cost", f("kosten", "Kostenblok", "Cost block", "calc.quantities-visible", '@kosten K "⟨Raming⟩"\n@end'), tabel("uitgangspunt", "Uitgangspunten", "Assumptions", ["Uitgangspunt", "Waarde", "Bron"])),
  oplevering: rapport("Opleverdossier", "Handover file", tabel("stukken", "Stukken", "Documents", ["Nr", "Document", "Status"]), tabel("garantie", "Garanties", "Warranties", ["Onderdeel", "Termijn", "Wie"]), actie),
};

const VAN_TEMPLATE: [RegExp, string][] = [
  [/^(bestek|technische-omschrijving)/, "bestek"], [/^(vg-plan|blvc-plan|uitvoering)/, "plan"], [/^stikstof/, "stikstof"], [/^beng/, "bouwfysica"],
  [/^(bbl|bouwaanvraag)/, "bbl"], [/^pve/, "pve"], [/^(grondbalans|parkeerbalans|oppervlakte|hemelwater|stellplatz)/, "balans"], [/^(kosten|haalbaarheid)/, "kosten"], [/^oplever/, "oplevering"],
  [/^(archeologie|bodem|ecologie|oo|omgevingstoets|water|veiligheid)/, "onderzoek"],
];

/** De rekentekst van een rapporttemplate met zijn module erbij. */
export function metModule(bron: string, templateId: string): string {
  if (/^@(module|style)\b/m.test(bron)) return bron;
  const m = VAN_TEMPLATE.find(([re]) => re.test(templateId))?.[1];
  return m ? `@module ${m}\n${bron}` : bron;
}

/** De module van een blad; null als het er geen heeft. */
export function moduleVan(bron: string): string | null {
  if (/^@style\s+specification\s*$/m.test(bron)) return "bestek";
  const m = /^@module\s+([a-z][a-z-]*)\s*$/m.exec(bron)?.[1];
  return m && m in MODULES ? m : null;
}
