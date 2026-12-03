import { useTranslation } from "react-i18next";
import RibbonGroup from "./RibbonGroup";
import RibbonButton from "./RibbonButton";
import RibbonButtonStack from "./RibbonButtonStack";
import { b2 } from "./calcIcons";
import { useProjectStore } from "../../store/projectStore";
import { BOUWMODEL_ID } from "../../store/bouwmodel";
import { THEMAS } from "../../store/quickscanBlad";
import { useNormpakkettenVenster } from "../../requirements/normen/NormpakkettenVenster";

const modelIcon = b2("view.orbit", "standard");
const oppervlakteIcon = b2("assistant.floorplan");
const pveIcon = b2("report.check-block");
const bestekIcon = b2("report.template", "standard");
const bblIcon = b2("report.validate");
const normIcon = b2("symbol.library-settings");
const quickscanIcon = b2("view.search", "standard");
const planIcon = b2("project.properties", "standard");
const energieIcon = b2("ventilation.balanced");
const opleverIcon = b2("file.structure");

/**
 * Tab Requirements: de bladen van de extensie Requirements (docs/requirements.md). Elke knop
 * zet een nieuw blad achteraan in het project en opent het; de editor van dat blad krijgt
 * daarna een eigen tab in het lint (ModuleTab). "Model en bouwplaats" opent het scherm
 * van het bouwmodel, "Normpakketten" het venster met de normpakketten van het project.
 */
export default function RequirementsTab() {
  const { t } = useTranslation("ribbon");
  const s = useProjectStore.getState;

  return (
    <div className="ribbon-content">
      <div className="ribbon-groups">
        <RibbonGroup label={t("requirements.groep.gebouw")}>
          <RibbonButton icon={modelIcon} label={t("requirements.model")} title={t("requirements.modelTitel")} size="large"
            onClick={() => s().selecteer(BOUWMODEL_ID)} />
          <RibbonButton icon={oppervlakteIcon} label={t("requirements.oppervlakte")} title={t("requirements.oppervlakteTitel")} size="large"
            onClick={() => s().voegOppervlakteToe()} />
          <RibbonButton icon={pveIcon} label={t("requirements.pve")} title={t("requirements.pveTitel")} size="large"
            onClick={() => s().voegPveToe()} />
          <RibbonButton icon={bestekIcon} label={t("requirements.bestek")} title={t("requirements.bestekTitel")} size="large"
            onClick={() => s().voegPlanToe("bestek")} />
        </RibbonGroup>
        <RibbonGroup label={t("requirements.groep.regelgeving")}>
          <RibbonButton icon={bblIcon} label={t("requirements.bbl")} title={t("requirements.bblTitel")} size="large"
            onClick={() => s().voegBblToe()} />
          <RibbonButton icon={normIcon} label={t("requirements.normpakketten")} title={t("requirements.normpakkettenTitel")} size="large"
            onClick={() => useNormpakkettenVenster.setState({ open: true })} />
        </RibbonGroup>
        <RibbonGroup label={t("requirements.groep.omgeving")}>
          <RibbonButtonStack>
            {THEMAS.slice(0, 3).map((thema) => (
              <RibbonButton key={thema} icon={quickscanIcon} label={t(`requirements.${thema}`)} size="small"
                title={t("requirements.quickscanTitel", { thema: t(`requirements.${thema}`) })}
                onClick={() => s().voegQuickscanToe(thema)} />
            ))}
          </RibbonButtonStack>
          <RibbonButtonStack>
            {THEMAS.slice(3).map((thema) => (
              <RibbonButton key={thema} icon={quickscanIcon} label={t(`requirements.${thema}`)} size="small"
                title={t("requirements.quickscanTitel", { thema: t(`requirements.${thema}`) })}
                onClick={() => s().voegQuickscanToe(thema)} />
            ))}
          </RibbonButtonStack>
        </RibbonGroup>
        <RibbonGroup label={t("requirements.groep.uitvoering")}>
          <RibbonButton icon={planIcon} label={t("requirements.blvc")} title={t("requirements.blvcTitel")} size="large"
            onClick={() => s().voegPlanToe("blvc")} />
          <RibbonButton icon={planIcon} label={t("requirements.vg")} title={t("requirements.vgTitel")} size="large"
            onClick={() => s().voegPlanToe("vg")} />
        </RibbonGroup>
        <RibbonGroup label={t("requirements.groep.energie")}>
          <RibbonButton icon={energieIcon} label={t("requirements.energie")} title={t("requirements.energieTitel")} size="large"
            onClick={() => s().voegEnergieToe()} />
        </RibbonGroup>
        <RibbonGroup label={t("requirements.groep.oplevering")}>
          <RibbonButton icon={opleverIcon} label={t("requirements.oplevering")} title={t("requirements.opleveringTitel")} size="large"
            onClick={() => s().voegOpleveringToe()} />
        </RibbonGroup>
      </div>
    </div>
  );
}
