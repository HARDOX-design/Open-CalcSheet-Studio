import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { score, type Dimensie, type OptModel, type OptUitkomst } from "../../../../rekenen/optimalisatie";
import { asVerdeling, getalTekst } from "../grafiek";
import { decimalenVoor } from "./modelHulp";

const getal = (t: string) => Number(t.trim().replace(",", "."));

interface GrafiekProps {
  uitkomst: OptUitkomst;
  model: OptModel;
  dims: Dimensie[];
  gekozen: number | undefined;
  kies: (i: number) => void;
  label: (naam: string) => string;
  toon: (naam: string) => string;
  /** De tekst van een waarde van een variabele: bij een keuzelijst de tekst van de keuze. */
  waardeTekst: (veld: string, w: string) => string;
}

/**
 * De zoekruimte: twee variabelen tegen elkaar, de andere vast op het gekozen punt. Elke
 * cel is een combinatie; geldig in de kleur van het hoofddoel, ongeldig gearceerd, niet
 * doorgerekend leeg. Een klik kiest de combinatie.
 */
export function Zoekruimte({ uitkomst, model, dims, gekozen, kies, label, waardeTekst }: GrafiekProps) {
  const { t, i18n } = useTranslation("werkruimte");
  const taal = i18n.language;
  const [as, setAs] = useState<[number, number]>([0, Math.min(1, dims.length - 1)]);
  const [xi, yi] = as[0] < dims.length && as[1] < dims.length && as[0] !== as[1] ? as : [0, Math.min(1, dims.length - 1)];
  const basis = gekozen !== undefined ? uitkomst.punten[gekozen].waarden : uitkomst.punten[uitkomst.beste ?? 0]?.waarden ?? {};
  const [vast, setVast] = useState<Record<string, string>>({});
  const doel = model.doelen[0];
  const sleutel = (w: Record<string, string>) => dims.map((d) => w[d.veld]).join("\u0000");
  const index = useMemo(() => {
    const m = new Map<string, number>();
    uitkomst.punten.forEach((p, i) => m.set(sleutel(p.waarden), i));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uitkomst, dims]);
  if (dims.length < 2) return <p className="opt-uitleg">{t("optimalisatie.ruimteTweeNodig")}</p>;
  const X = dims[xi];
  const Y = dims[yi];
  const andere = dims.filter((_, k) => k !== xi && k !== yi);
  const slice = { ...basis, ...vast };
  const cellen: { x: number; y: number; i?: number }[] = [];
  for (let a = 0; a < X.waarden.length; a++) {
    for (let b = 0; b < Y.waarden.length; b++) {
      const i = index.get(sleutel({ ...slice, [X.veld]: X.waarden[a], [Y.veld]: Y.waarden[b] }));
      cellen.push({ x: a, y: b, ...(i !== undefined ? { i } : {}) });
    }
  }
  const geldig = cellen.filter((c) => c.i !== undefined && uitkomst.punten[c.i].geldig).map((c) => score(uitkomst.punten[c.i!], doel));
  const [lo, hi] = geldig.length ? [Math.min(...geldig), Math.max(...geldig)] : [0, 1];
  const besteInSlice = cellen.filter((c) => c.i !== undefined && uitkomst.punten[c.i].geldig).sort((a, b) => score(uitkomst.punten[a.i!], doel) - score(uitkomst.punten[b.i!], doel))[0];
  const W = 360;
  const H = 230;
  const L = 46;
  const B = 34;
  const cw = (W - L - 6) / X.waarden.length;
  const ch = (H - B - 6) / Y.waarden.length;
  const kleur = (s: number) => {
    const f = hi > lo ? (s - lo) / (hi - lo) : 0;
    return `color-mix(in oklab, var(--oa-accent) ${Math.round(100 - f * 75)}%, var(--oa-success) ${Math.round(f * 75)}%)`;
  };
  /** Zoveel labels als er naast elkaar passen: bij lange keuzeteksten minder. */
  const tik = (d: Dimensie, ruimte: number, breedte: boolean) => {
    const langste = Math.max(...d.waarden.map((w) => waardeTekst(d.veld, w).length));
    const n = breedte ? Math.max(2, Math.floor(ruimte / (langste * 5.4 + 8))) : Math.max(2, Math.floor(ruimte / 13));
    const stap = Math.max(1, Math.ceil(d.waarden.length / n));
    return d.waarden.map((w, k) => ({ w, k })).filter((x) => x.k % stap === 0);
  };
  const aantalDoorsnede = X.waarden.length * Y.waarden.length;
  return (
    <div className="opt-ruimte">
      <div className="opt-rij opt-ruimte-assen">
        <label>{t("optimalisatie.asX")}
          <select value={xi} onChange={(e) => setAs([Number(e.target.value), yi === Number(e.target.value) ? xi : yi])}>
            {dims.map((d, k) => <option key={d.veld} value={k}>{label(d.veld)}</option>)}
          </select>
        </label>
        <label>{t("optimalisatie.asY")}
          <select value={yi} onChange={(e) => setAs([xi === Number(e.target.value) ? yi : xi, Number(e.target.value)])}>
            {dims.map((d, k) => <option key={d.veld} value={k}>{label(d.veld)}</option>)}
          </select>
        </label>
        <span className="opt-stil-tekst">{t("optimalisatie.perDoorsnede", { aantal: getalTekst(aantalDoorsnede, taal, 0) })}</span>
      </div>
      {andere.map((d) => (
        <div key={d.veld} className="opt-rij opt-doorsnede">
          <span>{label(d.veld)}</span>
          <div className="opt-chips">
            {d.waarden.slice(0, 12).map((w) => (
              <button key={w} className={`opt-chip${slice[d.veld] === w ? " aan" : ""}`} onClick={() => setVast({ ...vast, [d.veld]: w })}>{waardeTekst(d.veld, w)}</button>
            ))}
          </div>
        </div>
      ))}
      <svg viewBox={`0 0 ${W} ${H}`} className="opt-svg" role="img" aria-label={t("optimalisatie.zoekruimte")}>
        <defs>
          <pattern id="opt-arcering" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="5" stroke="var(--oa-border)" strokeWidth="1.4" />
          </pattern>
        </defs>
        {cellen.map((c) => {
          const p = c.i !== undefined ? uitkomst.punten[c.i] : undefined;
          const x = L + c.x * cw;
          const y = H - B - (c.y + 1) * ch;
          return (
            <rect key={`${c.x},${c.y}`} x={x} y={y} width={cw + 0.3} height={ch + 0.3}
              fill={!p ? "transparent" : p.geldig ? kleur(score(p, doel)) : "url(#opt-arcering)"}
              className={c.i !== undefined ? "opt-cel" : undefined}
              onClick={() => c.i !== undefined && kies(c.i)}>
              {p && <title>{`${label(X.veld)} ${waardeTekst(X.veld, X.waarden[c.x])} · ${label(Y.veld)} ${waardeTekst(Y.veld, Y.waarden[c.y])}`}</title>}
            </rect>
          );
        })}
        {besteInSlice && (
          <circle cx={L + (besteInSlice.x + 0.5) * cw} cy={H - B - (besteInSlice.y + 0.5) * ch} r={Math.max(3, Math.min(6, cw / 2, ch / 2))} className="opt-beste-stip" />
        )}
        {gekozen !== undefined && (() => {
          const c = cellen.find((x) => x.i === gekozen);
          return c ? <rect x={L + c.x * cw} y={H - B - (c.y + 1) * ch} width={cw} height={ch} className="opt-gekozen-cel" /> : null;
        })()}
        <line x1={L} y1={H - B} x2={W - 6} y2={H - B} className="opt-as" />
        <line x1={L} y1={6} x2={L} y2={H - B} className="opt-as" />
        {tik(X, W - L - 6, true).map(({ w, k }) => (
          <text key={w} x={L + (k + 0.5) * cw} y={H - B + 13} className="opt-as-tekst" textAnchor="middle">{waardeTekst(X.veld, w)}</text>
        ))}
        {tik(Y, H - B - 6, false).map(({ w, k }) => (
          <text key={w} x={L - 4} y={H - B - (k + 0.5) * ch + 3} className="opt-as-tekst" textAnchor="end">{waardeTekst(Y.veld, w)}</text>
        ))}
        <text x={(L + W) / 2} y={H - 4} className="opt-as-titel" textAnchor="middle">{label(X.veld)}</text>
        <text x={10} y={(H - B) / 2} className="opt-as-titel" textAnchor="middle" transform={`rotate(-90 10 ${(H - B) / 2})`}>{label(Y.veld)}</text>
      </svg>
      <div className="opt-legenda">
        <span><i className="opt-stip beste" /> {t("optimalisatie.besteDoorsnede")}</span>
        {geldig.length > 0 && (
          <span className="opt-kleurbalk">
            {getalTekst(doel?.richting === "max" ? -lo : lo, taal, decimalenVoor(lo))}
            <i />
            {getalTekst(doel?.richting === "max" ? -hi : hi, taal, decimalenVoor(hi))}
          </span>
        )}
        <span><i className="opt-stip arcering" /> {t("optimalisatie.voldoetNiet")}</span>
      </div>
    </div>
  );
}

/**
 * Het Pareto-front: elke geldige combinatie op het hoofddoel (x) en het tweede doel (y),
 * het front als lijn, de gekozen combinatie omcirkeld. Een klik kiest.
 */
export function ParetoGrafiek({ uitkomst, model, gekozen, kies, toon }: GrafiekProps) {
  const { t, i18n } = useTranslation("werkruimte");
  const taal = i18n.language;
  const [d1, d2] = model.doelen;
  if (!d1 || !d2) return <p className="opt-uitleg">{t("optimalisatie.paretoTweeNodig")}</p>;
  const geldig = uitkomst.punten.map((p, i) => ({ p, i })).filter((x) => x.p.geldig && Number.isFinite(x.p.getallen[d1.uitkomst]) && Number.isFinite(x.p.getallen[d2.uitkomst]));
  if (!geldig.length) return <p className="opt-uitleg">{t("optimalisatie.geenGeldig")}</p>;
  const xs = geldig.map((x) => x.p.getallen[d1.uitkomst]);
  const ys = geldig.map((x) => x.p.getallen[d2.uitkomst]);
  const ax = asVerdeling(Math.min(...xs), Math.max(...xs), 5);
  const ay = asVerdeling(Math.min(...ys), Math.max(...ys), 5);
  const W = 420;
  const H = 240;
  const L = 50;
  const B = 34;
  const px = (v: number) => L + ((v - ax.van) / (ax.tot - ax.van || 1)) * (W - L - 10);
  const py = (v: number) => H - B - ((v - ay.van) / (ay.tot - ay.van || 1)) * (H - B - 10);
  const front = uitkomst.pareto.map((i) => uitkomst.punten[i]);
  const tikken = (a: { van: number; tot: number; stap: number }) => {
    const uit: number[] = [];
    for (let v = a.van; v <= a.tot + a.stap / 1e6; v += a.stap) uit.push(v);
    return uit;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="opt-svg" role="img" aria-label={t("optimalisatie.pareto")}>
      {tikken(ay).map((v) => (
        <g key={`y${v}`}>
          <line x1={L} x2={W - 10} y1={py(v)} y2={py(v)} className="opt-raster" />
          <text x={L - 5} y={py(v) + 3} className="opt-as-tekst" textAnchor="end">{getalTekst(v, taal, ay.decimalen)}</text>
        </g>
      ))}
      {tikken(ax).map((v) => (
        <g key={`x${v}`}>
          <line y1={10} y2={H - B} x1={px(v)} x2={px(v)} className="opt-raster" />
          <text x={px(v)} y={H - B + 13} className="opt-as-tekst" textAnchor="middle">{getalTekst(v, taal, ax.decimalen)}</text>
        </g>
      ))}
      {geldig.map(({ p, i }) => (
        <circle key={i} cx={px(p.getallen[d1.uitkomst])} cy={py(p.getallen[d2.uitkomst])} r={2.2} className="opt-punt" onClick={() => kies(i)} />
      ))}
      <polyline className="opt-front" points={front.map((p) => `${px(p.getallen[d1.uitkomst])},${py(p.getallen[d2.uitkomst])}`).join(" ")} />
      {uitkomst.pareto.map((i) => (
        <circle key={`f${i}`} cx={px(uitkomst.punten[i].getallen[d1.uitkomst])} cy={py(uitkomst.punten[i].getallen[d2.uitkomst])} r={4} className="opt-front-punt" onClick={() => kies(i)}>
          <title>{`${toon(d1.uitkomst)} ${getalTekst(uitkomst.punten[i].getallen[d1.uitkomst], taal, 2)} · ${toon(d2.uitkomst)} ${getalTekst(uitkomst.punten[i].getallen[d2.uitkomst], taal, 2)}`}</title>
        </circle>
      ))}
      {gekozen !== undefined && uitkomst.punten[gekozen]?.geldig && (
        <circle cx={px(uitkomst.punten[gekozen].getallen[d1.uitkomst])} cy={py(uitkomst.punten[gekozen].getallen[d2.uitkomst])} r={8} className="opt-gekozen-ring" />
      )}
      <line x1={L} y1={H - B} x2={W - 10} y2={H - B} className="opt-as" />
      <line x1={L} y1={10} x2={L} y2={H - B} className="opt-as" />
      <text x={(L + W) / 2} y={H - 4} className="opt-as-titel" textAnchor="middle">{`${toon(d1.uitkomst)} ${d1.richting === "min" ? "↓" : "↑"}`}</text>
      <text x={11} y={(H - B) / 2} className="opt-as-titel" textAnchor="middle" transform={`rotate(-90 11 ${(H - B) / 2})`}>{`${toon(d2.uitkomst)} ${d2.richting === "min" ? "↓" : "↑"}`}</text>
    </svg>
  );
}

/** Het verloop van één strategie: het beste hoofddoel na elke berekening, als lijntje. */
export function VerloopLijn({ verloop }: { verloop: (number | null)[] }) {
  const w = verloop.filter((x): x is number => x !== null);
  if (w.length < 2) return null;
  const [lo, hi] = [Math.min(...w), Math.max(...w)];
  const W = 120;
  const H = 26;
  const pts = verloop
    .map((x, i) => (x === null ? null : `${(i / Math.max(1, verloop.length - 1)) * W},${H - 2 - (hi > lo ? ((x - lo) / (hi - lo)) * (H - 4) : 0)}`))
    .filter(Boolean)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="opt-verloop-lijn" aria-hidden>
      <polyline points={pts} />
    </svg>
  );
}

export { getal };
