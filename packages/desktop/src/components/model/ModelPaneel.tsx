/**
 * Het scherm Model: de gekoppelde 3D-modellen van het project in één draaibaar beeld.
 * Links staat wat er aan en uit kan: de modellen, de bouwlagen, de soorten elementen, en
 * het stramien en de peilen uit het model.
 *
 * Wat een model in het project is: store/modellen.ts. Lezen en koppelen:
 * model/modelLader.ts. Het beeld: model/modelKijker.ts, pas geladen als dit scherm opent.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { useProjectStore } from "../../store/projectStore";
import type { ModelAs, ModelPeil } from "../../store/modellen";
import { isTauri, kiesBronOpnieuw, koppelModel, laadModellen, useModelStand } from "../../model/modelLader";
import type { ModelKijker } from "../../model/modelKijker";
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
}>(() => ({ lagenUit: {}, soortenUit: {}, stramien: true, peilen: true }));

function wissel(veld: "lagenUit" | "soortenUit", naam: string, aan: boolean) {
  useModelBeeld.setState((s) => {
    const nu = { ...s[veld] };
    if (aan) delete nu[naam];
    else nu[naam] = true;
    return { [veld]: nu };
  });
}

const STANDPUNTEN = ["iso", "voor", "boven", "zij"] as const;

export default function ModelPaneel() {
  const { t } = useTranslation("werkruimte");
  const { t: tr } = useTranslation("rekentaal");
  const modellen = useProjectStore((s) => s.modellen);
  const wijzigModel = useProjectStore((s) => s.wijzigModel);
  const verwijderModel = useProjectStore((s) => s.verwijderModel);
  const geladen = useModelStand((s) => s.geladen);
  const beeld = useModelBeeld();
  const vak = useRef<HTMLDivElement>(null);
  const kijker = useRef<ModelKijker | null>(null);
  const [klaar, zetKlaar] = useState(false);
  const [geenWebgl, zetGeenWebgl] = useState(false);
  const [standpunt, zetStandpunt] = useState<(typeof STANDPUNTEN)[number]>("iso");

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
        kijker.current = new ModelKijker(vak.current);
        zetKlaar(true);
      } catch (err) {
        console.error("3D-beeld:", err);
        zetGeenWebgl(true);
      }
    });
    return () => {
      weg = true;
      kijker.current?.dispose();
      kijker.current = null;
      zetKlaar(false);
    };
  }, []);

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

  // De bouwlagen en de soorten in de gelezen modellen, met het aantal elementen.
  const { lagen, soorten } = useMemo(() => {
    const perLaag = new Map<string, number>();
    const perSoort = new Map<string, number>();
    for (const { model } of inBeeld) {
      for (const e of model.elementen) {
        perLaag.set(e.bouwlaag ?? GEEN_LAAG, (perLaag.get(e.bouwlaag ?? GEEN_LAAG) ?? 0) + 1);
        perSoort.set(e.klasse, (perSoort.get(e.klasse) ?? 0) + 1);
      }
    }
    const hoogte = (naam: string) => peilen.find((p) => p.naam === naam)?.peil ?? Infinity;
    return {
      lagen: [...perLaag].sort((a, b) => hoogte(b[0]) - hoogte(a[0]) || a[0].localeCompare(b[0])),
      soorten: [...perSoort].sort((a, b) => a[0].localeCompare(b[0])),
    };
  }, [inBeeld, peilen]);

  useEffect(() => {
    if (!klaar) return;
    kijker.current?.zetModellen(inBeeld);
    kijker.current?.zetOrientatie(stramien, peilen);
    kijker.current?.zetZichtbaar(useModelBeeld.getState().stramien, useModelBeeld.getState().peilen);
  }, [klaar, inBeeld, stramien, peilen]);
  useEffect(() => {
    if (!klaar) return;
    kijker.current?.zetFilter((_id, e) => !beeld.lagenUit[e.bouwlaag ?? GEEN_LAAG] && !beeld.soortenUit[e.klasse]);
    kijker.current?.zetZichtbaar(beeld.stramien, beeld.peilen);
  }, [klaar, inBeeld, beeld]);

  return (
    <div className="model-paneel">
      <aside className="model-lijst">
        <section>
          <h3>{t("model.modellen")}</h3>
          {modellen.length === 0 && <p className="model-uitleg">{t("model.leegUitleg")}</p>}
          {modellen.map((m) => {
            const stand = geladen[m.id];
            return (
              <div key={m.id} className="model-rij" data-model={m.id}>
                <label title={m.pad}>
                  <input type="checkbox" checked={m.zichtbaar} onChange={(e) => wijzigModel(m.id, { zichtbaar: e.target.checked })} />
                  <span className="model-naam">{m.naam}</span>
                </label>
                <button type="button" className="model-knop" title={t("model.verwijderen")} aria-label={t("model.verwijderen")}
                  onClick={() => {
                    if (confirm(t("model.verwijderenVraag", { naam: m.naam }))) verwijderModel(m.id);
                  }}>
                  <Icoon id="edit.delete" />
                </button>
                <p className={`model-stand${stand?.stand === "geenBron" || stand?.stand === "fout" ? " let-op" : ""}`} role="status">
                  {!stand || stand.stand === "laden" ? t("model.laden")
                    : stand.stand === "klaar" ? t("model.elementen", { aantal: stand.model.elementen.length })
                    : stand.stand === "geenBron" ? t(isTauri() ? "model.geenBron" : "model.geenBronBrowser")
                    : t("model.fout", { fout: stand.melding })}
                  {(stand?.stand === "geenBron" || stand?.stand === "fout") && (
                    <button type="button" className="model-link" onClick={() => void kiesBronOpnieuw(m.id)}>{t("model.kiesBestand")}</button>
                  )}
                </p>
              </div>
            );
          })}
          <button type="button" className="model-koppelen" title={t("model.koppelenUitleg")} onClick={() => void koppelModel()}>
            <Icoon id="ifc.import" />
            {t("model.koppelen")}
          </button>
        </section>

        {(stramien.length > 0 || peilen.length > 0) && (
          <section>
            <h3>{t("model.orientatie")}</h3>
            {stramien.length > 0 && (
              <label className="model-keuze">
                <input type="checkbox" checked={beeld.stramien} onChange={(e) => useModelBeeld.setState({ stramien: e.target.checked })} />
                <span>{t("model.stramien")}</span><span className="model-teller">{stramien.length}</span>
              </label>
            )}
            {peilen.length > 0 && (
              <label className="model-keuze">
                <input type="checkbox" checked={beeld.peilen} onChange={(e) => useModelBeeld.setState({ peilen: e.target.checked })} />
                <span>{t("model.peilen")}</span><span className="model-teller">{peilen.length}</span>
              </label>
            )}
          </section>
        )}

        {lagen.length > 0 && (
          <section>
            <h3>{t("model.bouwlagen")}</h3>
            {lagen.map(([naam, aantal]) => (
              <label key={naam} className="model-keuze" data-laag={naam}>
                <input type="checkbox" checked={!beeld.lagenUit[naam]} onChange={(e) => wissel("lagenUit", naam, e.target.checked)} />
                <span>{naam || t("model.zonderBouwlaag")}</span><span className="model-teller">{aantal}</span>
              </label>
            ))}
          </section>
        )}

        {soorten.length > 0 && (
          <section>
            <h3>{t("model.soorten")}</h3>
            {soorten.map(([naam, aantal]) => (
              <label key={naam} className="model-keuze" data-soort={naam}>
                <input type="checkbox" checked={!beeld.soortenUit[naam]} onChange={(e) => wissel("soortenUit", naam, e.target.checked)} />
                <span>{naam}</span><span className="model-teller">{aantal}</span>
              </label>
            ))}
          </section>
        )}
      </aside>

      <div className="model-beeld" ref={vak}>
        {geenWebgl && <p className="model-melding">{t("model.geenWebgl")}</p>}
        {!geenWebgl && inBeeld.length === 0 && (
          <div className="model-melding">
            <h2>{t("model.leeg")}</h2>
            <p>{t(modellen.length ? "model.nietsInBeeld" : "model.leegUitleg")}</p>
          </div>
        )}
        {!geenWebgl && (
          <div className="calc-3d-knoppen">
            {STANDPUNTEN.map((s) => (
              <button key={s} type="button" className={s === standpunt ? "gekozen" : undefined}
                onClick={() => {
                  zetStandpunt(s);
                  kijker.current?.kies(s);
                }}>
                {tr(`drieD.standpunt.${s}`)}
              </button>
            ))}
            <button type="button" title={tr("drieD.passend")} aria-label={tr("drieD.passend")} onClick={() => kijker.current?.kies(standpunt)}>
              <Icoon id="view.fit" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
