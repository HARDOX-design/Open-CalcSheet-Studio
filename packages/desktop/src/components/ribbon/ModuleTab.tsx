import RibbonGroup from "./RibbonGroup";
import RibbonButton from "./RibbonButton";
import RibbonButtonStack from "./RibbonButtonStack";
import { b2 } from "./calcIcons";
import { useModuleLint, type LintKnop } from "../../store/moduleLint";

/** Kleine knoppen na elkaar staan per drie onder elkaar, zoals in de andere tabs. */
function inStapels(knoppen: LintKnop[]): (LintKnop | LintKnop[])[] {
  const uit: (LintKnop | LintKnop[])[] = [];
  for (const k of knoppen) {
    const laatste = uit[uit.length - 1];
    if (k.klein && Array.isArray(laatste) && laatste.length < 3) laatste.push(k);
    else uit.push(k.klein ? [k] : k);
  }
  return uit;
}

function Knop({ k }: { k: LintKnop }) {
  return (
    <RibbonButton
      icon={b2(k.icoon, k.sprite ?? "calculations")}
      label={k.label}
      title={k.titel}
      size={k.klein ? "small" : "large"}
      active={k.actief}
      disabled={k.uitgeschakeld}
      onClick={k.doe}
    />
  );
}

/** Het lint van de module die openstaat: de groepen en knoppen die zijn editor aanmeldt (store/moduleLint.ts). */
export default function ModuleTab() {
  const groepen = useModuleLint((s) => s.groepen);
  return (
    <div className="ribbon-content">
      <div className="ribbon-groups">
        {groepen.map((g) => (
          <RibbonGroup key={g.label} label={g.label}>
            {inStapels(g.knoppen).map((x) =>
              Array.isArray(x) ? (
                <RibbonButtonStack key={x[0].id}>{x.map((k) => <Knop key={k.id} k={k} />)}</RibbonButtonStack>
              ) : (
                <Knop key={x.id} k={x} />
              ),
            )}
          </RibbonGroup>
        ))}
      </div>
    </div>
  );
}
