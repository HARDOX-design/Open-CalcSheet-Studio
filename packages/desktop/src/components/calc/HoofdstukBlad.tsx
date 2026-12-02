import { useEffect, useMemo } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useProjectStore, type Exemplaar } from "../../store/projectStore";
import {
  alsPlekBlad, blokkenVan, heeftHoofdstukPlek, hoofdstukMetFormulier, vulHoofdstukPlekken, zelfdeInhoud, type PlekStuk,
} from "../../rapport/hoofdstukPlek";
import { stukkenPerHoofdstuk } from "../rapport/afdruk/Knopen";
import { VasteEenheden } from "../rapport/afdruk/raster";
import { useRapportBureau, weergaveZonderBladen, type WeergaveInvoer } from "../rapport/afdruk/useRapportWeergave";
import { useBeeldEenheden } from "./useBeeldEenheden";

/**
 * De hoofdstukken van het rapport als html, voor een blad met de plek van een hoofdstuk
 * (rapport/hoofdstukPlek.ts): dezelfde stukken als in het rapport (Knopen.tsx), gemaakt uit
 * de gegevens van het rapport en het project, in de taal van het rapport.
 *
 * Eén keer per stand van het project, voor alle bladen samen: het scherm, de afdruk en de
 * inhoudsopgave vragen het elk.
 */
let laatst: { invoer: WeergaveInvoer; stukken: Map<string, PlekStuk[]> } | null = null;

function zelfde(a: WeergaveInvoer, b: WeergaveInvoer): boolean {
  return a.rapport === b.rapport && a.gegevens === b.gegevens && a.projectNaam === b.projectNaam
    && a.exemplaren === b.exemplaren && a.bureau === b.bureau && a.eenheden === b.eenheden;
}

/** De stukken van elk hoofdstuk als html, op het anker van het hoofdstuk. */
export function hoofdstukStukkenHtml(invoer: WeergaveInvoer): Map<string, PlekStuk[]> {
  if (laatst && zelfde(laatst.invoer, invoer)) return laatst.stukken;
  const w = weergaveZonderBladen(invoer);
  const uit = new Map<string, PlekStuk[]>();
  for (const [anker, stukken] of stukkenPerHoofdstuk(w)) {
    uit.set(anker, stukken.map((s) => ({
      sleutel: s.sleutel,
      nieuwePagina: s.nieuwePagina,
      // Buiten de app om leest een haak op de store de beginstand: het stelsel gaat mee.
      html: renderToStaticMarkup(<VasteEenheden.Provider value={w.eenheden}>{s.inhoud}</VasteEenheden.Provider>),
    })));
  }
  laatst = { invoer, stukken: uit };
  return uit;
}

/** De stand van het project voor de hoofdstukken; null zolang `nodig` onwaar is. */
function useWeergaveInvoer(nodig: boolean): WeergaveInvoer | null {
  const rapport = useProjectStore((s) => (nodig ? s.rapport : null));
  const gegevens = useProjectStore((s) => (nodig ? s.gegevens : null));
  const projectNaam = useProjectStore((s) => s.projectNaam);
  const exemplaren = useProjectStore((s) => (nodig ? s.exemplaren : null));
  const bureau = useRapportBureau();
  const eenheden = useBeeldEenheden();
  return useMemo(
    () => (rapport && gegevens && exemplaren ? { rapport, gegevens, projectNaam, exemplaren, bureau, eenheden } : null),
    [rapport, gegevens, projectNaam, exemplaren, bureau, eenheden],
  );
}

/** Vult de plekken van hoofdstukken in de rekentekst of uitwerking van bladen, voor de inhoudsopgave. */
export function bladenMetHoofdstukken<B extends Pick<Exemplaar, "source">>(bladen: readonly B[], invoer: WeergaveInvoer): B[] {
  if (!bladen.some((b) => heeftHoofdstukPlek(b.source))) return [...bladen];
  const stukken = hoofdstukStukkenHtml(invoer);
  const blokken = blokkenVan(bladen.map((b) => b.source));
  return bladen.map((b) => (heeftHoofdstukPlek(b.source) ? { ...b, source: vulHoofdstukPlekken(b.source, (a) => stukken.get(a), blokken) } : b));
}

/**
 * De uitwerking van een blad met de plek van een hoofdstuk erin: de plek gevuld met dat
 * hoofdstuk, zoals het rapport het toont. Op het scherm en op papier hetzelfde; een wijziging
 * in het formulier staat er meteen.
 */
export function useHoofdstukPlekken(html: string): string {
  const metPlek = heeftHoofdstukPlek(html);
  const invoer = useWeergaveInvoer(metPlek);
  return useMemo(() => {
    if (!invoer) return html;
    const stukken = hoofdstukStukkenHtml(invoer);
    // Wat de blokken van alle canvasbladen samen tonen: een blok wordt op het scherm los getekend.
    const blokken = blokkenVan(invoer.exemplaren.map((e) => e.source));
    return vulHoofdstukPlekken(html, (a) => stukken.get(a), blokken);
  }, [html, invoer]);
}

/** De stand van het project voor de inhoudsopgave; null zolang `nodig` onwaar is. */
export { useWeergaveInvoer };

/**
 * Stille opwaardering van een geopend project: een hoofdstukblad van vóór de plek (de opmaak
 * van het hoofdstuk als kopie in zijn tekst) wordt een blad met een plek, als de kopie precies
 * toont wat het hoofdstuk uit de gegevens van het rapport toont (zelfdeInhoud). Dan gaat er
 * niets verloren en is het blad meteen via het formulier te bewerken. Wijkt de kopie af (met
 * de hand aangepast), dan blijft hij staan; het formulier biedt dan koppelen aan.
 *
 * Buiten de geschiedenis en zonder het project als gewijzigd te merken: het project zelf
 * verandert niet, alleen de vorm van het blad.
 */
export function useHoofdstukOpwaardering(): void {
  const projectId = useProjectStore((s) => s.projectId);
  const bureau = useRapportBureau();
  const eenheden = useBeeldEenheden();
  useEffect(() => {
    const s = useProjectStore.getState();
    const kopieen = s.exemplaren.flatMap((e) => {
      const h = hoofdstukMetFormulier(e.source);
      return h?.letterlijk ? [{ id: e.id, anker: h.anker, source: e.source }] : [];
    });
    if (kopieen.length === 0) return;
    const stukken = hoofdstukStukkenHtml({ rapport: s.rapport, gegevens: s.gegevens, projectNaam: s.projectNaam, exemplaren: s.exemplaren, bureau, eenheden });
    const nieuw = new Map<string, string>();
    for (const k of kopieen) {
      const eigen = stukken.get(k.anker);
      if (eigen?.length && zelfdeInhoud(k.source, eigen)) nieuw.set(k.id, alsPlekBlad(k.source, k.anker));
    }
    if (nieuw.size === 0) return;
    useProjectStore.setState((st) => ({ exemplaren: st.exemplaren.map((e) => (nieuw.has(e.id) && e.source === kopieen.find((k) => k.id === e.id)?.source ? { ...e, source: nieuw.get(e.id)! } : e)) }));
  }, [projectId, bureau, eenheden]);
}
