# Staalverbindingen

Modules voor staalverbindingen volgens NEN-EN 1993-1-8 met de Nederlandse nationale
bijlage (γ<sub>M0</sub> = 1,0 en γ<sub>M2</sub> = 1,25). Het zijn gewone rekenbladen in de
rekentaal; ze staan in de catalogus onder *Staal* en hebben de status *controleren*.
Dit document zegt per module wat het blad toetst, wat erbuiten valt en hoe de
uitkomsten zich verhouden tot gepubliceerde, uitgewerkte rekenvoorbeelden.

| Module | Blad | Toetst |
|---|---|---|
| Geboute trekverbinding | `templates/trekstaaf-bouten.ts` | boutgroep op afschuiving en stuik, bruto en netto doorsnede, blokafscheuring, afstanden |
| Hoeklassen | `templates/hoeklassen.ts` | richtingsmethode en vereenvoudigde methode, keeldoorsnede en lengte |

## De vergelijking

Elk voorbeeld gaat met de invoer uit de publicatie door het blad. De tabellen hieronder
komen uit `scripts/check-staalverbindingen.mjs`; die controle zakt als een uitkomst meer
dan 2 % van het gedrukte getal afwijkt, of als deze tabellen niet meer gelijk zijn aan
wat het blad geeft (`--bewaar` schrijft ze opnieuw). Een afwijking boven 2 % staat er
alleen als *verklaard*: het blad moet dan het getal geven dat in het script met de hand
is uitgerekend, en de reden staat erbij.

De referentie is steeds een publicatie, genoemd met titel, auteur of instituut, jaar en
het nummer van het voorbeeld:

| Kenmerk | Publicatie |
|---|---|
| [JRC] | *Eurocodes: Background & Applications. Design of Steel Buildings. Worked Examples*, M. Veljkovic e.a., JRC Science and Policy Report EUR 27346 EN, 2015; hoofdstuk 2 (F. Wald) |
| [SBE-M4] | *Steel Buildings in Europe, Multi-Storey Steel Buildings, Part 4: Detailed Design*, CTICM en SCI, 2010; bijlage A.6 |
| [SBE-S5] | *Steel Buildings in Europe, Single-Storey Steel Buildings, Part 5: Detailed Design of Trusses*, CTICM en SCI, 2010; bijlage B |
| [P364] | M.E. Brettle, *Steel Building Design: Worked Examples – Open Sections*, SCI Publication P364, 2009; voorbeeld 17 en 18 |
| [SSSS] | J.Y.R. Liew, *Design Guide for Buildable Steel Connections*, Singapore Structural Steel Society, 2019; voorbeeld 1 |

Twee dingen komen in bijna elke vergelijking terug:

- **De treksterkte.** Het blad neemt f<sub>u</sub> uit tabel 3.1 van EN 1993-1-1 (S355:
  490 N/mm²). Een bron die met 470 of 510 N/mm² rekent, is nagerekend met de keuze
  *Andere, eigen waarden*.
- **Partiële factoren van een ander land.** Rekent de bron de netto doorsnede met
  γ<sub>M2</sub> = 1,1, dan is het gedrukte getal omgerekend naar 1,25; de rij staat dan
  als verklaard.

## Geboute trekverbinding

**Het blad.** Een trekstaaf met bouten aan een schetsplaat: een strip, of een hoekstaal
dat met één been is aangesloten; één staaf, of twee gelijke staven aan weerszijden van
de schetsplaat (dubbelsnedig). Bouten M12 tot M36 in de klassen 4.6 tot 10.9, op
afschuiving en stuik (categorie A).

- **Boutgroep (3.6.1, 3.7, 3.8).** F<sub>v,Rd</sub> per afschuifvlak uit tabel 3.4, met
  β<sub>Lf</sub> voor een verbinding langer dan 15d. De stuik per bout is de kleinste van
  staaf en schetsplaat; de eindbout van de staaf is in de schetsplaat een binnenbout en
  omgekeerd. Is de afschuiving van elke bout ten minste zijn stuik, dan telt de som van
  de stuikweerstanden; anders het aantal bouten maal de kleinste weerstand. Eén bout in
  een enkelsnedige verbinding: stuik begrensd volgens 3.6.1(10).
- **Doorsnede.** Bruto N<sub>pl,Rd</sub> en netto N<sub>u,Rd</sub> volgens 6.2.3 van
  EN 1993-1-1; een hoekstaal aan één been volgens 3.10.3 (één, twee of drie en meer
  bouten, met β<sub>2</sub> en β<sub>3</sub> uit tabel 3.8).
- **Blokafscheuring (3.10.2).** In de strip het blok tussen de buitenste boutlijnen, in
  het hoekstaal het excentrische blok naar de vrije rand (met de factor 0,5), en in de
  schetsplaat het blok rond de boutgroep.
- **Afstanden.** De kleinste eind-, rand- en hartafstanden uit tabel 3.3.

**Buiten het blad:** de doorsnede en de stabiliteit van de schetsplaat zelf, de
aansluiting van de schetsplaat aan de constructie, voorgespannen bouten (categorie B en
C), vulplaten (3.6.1(12)), de grootste afstanden uit tabel 3.3, vermoeiing en brand.

<!-- tabel:trekstaaf -->
**T1 — hoekstaal met één been aan een schetsplaat.** [SBE-M4] bijlage A.6, p. 4-98 t/m 4-103. L120×80×12 (A = 2270 mm²) in S275, schetsplaat 15 mm, 3 × M20 8.8, d_0 = 22, e_1 = 50, p_1 = 80, e_2 = 80 mm, N_Ed = 250 kN.

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| F_v,Rd per bout | 94,08 kN | 94,08 kN | +0,0 % | |
| boutgroep | 282 kN | 282,2 kN | +0,1 % | |
| stuik hoekstaal, eindbout | 156,9 kN | 156,4 kN | −0,3 % | |
| stuik hoekstaal, binnenbout | 198,1 kN | 198,6 kN | +0,2 % | |
| β_3 | 0,59 | 0,5909 | +0,2 % | |
| A_net | 2006 mm² | 2006 mm² | +0,0 % | |
| N_u,Rd (3.13) | 407 kN | 407,8 kN | +0,2 % | |

**T2 — strip 210 × 12 met acht bouten in twee lijnen.** [P364] voorbeeld 17 en 18, p. 181–199. f_y = 355, f_u = 470 N/mm², aangesloten deel 14,2 mm, 2 × 4 M24 8.8, d_0 = 26, e_1 = 50, p_1 = 80, p_2 = 100 mm (e_2 = 55 mm).

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| stuik strip, eindbout | 173 kN | 173,5 kN | +0,3 % | |
| stuik strip, binnenbout | 211 kN | 210 kN | −0,5 % | |
| F_v,Rd per bout | 110 kN | 135,6 kN | +23,2 % | Verklaard: de bron heeft een vulplaat van 25 mm en rekent met β_p = 0,81 (3.6.1(12)); het blad kent geen vulplaten: 110/0,81 = 135,8 kN. |
| N_pl,Rd | 895 kN | 894,6 kN | −0,0 % | |
| A_net | 1896 mm² | 1896 mm² | +0,0 % | |
| N_u,Rd (6.7) | 729 kN | 641,6 kN | −12,0 % | Verklaard: de bron rekent de netto doorsnede met γ_M2 = 1,1 (nationale bijlage van de bron); met 1,25 is het 729·1,1/1,25 = 641,5 kN. |
| A_nt | 888 mm² | 888 mm² | +0,0 % | |
| A_nv | 4776 mm² | 4776 mm² | −0,0 % | |
| V_eff,1,Rd (3.9) | 1358 kN | 1313 kN | −3,3 % | Verklaard: de bron rekent de trekterm met γ_M2 = 1,1; met 1,25 is het 333,9 + 978,9 = 1312,8 kN. |

**T3 — dubbel hoekstaal om een schetsplaat.** [JRC] par. 2.1.8, p. 95–97. 2 × L80×6 (A = 935 mm² per hoekstaal), f_u = 510 N/mm², schetsplaat 8 mm, 5 × M20 6.8 dubbelsnedig, d_0 = 22, e_1 = 40, p_1 = 70, e_2 = 35 mm, N_Ed = 580 kN.

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| stuik schetsplaat, eindbout | 98,9 kN | 98,91 kN | +0,0 % | |
| stuik schetsplaat, binnenbout | 132,4 kN | 132,3 kN | −0,1 % | |
| afschuiving per bout, twee vlakken | 141,1 kN | 117,6 kN | −16,7 % | Verklaard: de bron rekent klasse 6.8 met α_v = 0,6; tabel 3.4 geeft voor 6.8 met de draad in het afschuifvlak α_v = 0,5. |
| boutgroep | 595 kN | 494,5 kN | −16,9 % | Verklaard: met α_v = 0,5 is de afschuiving kleiner dan de stuik van de binnenbouten, en dan telt 3.7 het aantal bouten maal de kleinste weerstand: 5·98,9 = 494,5 kN. De bron noemt dit getal zelf als alternatief. |
| N_u,Rd per hoekstaal | 294,9 kN | 181,7 kN | −38,4 % | Verklaard: de bron rekent het paar als symmetrisch aangesloten (0,9·A_net·f_u/γ_M2 = 589,7 kN voor twee); het blad rekent elk hoekstaal als met één been aangesloten (3.10.3, β_3 = 0,55). |
<!-- /tabel:trekstaaf -->

## Hoeklassen

**Het blad.** Eén hoeklas of een dubbele hoeklas van gelijke lassen met gelijke benen.
De belasting staat op de lasgroep: trek of druk in de aangesloten plaat, afschuiving
langs de las, afschuiving dwars op de aangesloten plaat, en een moment in het vlak van
die plaat, dat de kracht per lengte lineair over de las laat verlopen. Het blad toetst
het zwaarste einde van de zwaarste las.

- **Richtingsmethode (4.5.3.2).** Een kracht langs een van de benen geeft op de
  keeldoorsnede σ<sub>⊥</sub> = τ<sub>⊥</sub> = n/(√2·a); twee krachten langs de twee
  benen tellen in σ<sub>⊥</sub> op en in τ<sub>⊥</sub> af. Getoetst zijn de
  vergelijkingsspanning tegen f<sub>u</sub>/(β<sub>w</sub>·γ<sub>M2</sub>) en
  σ<sub>⊥</sub> tegen 0,9·f<sub>u</sub>/γ<sub>M2</sub>.
- **Vereenvoudigde methode (4.5.3.3).** De resultante per lengte tegen
  F<sub>w,Rd</sub> = f<sub>vw,d</sub>·a. Deze methode is nooit gunstiger dan de
  richtingsmethode; het script loopt dat na.
- **Welke methode beslist** kiest de gebruiker; de andere staat erbij ter vergelijking.
- **Lengte en keeldoorsnede.** Zonder volle keeldoorsnede aan de einden rekent het blad
  met l − 2a; de lengte is ten minste 30 mm en 6a, de keeldoorsnede ten minste 3 mm; een
  overlapnaad langer dan 150a krijgt β<sub>Lw,1</sub> (4.11).

**Buiten het blad:** de sterkte van de aangesloten platen zelf, lassen met ongelijke
benen, stompe lassen, lasgroepen met een andere vorm dan één of twee evenwijdige lassen,
vermoeiing en brand.

<!-- tabel:hoeklassen -->
**H1 — strip met dubbele hoeklas onder afschuiving en moment.** [JRC] par. 2.2.8, p. 105–107. S235, a = 4 mm, twee lassen van 140 mm, V = 30 kN langs de las, M = 1,5 kNm.

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| σ_⊥ | 40,6 N/mm² | 40,59 N/mm² | −0,0 % | |
| τ_⊥ | 40,6 N/mm² | 40,59 N/mm² | −0,0 % | |
| τ_∥ | 26,8 N/mm² | 26,79 N/mm² | −0,1 % | |
| vergelijkingsspanning (4.1) | 93,5 N/mm² | 93,5 N/mm² | −0,0 % | |
| grenswaarde f_u/(β_w·γ_M2) | 360 N/mm² | 360 N/mm² | +0,0 % | |
| grenswaarde voor σ_⊥ | 288 N/mm² | 259,2 N/mm² | −10,0 % | Verklaard: de bron laat de factor 0,9 uit (4.1) weg; het blad rekent met 0,9·f_u/γ_M2. |

**H2 — schetsplaat op een lijf, dubbele hoeklas onder N, V en M.** [SBE-S5] bijlage B, par. 2, p. 5-82 t/m 5-86. f_u = 510 N/mm², β_w = 0,8 (zoals de bron), twee lassen van 580 mm, N = −152,83 kN, V = 674,47 kN, M = 4,585 kNm; nagerekend met a = 4 mm.

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| a·σ_⊥ | 122,1 N/mm | 122,1 N/mm | −0,0 % | |
| a·τ_∥ | 581,4 N/mm | 581,4 N/mm | −0,0 % | |
| benodigde a, richtingsmethode (UC·a) | 2,03 mm | 2,032 mm | +0,1 % | |

**H3 — strip met dubbele hoeklas, vereenvoudigde methode.** [SSSS] par. 2.3.3, voorbeeld 1, toets 4, p. 29–30. f_u = 470 N/mm², β_w = 0,9, a = 3,5 mm, twee lassen van 345 mm, V = 100 kN langs de las, M = 16,5 kNm.

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| kracht langs de las | 145 N/mm | 144,9 N/mm | −0,0 % | |
| kracht dwars op de las, uit M | 416 N/mm | 415,9 N/mm | −0,0 % | |
| resultante F_w,Ed | 440 N/mm | 440,4 N/mm | +0,1 % | |
| F_w,Rd | 840 N/mm | 844,2 N/mm | +0,5 % | |

**H4 — flanklassen van een dubbel hoekstaal, benodigde lengte.** [JRC] par. 2.2.6, p. 103. S235, a = 4 mm, twee lassen; de bron vindt 65,3 mm voor 108,5 kN en 175,3 mm voor 291,5 kN. Met die lengte is de UC 1,00.

| Grootheid | Referentie | Blad | Afwijking | Opmerking |
|---|---|---|---|---|
| UC bij l = 65,3 mm en 108,5 kN | 1 | 0,9993 | −0,1 % | |
| UC bij l = 175,3 mm en 291,5 kN | 1 | 1 | +0,0 % | |
<!-- /tabel:hoeklassen -->

## Wat geen van de bladen doet

- De stijfheid en de classificatie van een verbinding (hoofdstuk 5 en 6.3).
- Vermoeiing (EN 1993-1-9), brand (EN 1993-1-2) en aardbeving.
- De keuze van de belastingcombinatie: de rekenwaarden van de krachten zijn invoer.
