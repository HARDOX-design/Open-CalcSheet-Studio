/**
 * De huisstijlpakketten van de gebruiker en welke er nu geldt. Bewaard in de instellingen,
 * niet in een project: een pakket draagt letters en briefpapier en is van het bureau.
 *
 * Waar een pakket vandaan komt (een map op schijf, of de klantomgeving) weet alleen wie het
 * ophaalt; hier komt het klaar binnen.
 */
import { create } from "zustand";
import { getSetting, setSetting } from "../store";
import { letterFamilie, normaliseerPakket, type Huisstijlpakket } from "../rapport/huisstijlPakket";

const SLEUTEL = "huisstijlen";

interface Huisstijlen {
  pakketten: Huisstijlpakket[];
  /** De slug van het pakket dat geldt; leeg is de gewone opmaak van de app. */
  gekozen: string;
  /** Een nieuw pakket vervangt het pakket met dezelfde slug, en geldt meteen. */
  voegToe: (p: Huisstijlpakket) => void;
  kies: (slug: string) => void;
  verwijder: (slug: string) => void;
}

const BEGIN: Huisstijlpakket[] = [];

export const useHuisstijlen = create<Huisstijlen>((set) => ({
  pakketten: BEGIN,
  gekozen: "",
  voegToe: (p) => set((s) => ({ pakketten: [...s.pakketten.filter((x) => x.slug !== p.slug), p], gekozen: p.slug })),
  kies: (slug) => set({ gekozen: slug }),
  verwijder: (slug) => set((s) => ({ pakketten: s.pakketten.filter((x) => x.slug !== slug), gekozen: s.gekozen === slug ? "" : s.gekozen })),
}));

/** Het pakket dat nu geldt. */
export const useHuisstijl = (): Huisstijlpakket | null => useHuisstijlen((s) => s.pakketten.find((p) => p.slug === s.gekozen) ?? null);

const geladen = new Set<string>();

/** De letters van een pakket bij de browser aanmelden; één keer per letter. */
export function laadLetters(p: Huisstijlpakket): void {
  if (typeof FontFace === "undefined") return;
  for (const [letter, data] of Object.entries(p.letters)) {
    const familie = letterFamilie(p, letter);
    const sleutel = `${familie}|${data.length}`;
    if (geladen.has(sleutel)) continue;
    geladen.add(sleutel);
    // Als bytes: een data-adres houdt het beveiligingsbeleid van de app tegen.
    const f = new FontFace(familie, Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (c) => c.charCodeAt(0)));
    document.fonts.add(f);
    f.load().catch((err) => console.error(`Letter ${letter} laden mislukt:`, err));
  }
}

const laadGekozen = () => {
  const s = useHuisstijlen.getState();
  const p = s.pakketten.find((x) => x.slug === s.gekozen);
  if (p) laadLetters(p);
};

void getSetting<unknown>(SLEUTEL, null).then((x) => {
  const o = x && typeof x === "object" ? (x as { pakketten?: unknown; gekozen?: unknown }) : {};
  // Wat de gebruiker intussen al koos, wint.
  if (useHuisstijlen.getState().pakketten === BEGIN && Array.isArray(o.pakketten)) {
    useHuisstijlen.setState({ pakketten: o.pakketten.map(normaliseerPakket).filter((p): p is Huisstijlpakket => p !== null), gekozen: typeof o.gekozen === "string" ? o.gekozen : "" });
  }
  laadGekozen();
  useHuisstijlen.subscribe((s) => {
    laadGekozen();
    void setSetting(SLEUTEL, { pakketten: s.pakketten, gekozen: s.gekozen });
  });
});
