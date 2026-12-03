import { useTranslation } from "react-i18next";
import i18next from "../../i18n/config";
import Icoon from "../../components/Icoon";
import { useEigenTemplates } from "./eigenTemplates";
import { voegTemplateToe } from "./inApp";
import { GROEPEN, INGEBOUWD, inTaal, isEigen, type RapportTemplate } from "./rapporttemplates";
import { templateIcoon, templatePast } from "./templateTeksten";
import "./RapporttemplatesSectie.css";

/**
 * De rapporttemplates in Blad toevoegen (components/calc/ModuleKiezer.tsx): dezelfde templates
 * als in de bibliotheek in het projectpaneel, als tegels per groep, met het zoekveld van het
 * scherm. Een klik kiest, een dubbelklik, Enter of Toevoegen past het template toe.
 */

/** Het voorvoegsel van een keuze in de kiezer; de rest is het id van het template. */
export const TEMPLATE_KEUZE = "rapporttemplate:";

/** Het template achter een keuze uit de kiezer, of undefined. */
export function templateVanKeuze(keuze: string): RapportTemplate | undefined {
  if (!keuze.startsWith(TEMPLATE_KEUZE)) return undefined;
  const id = keuze.slice(TEMPLATE_KEUZE.length);
  return [...INGEBOUWD, ...useEigenTemplates.getState().lijst].find((t) => t.id === id);
}

/** Past de gekozen template toe; een fout komt als melding, het project blijft dan zoals het was. */
export async function voegKeuzeToe(keuze: string): Promise<void> {
  const tpl = templateVanKeuze(keuze);
  if (!tpl) return;
  try {
    await voegTemplateToe(tpl);
  } catch (err) {
    alert(i18next.t("rapporttemplates:fout", { fout: (err as Error)?.message ?? String(err) }));
  }
}

/** De templates die bij de zoektekst passen, per groep (eigen als laatste). */
function useGevonden(zoek: string) {
  const { t, i18n } = useTranslation("rapporttemplates");
  const eigen = useEigenTemplates((s) => s.lijst);
  return [...GROEPEN, "eigen" as const]
    .map((g) => ({ g, lijst: (g === "eigen" ? eigen : INGEBOUWD.filter((x) => x.groep === g && !isEigen(x))).filter((x) => templatePast(x, zoek, t, i18n.language)) }))
    .filter((x) => x.lijst.length > 0);
}

/** Of er templates bij de zoektekst passen; dan is "niets gevonden" in de kiezer niet waar. */
export const useTemplateTreffers = (zoek: string) => useGevonden(zoek).length > 0;

export default function TemplateKiezer({ zoek, gekozen, onKies, onVoegToe }: {
  zoek: string;
  gekozen: string | null;
  onKies: (keuze: string, naam: string) => void;
  onVoegToe: (keuze: string, naam: string) => void;
}) {
  const { t, i18n } = useTranslation("rapporttemplates");
  const taal = i18n.language;
  const groepen = useGevonden(zoek);
  if (groepen.length === 0) return null;
  const aantal = groepen.reduce((s, x) => s + x.lijst.length, 0);

  return (
    <section className="mk-groep mk-niveau-0">
      <h3>{t("kiezer.kop")} <span className="mk-aantal">{aantal}</span></h3>
      <p className="mk-norm-uitleg">{t("kiezer.uitleg")}</p>
      {groepen.map(({ g, lijst }) => (
        <section key={g} className="mk-groep mk-niveau-1">
          <h4>{t(`groep.${g}`)} <span className="mk-aantal">{lijst.length}</span></h4>
          <div className="mk-tegels">
            {lijst.map((x) => {
              const keuze = `${TEMPLATE_KEUZE}${x.id}`;
              const naam = inTaal(x.naam, taal);
              const icoon = templateIcoon(x);
              return (
                <button key={x.id} type="button" className={`mk-tegel rt-tegel${gekozen === keuze ? " gekozen" : ""}`}
                  aria-pressed={gekozen === keuze}
                  title={[naam, inTaal(x.uitleg, taal)].filter(Boolean).join("\n")}
                  onClick={() => onKies(keuze, naam)}
                  onDoubleClick={() => onVoegToe(keuze, naam)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onVoegToe(keuze, naam);
                    }
                  }}>
                  <span className="mk-kop">
                    <Icoon id={icoon.id} uit={icoon.uit} />
                    <span className="mk-naam">{naam}</span>
                  </span>
                  <span className="mk-onder zonder-stip">
                    <span className="mk-status">{t("aantalBladen", { count: x.bladen.length })}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </section>
  );
}
