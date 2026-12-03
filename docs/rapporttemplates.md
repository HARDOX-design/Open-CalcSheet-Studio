# Rapporttemplates (Requirements)

De bladen van de extensie [Requirements](requirements.md) komen uit de bibliotheek
**Rapporttemplates** in het projectpaneel, tussen de gewichtenbibliotheek en de Library. Een
template is een kant-en-klaar begin: één blad met een voorinstelling, of meer bladen tegelijk.
Het lint heeft hier geen knoppen voor.

Niet te verwarren met de **rapportopzet** (voorblad, huisstijl, hoofdstukken van het
afgedrukte rapport, `store/rapportTemplates.ts`): die gaat over
hoe het rapport eruitziet, een rapporttemplate over welke bladen erin staan.

## Gebruiken

1. Klap in het projectpaneel **Rapporttemplates** open. De templates staan in groepen;
   **Rapporten** (de samengestelde) en **Eigen** staan open, de rest klapt u open met een klik
   op de groep.
2. Klik op een template. Er opent een vak met de uitleg en de bladen die het maakt, in
   volgorde.
3. **Toevoegen** zet de bladen achteraan in het project en opent het eerste. Dubbelklikken op
   de rij doet hetzelfde.
4. Eén keer **ongedaan maken** haalt alle bladen van het template weer weg.

Dezelfde templates staan in **Blad toevoegen**, onder de modules, en worden meegezocht met het
zoekveld.

Onder **Project** staan twee rijen die geen blad maken: **Model en bouwplaats** (het scherm
met het IFC-model en de bouwplaats, zie [plannen.md](plannen.md#model-en-bouwplaats)) en
**Normpakketten** (het venster, zie [normen.md](normen.md)).

## Ingebouwde templates

| Groep | Template | Bladen |
|---|---|---|
| Rapporten | Haalbaarheid woningbouw | PvE (sjabloon woning), oppervlakteberekening, Bbl-toets, BENG grondgebonden woning |
| Rapporten | Bouwaanvraag woning | oppervlakteberekening, Bbl-toets, BENG grondgebonden woning |
| Rapporten | Omgevingstoets graafwerk | quickscans stikstof, archeologie, ontplofbare oorlogsresten, bodem, ecologie |
| Rapporten | Uitvoering | BLVC-plan, V&G-plan |
| Rapporten | Bestek en oplevering | bestek, opleverdossier |
| Gebouw en ontwerp | Oppervlakteberekening | oppervlakteberekening |
| Gebouw en ontwerp | Programma van eisen | PvE leeg, of uit het sjabloon woning, appartement of kantoor (vier templates) |
| Gebouw en ontwerp | Bestek | planblad met de bibliotheek bestek |
| Regelgeving | Bbl-toets, nieuwbouw woonfunctie | Bbl-toets op ruimten |
| Omgeving | Stikstof-quickscan | met het sjabloon nieuwbouw, groot (utiliteitsbouw of appartementen) of verbouw (drie templates) |
| Omgeving | Archeologische toets, quickscan ontplofbare oorlogsresten, bodem-quickscan, ecologische quickscan | één quickscan met dat thema |
| Uitvoering | BLVC-plan, V&G-plan | planblad met die bibliotheek |
| Energie | BENG | grondgebonden woning, appartementengebouw of kantoor (drie templates) |
| Oplevering | Opleverdossier | opleverdossier |

Samen 25: 5 samengestelde en 20 enkele. Elke bladsoort, planbibliotheek en elk quickscanthema
heeft een template. De sjablonen (PvE, stikstof), planbibliotheken en gebouwfuncties zijn die
van de kern en van `@openaec/energie`; een template verzint geen eigen regels of eisen. Een
Bbl-template voor bestaande bouw of utiliteit is er niet, omdat het ingebouwde normpakket
alleen nieuwbouw woonfunctie dekt.

In een samengesteld template wijzen een PvE en een Bbl-toets naar de oppervlakteberekening van
hetzelfde template, ook als er al een andere in het project staat. De stikstof-quickscan in
de omgevingstoets heeft geen sjabloon: de kern kiest dan zelf op grond van de projectgegevens.

## Eigen templates

- **Een blad bewaren:** open een Requirements-blad en kies in zijn tab van het lint
  **Bewaar als template**.
- **Het rapport bewaren:** **Rapport bewaren als template** in de groep Eigen bewaart alle
  Requirements-bladen van het project, in volgorde, als één samengesteld template.

Het nieuwe template opent in de bibliotheek met de naam klaar om te wijzigen. In het vak van
een eigen template kunt u het hernoemen, verwijderen en exporteren. **Templates importeren…**
in de groep Eigen leest een bestand in.

Een eigen template neemt de inhoud van het blad mee, maar niet wat bij dit project hoort:

- de status gaat terug naar concept, revisies vallen weg, en vastgestelde onderdelen van een
  plan worden weer concept;
- de koppeling van een PvE of Bbl-toets met een oppervlakteberekening valt weg (binnen een
  bewaard rapport wordt hij bij het toepassen opnieuw gelegd);
- van een energieblad niet het adres en de plaats, van een opleverdossier niet de
  opleverdatum;
- van een quickscan alleen het thema, de uitvoering, de toelichting en de invoer van het werk
  (inzet, verstoring en dergelijke); het werkgebied en de opgehaalde gegevens komen bij het
  toepassen uit het nieuwe project.

Eigen templates staan in de **instellingen van de app** (sleutel
`requirementsRapporttemplates`), niet in het project: ze zijn er in elk project op deze
computer. Een eigen template heeft een id dat begint met `eigen-`. Een eigen template heeft
geen uitleg; de naam wordt bij het hernoemen in alle talen gelijk gezet.

## Bestand

Exporteren geeft een `.json`-bestand:

```json
{
  "soort": "openaec-rapporttemplates",
  "formaat": 1,
  "templates": [ … ]
}
```

Importeren leest zo'n bestand, of een los template (zoals de bestanden in
`requirements/templates/ingebouwd/`). Is één template in het bestand ongeldig, dan wordt het
hele bestand geweigerd, met het nummer en de reden. Ingelezen templates worden eigen
templates met een nieuw id, zodat ze nooit een ingebouwd of bestaand eigen template
vervangen.

## Formaat van een template

```json
{
  "formaat": 1,
  "id": "haalbaarheid-woningbouw",
  "groep": "rapporten",
  "naam": { "nl": "Haalbaarheid woningbouw", "en": "Feasibility, housing", "lt": "…" },
  "uitleg": { "nl": "…", "en": "…", "lt": "…" },
  "bladen": [
    { "soort": "pve", "sjabloon": "woning" },
    { "soort": "oppervlakte" },
    { "soort": "bbl" },
    { "soort": "energie", "gebouwfunctie": "residential_detached" }
  ]
}
```

| Veld | Wat |
|---|---|
| `formaat` | `1`. Een nieuwer formaat wordt geweigerd. |
| `id` | kleine letters, cijfers en streepjes; uniek. Bij een ingebouwd template gelijk aan de bestandsnaam. |
| `groep` | `rapporten`, `gebouw`, `regelgeving`, `omgeving`, `uitvoering`, `energie` of `oplevering`. Eigen templates staan altijd onder Eigen. |
| `naam`, `uitleg` | tekst per taal: `nl` en `en` verplicht, `lt` mag ontbreken (dan Engels). |
| `bladen` | 1 tot 20 bladen, in de volgorde waarin ze in het project komen. Eén blad: enkel; meer: samengesteld. |

Een blad:

| Veld | Bij soort | Wat |
|---|---|---|
| `soort` | alle | `oppervlakte`, `pve`, `bbl`, `plan`, `energie`, `oplevering` of `quickscan` |
| `naam` | alle | naam van het blad, als tekst of per taal; zonder naam de standaardnaam van de soort |
| `bibliotheek` | `plan` (verplicht) | `blvc`, `vg` of `bestek` |
| `thema` | `quickscan` (verplicht) | `stikstof`, `archeologie`, `oo`, `bodem` of `ecologie` |
| `sjabloon` | `pve`, quickscan `stikstof` | een PvE-sjabloon of stikstofsjabloon van de kern |
| `gebouwfunctie` | `energie` | een gebouwfunctie van `@openaec/energie` |
| `document` | alle | de inhoud van het blad (eigen templates); moet een object zijn, bij een quickscan of plan met hetzelfde thema of dezelfde bibliotheek |

Alles wat binnenkomt (ingebouwd, uit de instellingen, uit een bestand, via MCP) gaat door
dezelfde controle (`leesTemplate` in `requirements/templates/rapporttemplates.ts`): onbekende
velden, een onbekende groep, soort, bibliotheek, thema of gebouwfunctie, een veld bij de
verkeerde soort, ontbrekende teksten en een template groter dan 4 MB worden geweigerd, met de
reden. Of een sjabloon in de kern bestaat, blijkt bij het toepassen: eerst worden alle bladen
voorbereid, en kan één ervan niet, dan komt er niets in het project.

## Keuzes

- **Bladen in het huidige rapport.** Een project heeft één rapport; een template zet zijn
  bladen achteraan in het huidige project, als één stap in de geschiedenis. Een nieuw project
  beginnen met een template is: nieuw project, dan het template.
- **Gebundeld, niet opgehaald.** De ingebouwde templates zitten in de app
  (`requirements/templates/ingebouwd/*.json`, ingelezen in `ingebouwd.ts`). Ze verwijzen naar
  bladsoorten en sjablonen van de kern die bij deze app-versie hoort; een template van elders
  kan naar iets wijzen dat deze versie niet kent. Wat een bureau zelf wil, gaat via eigen
  templates en een bestand.
- **Geen tweede kiezer.** Blad toevoegen toont dezelfde templates als de bibliotheek.

## Een template toevoegen aan de app

Zet een bestand `<id>.json` in `packages/desktop/src/requirements/templates/ingebouwd/` (JSON,
inspringing 2), importeer het in `ingebouwd.ts` op de plek waar het in de bibliotheek moet
staan, en draai `node scripts/check-rapporttemplates.mjs`.

## MCP

| Tool | REST | Wat |
|---|---|---|
| `requirements_templates_list` | `GET /api/v1/requirements/templates` | ingebouwde en eigen templates, met hun bladen; filter op `group`, teksten in `language` (nl, en, lt) |
| `requirements_template_apply` | `POST /api/v1/requirements/templates/{id}/apply` | voegt de bladen toe als één stap ongedaan maken en geeft hun ids |

Ze draaien alleen in de app, zoals de andere Requirements-tools (zie [mcp.md](mcp.md#tools)).

## Talen

Namen en uitleg van de templates en de teksten van de bibliotheek zijn er in het Nederlands,
Engels en Litouws (namespace `rapporttemplates`). De Litouwse teksten zijn niet nagelezen.

## Controle

`scripts/check-rapporttemplates.mjs`: elk ingebouwd template is geldig en maakt de juiste
bladen met hun voorinstelling als één stap; een template dat niet kan, verandert niets; eigen
templates bewaren, lezen, hernoemen, verwijderen, exporteren en importeren; ongeldige invoer
wordt geweigerd; de MCP-tools; en het lint heeft geen tab Requirements meer.
