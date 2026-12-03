/**
 * Het scherm Model: de gekoppelde 3D-modellen van het project in de standaard 3D-weergave
 * (model/modelKijker.ts), met rechts een paneel in secties: de modellen, wat er in beeld
 * staat (stramien, peilen, bouwlagen, categorieën) en de eigenschappen van het element
 * dat je aanklikt. Bij een gekozen element staan ook de rekenbladen die erover gaan; daar
 * koppel je een blad aan het element (`elementen` op het blad).
 *
 * Wat een model in het project is: store/modellen.ts. Lezen en koppelen:
 * model/modelLader.ts. De weergave wordt pas geladen als dit scherm opent.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { useProjectStore } from "../../store/projectStore";
import type { ModelAs, ModelPeil } from "../../store/modellen";
import { isTauri, kiesBronOpnieuw, koppelModel, laadModellen, useModelStand } from "../../model/modelLader";
import type { Gekozen, ModelKijker } from "../../model/modelKijker";
import type { ViewCubeLabels } from "../../model/ViewCube";
import { bladSoortVan } from "../calc/bladSoorten";
import { isRapportBlad } from "../../rapport/inhoudVanBladen";
import { elementMaten, inEenheid, type ElementMaten } from "../../model/elementMaten";
import { leesBron } from "../../mcp/rekenen";
import { variantVelden } from "../calc/varianten/velden";
import Icoon from "../Icoon";
import "./ModelPaneel.css";

/** Elementen zonder bouwlaag in het model. */
const GEEN_LAAG = "";

/** Wat er in het beeld uit staat. Blijft staan als je naar een blad gaat en terugkomt; hoort niet bij het project. */
export const useModelBeeld = create<{
  lagenUit: Record<string, true>;
  soortenUit: Record<string, true>;
  stramien: boolean;
  peilen: boolean;
  /** Elementen waar een rekenblad over gaat, krijgen een eigen kleur. */
  bladen: boolean;
}>(() => ({ lagenUit: {}, soortenUit: {}, stramien: true, peilen: true, bladen: true }));

function wissel(veld: "lagenUit" | "soortenUit", naam: string, aan: boolean) {
  useModelBeeld.setState((s) => {
    const nu = { ...s[veld] };
    if (aan) delete nu[naam];
    else nu[naam] = true;
    return { [veld]: nu };
  });
}

/**
 * De categorie van een IFC-klasse: varianten van dezelfde soort vallen samen
 * (IfcWallStandardCase is een wand, IfcStairFlight hoort bij de trap).
 */
export function categorie(klasse: string): string {
  const k = klasse.replace(/(StandardCase|ElementedCase|Type)$/, "");
  if (k === "IfcStairFlight") return "IfcStair";
  if (k === "IfcRampFlight") return "IfcRamp";
  if (k === "IfcReinforcingMesh" || k === "IfcTendon") return "IfcReinforcingBar";
  return k;
}

/** Een inklapbare sectie van het paneel, zoals in de projectbrowser. */
function Sectie({ titel, teller, children }: { titel: string; teller?: number; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="panel-section">
      <button className="panel-section-header" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <svg className={`panel-section-chevron${open ? " open" : ""}`} width="10" height="10" viewBox="0 0 10 10"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="2,3 5,6 8,3" />
        </svg>
        <span className="panel-section-title">{titel}</span>
        {teller !== undefined && <span className="pb-teller">{teller}</span>}
      </button>
      {open && <div className="panel-section-body model-sectie">{children}</div>}
    </div>
  );
}

/** Een regel met een vinkje, een naam en rechts een aantal. */
function Keuze({ naam, aantal, aan, zet, ...rest }: { naam: string; aantal?: number; aan: boolean; zet: (aan: boolean) => void; [data: `data-${string}`]: string }) {
  return (
    <label className="model-keuze" {...rest}>
      <input type="checkbox" checked={aan} onChange={(e) => zet(e.target.checked)} />
      <span className="model-keuze-naam">{naam}</span>
      {aantal !== undefined && <span className="model-teller">{aantal}</span>}
    </label>
  );
}

export default function ModelPaneel() {
  const { t, i18n } = useTranslation("werkruimte");
  const modellen = useProjectStore((s) => s.modellen);
  const wijzigModel = useProjectStore((s) => s.wijzigModel);
  const verwijderModel = useProjectStore((s) => s.verwijderModel);
  const exemplaren = useProjectStore((s) => s.exemplaren);
  const zetElementen = useProjectStore((s) => s.zetElementen);
  const zetWaarde = useProjectStore((s) => s.zetWaarde);
  const selecteer = useProjectStore((s) => s.selecteer);
  const geladen = useModelStand((s) => s.geladen);
  const beeld = useModelBeeld();
  const vak = useRef<HTMLDivElement>(null);
  const kijker = useRef<ModelKijker | null>(null);
  const [klaar, zetKlaar] = useState(false);
  const [geenWebgl, zetGeenWebgl] = useState(false);
  const [gekozen, zetGekozen] = useState<Gekozen | null>(null);
  const [neem, zetNeem] = useState<{ blad: string; maat: keyof ElementMaten; veld: string }>({ blad: "", maat: "lengte", veld: "" });

  const kubus = useMemo<ViewCubeLabels>(
    () => ({
      top: t("model.kubus.top"), bottom: t("model.kubus.bottom"), front: t("model.kubus.front"), back: t("model.kubus.back"),
      left: t("model.kubus.left"), right: t("model.kubus.right"), home: t("model.kubus.home"), hint: t("model.kubus.hint"),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  );
  const kubusNu = useRef(kubus);
  kubusNu.current = kubus;

  /** De naam van een categorie; een klasse zonder eigen naam toont zichzelf zonder "Ifc". */
  const soortNaam = (klasse: string) => t(`model.klasse.${categorie(klasse)}`, { defaultValue: categorie(klasse).replace(/^Ifc/, "") });

  // De modellen lezen bij het openen, en bij focus kijken of een bestand gewijzigd is.
  const ids = modellen.map((m) => `${m.id}:${m.hash}`).join(" ");
  useEffect(() => {
    void laadModellen();
  }, [ids]);
  useEffect(() => {
    const kijk = () => void laadModellen(true);
    window.addEventListener("focus", kijk);
    return () => window.removeEventListener("focus", kijk);
  }, []);

  useEffect(() => {
    let weg = false;
    void import("../../model/modelKijker").then(({ ModelKijker }) => {
      if (weg || !vak.current) return;
      try {
        kijker.current = new ModelKijker(vak.current, kubusNu.current, zetGekozen);
        zetKlaar(true);
      } catch (err) {
        console.error("3D-weergave:", err);
        zetGeenWebgl(true);
      }
    });
    const toets = (e: KeyboardEvent) => {
      if (e.key === "Escape") kijker.current?.kiesNiets();
    };
    window.addEventListener("keydown", toets);
    return () => {
      weg = true;
      window.removeEventListener("keydown", toets);
      kijker.current?.dispose();
      kijker.current = null;
      zetKlaar(false);
      zetGekozen(null);
    };
  }, []);
  useEffect(() => {
    kijker.current?.zetLabels(kubus);
  }, [kubus]);

  // Wat er in beeld kan: de gelezen modellen die aan staan.
  const inBeeld = useMemo(
    () => modellen.flatMap((m) => {
      const stand = geladen[m.id];
      return m.zichtbaar && stand?.stand === "klaar" ? [{ id: m.id, model: stand.model }] : [];
    }),
    [modellen, geladen],
  );
  const zichtbaar = useMemo(() => modellen.filter((m) => m.zichtbaar), [modellen]);
  const peilen = useMemo<ModelPeil[]>(() => {
    const uit: ModelPeil[] = [];
    for (const m of zichtbaar) for (const p of m.peilen) if (!uit.some((u) => u.naam === p.naam && u.peil === p.peil)) uit.push(p);
    return uit.sort((a, b) => a.peil - b.peil);
  }, [zichtbaar]);
  const stramien = useMemo<ModelAs[]>(() => zichtbaar.flatMap((m) => m.stramien), [zichtbaar]);

  // De bouwlagen en de categorieën in de gelezen modellen, met het aantal elementen.
  const { lagen, soorten } = useMemo(() => {
    const perLaag = new Map<string, number>();
    const perSoort = new Map<string, number>();
    for (const { model } of inBeeld) {
      for (const e of model.elementen) {
        perLaag.set(e.bouwlaag ?? GEEN_LAAG, (perLaag.get(e.bouwlaag ?? GEEN_LAAG) ?? 0) + 1);
        perSoort.set(categorie(e.klasse), (perSoort.get(categorie(e.klasse)) ?? 0) + 1);
      }
    }
    const hoogte = (naam: string) => peilen.find((p) => p.naam === naam)?.peil ?? Infinity;
    return {
      lagen: [...perLaag].sort((a, b) => hoogte(b[0]) - hoogte(a[0]) || a[0].localeCompare(b[0])),
      soorten: [...perSoort],
    };
  }, [inBeeld, peilen]);
  const soortenOpNaam = soorten.map(([k, n]) => [k, soortNaam(k), n] as const).sort((a, b) => a[1].localeCompare(b[1]));

  useEffect(() => {
    if (!klaar) return;
    kijker.current?.zetModellen(inBeeld);
    kijker.current?.zetOrientatie(stramien, peilen);
    kijker.current?.zetZichtbaar(useModelBeeld.getState().stramien, useModelBeeld.getState().peilen);
  }, [klaar, inBeeld, stramien, peilen]);
  useEffect(() => {
    if (!klaar) return;
    kijker.current?.zetFilter((_id, e) => !beeld.lagenUit[e.bouwlaag ?? GEEN_LAAG] && !beeld.soortenUit[categorie(e.klasse)]);
    kijker.current?.zetZichtbaar(beeld.stramien, beeld.peilen);
  }, [klaar, inBeeld, beeld]);

  const eigenschappen: [string, string][] = gekozen
    ? [
        [t("model.naam"), gekozen.element.naam || "–"],
        [t("model.soort"), soortNaam(gekozen.element.klasse)],
        [t("model.bouwlaag"), gekozen.element.bouwlaag || "–"],
        [t("model.inModel"), modellen.find((m) => m.id === gekozen.modelId)?.naam ?? "–"],
        [t("model.kenmerk"), gekozen.element.id],
      ]
    : [];

  // De rekenbladen van het project: die kunnen over een element gaan.
  const bladen = useMemo(() => exemplaren.filter((b) => !bladSoortVan(b) && !isRapportBlad(b.source)), [exemplaren]);
  const metBlad = useMemo(() => new Set(bladen.flatMap((b) => (b.elementen ?? []).map((e) => e.id))), [bladen]);
  const kleurBladen = beeld.bladen;
  useEffect(() => {
    if (klaar) kijker.current?.zetGekoppeld(kleurBladen ? metBlad : new Set());
  }, [klaar, inBeeld, metBlad, kleurBladen]);
  const maten = useMemo(() => (gekozen ? elementMaten(gekozen.element) : null), [gekozen]);
  const kiesId = gekozen?.element.id;
  const gekoppeld = kiesId ? bladen.filter((b) => b.elementen?.some((e) => e.id === kiesId)) : [];
  const vrij = kiesId ? bladen.filter((b) => !gekoppeld.includes(b)) : [];
  const koppel = (bladId: string) => {
    const blad = bladen.find((b) => b.id === bladId);
    if (!blad || !gekozen) return;
    zetElementen(blad.id, [...(blad.elementen ?? []), { id: gekozen.element.id, ...(gekozen.element.naam ? { naam: gekozen.element.naam } : {}) }]);
  };
  const ontkoppel = (bladId: string) => {
    const blad = bladen.find((b) => b.id === bladId);
    if (blad) zetElementen(blad.id, (blad.elementen ?? []).filter((e) => e.id !== kiesId));
  };

  // Een maat van het element overnemen als invoer van een gekoppeld blad.
  const neemBlad = gekoppeld.find((b) => b.id === neem.blad) ?? gekoppeld[0];
  const lengteVelden = useMemo(() => {
    if (!neemBlad) return [];
    try {
      return variantVelden(leesBron(neemBlad.source)).filter((v) => v.soort === "invoer" && inEenheid(1, v.eenheid) !== null);
    } catch {
      return [];
    }
  }, [neemBlad]);
  const neemVeld = lengteVelden.find((v) => v.naam === neem.veld) ?? lengteVelden[0];
  const LENGTES = ["lengte", "breedte", "hoogte"] as const;
  const neemMaat = LENGTES.includes(neem.maat as (typeof LENGTES)[number]) ? neem.maat : "lengte";
  const neemWaarde = maten && neemVeld ? inEenheid(maten[neemMaat], neemVeld.eenheid) : null;
  const getal = (n: number, decimalen = 3) => n.toLocaleString(i18n.language, { minimumFractionDigits: decimalen, maximumFractionDigits: decimalen });
  if (maten) {
    eigenschappen.push(
      [t("model.maat.lengte"), `${getal(maten.lengte)} m`],
      [t("model.maat.breedte"), `${getal(maten.breedte)} m`],
      [t("model.maat.hoogte"), `${getal(maten.hoogte)} m`],
      [t("model.maat.onderkant"), `${getal(maten.onderkant)} m`],
      [t("model.maat.bovenkant"), `${getal(maten.bovenkant)} m`],
      [t("model.maat.volume"), `${getal(maten.volume)} m³`],
    );
  }

  return (
    <div className="model-paneel">
      <div className="model-beeld" ref={vak}>
        {geenWebgl && <p className="model-melding">{t("model.geenWebgl")}</p>}
        {!geenWebgl && inBeeld.length === 0 && (
          <div className="model-melding">
            <h2>{t("model.leeg")}</h2>
            <p>{t(modellen.length ? "model.nietsInBeeld" : "model.leegUitleg")}</p>
          </div>
        )}
      </div>

      <aside className="model-lijst">
        <Sectie titel={t("model.modellen")} teller={modellen.length}>
          {modellen.map((m) => {
            const stand = geladen[m.id];
            const mis = stand?.stand === "geenBron" || stand?.stand === "fout";
            return (
              <div key={m.id} className="model-rij" data-model={m.id}>
                <label className="model-keuze" title={m.pad}>
                  <input type="checkbox" checked={m.zichtbaar} onChange={(e) => wijzigModel(m.id, { zichtbaar: e.target.checked })} />
                  <span className="model-keuze-naam">{m.naam}</span>
                  {stand?.stand === "klaar" && <span className="model-teller">{stand.model.elementen.length}</span>}
                </label>
                <button type="button" className="model-knop" title={t("model.verwijderen")} aria-label={t("model.verwijderen")}
                  onClick={() => {
                    if (confirm(t("model.verwijderenVraag", { naam: m.naam }))) verwijderModel(m.id);
                  }}>
                  <Icoon id="edit.delete" />
                </button>
                {stand?.stand !== "klaar" && (
                  <p className={`model-stand${mis ? " let-op" : ""}`} role="status">
                    {!stand || stand.stand === "laden" ? t("model.laden")
                      : stand.stand === "geenBron" ? t(isTauri() ? "model.geenBron" : "model.geenBronBrowser")
                      : t("model.fout", { fout: stand.melding })}
                    {mis && <button type="button" className="model-link" onClick={() => void kiesBronOpnieuw(m.id)}>{t("model.kiesBestand")}</button>}
                  </p>
                )}
              </div>
            );
          })}
          <button type="button" className="model-koppelen" title={t("model.koppelenUitleg")} onClick={() => void koppelModel()}>
            <Icoon id="ifc.import" />
            {t("model.koppelen")}
          </button>
        </Sectie>

        {(stramien.length > 0 || peilen.length > 0) && (
          <Sectie titel={t("model.weergave")}>
            {stramien.length > 0 && <Keuze naam={t("model.stramien")} aan={beeld.stramien} zet={(aan) => useModelBeeld.setState({ stramien: aan })} />}
            {peilen.length > 0 && <Keuze naam={t("model.peilen")} aan={beeld.peilen} zet={(aan) => useModelBeeld.setState({ peilen: aan })} />}
            {metBlad.size > 0 && <Keuze naam={t("model.kleurBladen")} aan={beeld.bladen} zet={(aan) => useModelBeeld.setState({ bladen: aan })} />}
          </Sectie>
        )}

        {lagen.length > 1 && (
          <Sectie titel={t("model.bouwlagen")}>
            {lagen.map(([naam, aantal]) => (
              <Keuze key={naam} data-laag={naam} naam={naam || t("model.zonderBouwlaag")} aantal={aantal}
                aan={!beeld.lagenUit[naam]} zet={(aan) => wissel("lagenUit", naam, aan)} />
            ))}
          </Sectie>
        )}

        {soortenOpNaam.length > 1 && (
          <Sectie titel={t("model.categorieen")}>
            {soortenOpNaam.map(([klasse, naam, aantal]) => (
              <Keuze key={klasse} data-soort={klasse} naam={naam} aantal={aantal}
                aan={!beeld.soortenUit[klasse]} zet={(aan) => wissel("soortenUit", klasse, aan)} />
            ))}
          </Sectie>
        )}

        {inBeeld.length > 0 && (
          <Sectie titel={t("model.eigenschappen")}>
            {gekozen ? (
              <dl className="model-eigenschappen">
                {eigenschappen.map(([naam, waarde]) => (
                  <div key={naam}>
                    <dt>{naam}</dt>
                    <dd title={waarde}>{waarde}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="panel-placeholder">{t("model.geenKeuze")}</p>
            )}
          </Sectie>
        )}

        {gekozen && (
          <Sectie titel={t("model.bladen")} teller={gekoppeld.length}>
            {gekoppeld.length === 0 && <p className="panel-placeholder">{t("model.geenBladen")}</p>}
            {gekoppeld.map((b) => (
              <div key={b.id} className="model-rij" data-blad={b.id}>
                <button type="button" className="model-blad" title={t("model.openBlad")} onClick={() => selecteer(b.id)}>
                  <Icoon id="data.table" />
                  <span className="model-keuze-naam">{b.naam}</span>
                </button>
                <button type="button" className="model-knop" title={t("model.ontkoppel")} aria-label={t("model.ontkoppel")} onClick={() => ontkoppel(b.id)}>
                  <Icoon id="edit.delete" />
                </button>
              </div>
            ))}
            {vrij.length > 0 && (
              <select className="model-kies-blad" value="" aria-label={t("model.koppelBlad")} onChange={(e) => koppel(e.target.value)}>
                <option value="" disabled>{t("model.koppelBlad")}</option>
                {vrij.map((b) => <option key={b.id} value={b.id}>{b.naam}</option>)}
              </select>
            )}
          </Sectie>
        )}

        {gekozen && maten && gekoppeld.length > 0 && (
          <Sectie titel={t("model.overnemen")}>
            {lengteVelden.length === 0 || !neemBlad ? (
              <p className="panel-placeholder">{t("model.geenVelden")}</p>
            ) : (
              <div className="model-overnemen">
                {gekoppeld.length > 1 && (
                  <label>
                    <span>{t("model.naarBlad")}</span>
                    <select value={neemBlad.id} onChange={(e) => zetNeem({ ...neem, blad: e.target.value, veld: "" })}>
                      {gekoppeld.map((b) => <option key={b.id} value={b.id}>{b.naam}</option>)}
                    </select>
                  </label>
                )}
                <label>
                  <span>{t("model.welkeMaat")}</span>
                  <select value={neemMaat} data-neem="maat" onChange={(e) => zetNeem({ ...neem, maat: e.target.value as keyof ElementMaten })}>
                    {LENGTES.map((m) => <option key={m} value={m}>{t(`model.maat.${m}`)}</option>)}
                  </select>
                </label>
                <label>
                  <span>{t("model.naarVeld")}</span>
                  <select value={neemVeld?.naam ?? ""} data-neem="veld" onChange={(e) => zetNeem({ ...neem, veld: e.target.value })}>
                    {lengteVelden.map((v) => <option key={v.naam} value={v.naam}>{v.label ? `${v.toonNaam} · ${v.label}` : v.toonNaam}</option>)}
                  </select>
                </label>
                <button type="button" className="model-koppelen" data-neem="doe" disabled={neemWaarde === null || !neemVeld}
                  onClick={() => neemVeld && neemWaarde !== null && zetWaarde(neemBlad.id, neemVeld.naam, String(neemWaarde))}>
                  {neemVeld && neemWaarde !== null
                    ? t("model.neemOver", { veld: neemVeld.toonNaam, waarde: `${neemWaarde.toLocaleString(i18n.language)} ${neemVeld.eenheid}` })
                    : t("model.overnemen")}
                </button>
                {neemVeld && (
                  <p className="panel-placeholder">{t("model.nuWaarde", { waarde: `${neemBlad.waarden?.[neemVeld.naam] ?? neemVeld.beginwaarde} ${neemVeld.eenheid}` })}</p>
                )}
              </div>
            )}
          </Sectie>
        )}
      </aside>
    </div>
  );
}
