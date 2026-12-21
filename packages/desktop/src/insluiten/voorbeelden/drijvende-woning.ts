/**
 * Lesblad: de diepgang en de stabiliteit van een drijvende woning op een betonnen bak.
 *
 * Bedoeld om in te sluiten op een leerpagina (docs/insluiten.md): de lezer verandert de
 * maten en gewichten en ziet de woning in de doorsnede dieper zakken of scheef gaan.
 *
 * Alleen natuurkunde: de wet van Archimedes voor de diepgang, en het metacentrum voor de
 * aanvangsstabiliteit (GM = KB + BM − KG, met BM = I/V). Geen toets aan een norm: de eisen
 * aan vrijboord en scheefstand verschillen per project en staan er niet in. Alle
 * gewichten en hoogten zijn invoer.
 */

export const drijvendeWoning = `"Drijvende woning — diepgang en stabiliteit

'<i>Een woning op een holle betonnen bak drijft omdat de bak evenveel water opzij duwt als de hele woning weegt. Verander hieronder de maten en de gewichten en kijk wat er met de diepgang, het vrijboord en de scheefstand gebeurt. De tekening beweegt mee.</i>

# 1. Invoer

## 1.1 De betonnen bak

L = ?{12}*(m)', lengte van de bak'
B = ?{7}*(m)', breedte van de bak'
H = ?{2}*(m)', hoogte van de bak'
t_w = ?{200}*(mm)', dikte van de wanden'
t_v = ?{250}*(mm)', dikte van de bodem'
γ_b = ?{25}*(kN/m^3)', volumegewicht van gewapend beton'

## 1.2 De woning en de belasting

G_op = ?{350}*(kN)', gewicht van de woning op de bak'
z_op = ?{3.2}*(m)', hoogte van het zwaartepunt van de woning, gemeten vanaf de onderkant van de bak'
q = ?{1}*(kN/m^2)', gelijkmatig verdeelde last op de vloer: inrichting en bewoners'
P = ?{20}*(kN)', extra last aan één kant, bijvoorbeeld een groep mensen op het terras'
e = ?{3}*(m)', afstand van die last tot het midden van de bak'

@select water "Soort water"
  Zoet water = 1000
  Zout water = 1025
@end

## 1.3 Beton en wapening van de bodem

@select betonklasse "Betonsterkteklasse"
  C30/37 = 30
  C25/30 = 25
  C35/45 = 35
  C40/50 = 40
@end
c_nom = ?{35}*(mm)', betondekking, volgens de milieuklasse van het project'
@select wap_soort "Soort wapening"
  Netten = 1
  Maatwerkstaven = 2
@end
#if wap_soort ≡ 1
@select net "Net: staafdiameter en afstand, in beide richtingen"
  ø12-100 = 12100
  ø8-150 = 8150
  ø10-150 = 10150
  ø10-100 = 10100
  ø12-150 = 12150
@end
l_net = ?{5000}*(mm)', lengte van een net, de maat van de leverancier'
b_net = ?{2150}*(mm)', breedte van een net, de maat van de leverancier'
o_net = ?{500}*(mm)', overlap van de netten; toets die met de module Verankerings- en overlappingslengte'
#else
ø_x = ?{12}*(mm)', staafdiameter van de staven in de lengte (x)'
s_x = ?{100}*(mm)', hart-op-hartafstand van de staven in de lengte'
ø_y = ?{12}*(mm)', staafdiameter van de staven dwars (y)'
s_y = ?{100}*(mm)', hart-op-hartafstand van de staven dwars'
#end if

#hide
invoer_ok = bool(L > 0 m)*bool(B > 0 m)*bool(H > 0 m)*bool(t_w > 0 mm)*bool(t_v > 0 mm)*bool(2*t_w < B)*bool(t_v < H)
#show

#if invoer_ok ≡ 1

    # 2. Het gewicht

    '<i>Eerst tellen we alles op wat de bak moet dragen: het beton van de bak zelf, de woning, de last op de vloer en de extra last aan één kant.</i>

    V_bak = L*B*t_v + 2*t_w*(L + B - 2*t_w)*(H - t_v) to m^3', volume beton: bodem plus vier wanden'
    G_bak = γ_b*V_bak to kN', gewicht van de bak'
    Q = q*L*B to kN', last op de vloer'
    W = G_bak + G_op + Q + P to kN', totaal gewicht'

    # 3. De diepgang

    '<i>De wet van Archimedes: een drijvend voorwerp zakt zo ver weg dat het gewicht van het verplaatste water gelijk is aan zijn eigen gewicht. Bij een rechthoekige bak is het verplaatste volume L × B × T, dus T = W / (γ<sub>w</sub> × L × B).</i>

    #hide
    ρ_w = water*(1 kg/m^3)
    #show
    ρ_w', dichtheid van het water'
    γ_w = ρ_w*(9.81 m/s^2) to kN/m^3', gewicht van een kubieke meter water'
    T = W/(γ_w*L*B) to m', diepgang: hoe diep de bak in het water ligt'
    f = H - T to m', vrijboord: hoeveel bak er boven water uitsteekt'

    #if T ≥ H
        '<b style="color:#b91c1c">De bak is te zwaar belast: de diepgang is groter dan de hoogte van de bak, dus hij loopt vol en zinkt. Maak de bak groter of de woning lichter.</b>
    #else

        # 4. De stabiliteit

        '<i>Een drijvende woning moet na een duwtje vanzelf weer rechtop gaan staan. Dat hangt af van drie punten op de hartlijn, gemeten vanaf de kiel K (de onderkant van de bak): het zwaartepunt G van alles samen, het drukkingspunt B (het midden van het verplaatste water) en het metacentrum M. Zolang M boven G ligt, is de metacentrische hoogte GM positief en richt de woning zich weer op.</i>

        #hide
        z_bak = (L*B*t_v*t_v/2 + 2*t_w*(L + B - 2*t_w)*(H - t_v)*(t_v + (H - t_v)/2))/V_bak to m
        #show
        z_bak', zwaartepunt van de bak: de bodem op halve bodemdikte, de wanden op halve wandhoogte, gewogen naar hun volume'
        KG = (G_bak*z_bak + G_op*z_op + (Q + P)*H)/W to m', zwaartepunt van alles samen; de lasten staan op de vloer'
        KB = T/2 to m', drukkingspunt: halverwege de diepgang'
        I_w = L*B^3/12 to m^4', traagheidsmoment van het wateroppervlak om de lengteas'
        V_w = L*B*T to m^3', verplaatst volume water'
        BM = I_w/V_w to m', afstand van het drukkingspunt tot het metacentrum'
        GM = KB + BM - KG to m', metacentrische hoogte'

        '<i>Een brede bak heeft een groot traagheidsmoment en dus een hoog metacentrum: maak B eens kleiner en zie GM dalen. Een hoge, zware woning tilt G op en werkt de andere kant op.</i>

        #if GM ≤ 0 m
            '<b style="color:#b91c1c">GM is niet positief: de woning is instabiel en kantelt. Maak de bak breder of breng het gewicht lager.</b>
        #else

            # 5. Scheefstand door de extra last

            '<i>De last P op afstand e geeft een kantelend moment P × e. De woning gaat zo ver scheef dat het oprichtende moment W × GM × tan φ even groot is.</i>

            t_φ = P*e/(W*GM)', tangens van de hellingshoek'
            #hide
            // In graden, welke hoekeenheid de app ook gebruikt: atan(1) is 45° of π/4.
            φ = atan(t_φ)/atan(1)*45
            #show
            φ', hellingshoek in graden'
            f_laag = f - B/2*t_φ to m', vrijboord aan de lage kant'

            #if f_laag ≤ 0 m
                '<b style="color:#b91c1c">Aan de lage kant komt de rand onder water: verklein de last of de afstand e, of maak de bak hoger.</b>
            #end if

            ## 5.1 De woning in 3D

            #hide
            // Draaien om de lengteas door het midden van de waterlijn, zonder hoekfuncties:
            // cos φ en sin φ uit tan φ. Lokaal: y' dwars, z' omhoog vanaf de waterlijn.
            c_r = 1/sqrt(1 + t_φ^2)
            s_r = t_φ/sqrt(1 + t_φ^2)
            Ln = L/(1 m)
            Bn = B/(1 m)
            Tn = T/(1 m)
            hv = H/(1 m) - Tn
            tw = t_w/(1 m)
            tv = t_v/(1 m)
            hh = max(2*(z_op/(1 m) - H/(1 m)); 1)
            yr(y; z) = y*c_r + z*s_r
            zr(y; z) = z*c_r - y*s_r
            zm = -Tn + tv + (H/(1 m) - tv)/2
            ep = max(min(e/(1 m); Bn/2 - 0.15); -Bn/2 + 0.15)
            #show
            @3d
            eenheid m
            camera iso
            hoogte 340
            raster uit
            assen uit
            // het water rond de bak: vier vlakken op de waterlijn, met een gat waar de bak door het water steekt.
            // Een schuine wand snijdt de waterlijn op y = ±(B/2)/cos φ.
            plaat -3 {{-Bn/2 - 3}} -0.02 {{Ln + 6}} {{3 + Bn/2 - Bn/2/c_r}} 0.02 #7dd3fc
            plaat -3 {{Bn/2/c_r}} -0.02 {{Ln + 6}} {{3 + Bn/2 - Bn/2/c_r}} 0.02 #7dd3fc
            plaat -3 {{-Bn/2/c_r}} -0.02 3 {{Bn/c_r}} 0.02 #7dd3fc
            plaat {{Ln}} {{-Bn/2/c_r}} -0.02 3 {{Bn/c_r}} 0.02 #7dd3fc
            // de bak: bodem en vier wanden, elk een prisma dwars op de lengteas
            balk {{Ln/2}} {{yr(-Bn/2; -Tn + tv/2)}} {{zr(-Bn/2; -Tn + tv/2)}} {{Ln/2}} {{yr(Bn/2; -Tn + tv/2)}} {{zr(Bn/2; -Tn + tv/2)}} {{Ln}} {{tv}} beton
            balk {{Ln/2}} {{yr(-Bn/2; zm)}} {{zr(-Bn/2; zm)}} {{Ln/2}} {{yr(-Bn/2 + tw; zm)}} {{zr(-Bn/2 + tw; zm)}} {{Ln}} {{H/(1 m) - tv}} beton
            balk {{Ln/2}} {{yr(Bn/2 - tw; zm)}} {{zr(Bn/2 - tw; zm)}} {{Ln/2}} {{yr(Bn/2; zm)}} {{zr(Bn/2; zm)}} {{Ln}} {{H/(1 m) - tv}} beton
            balk {{tw/2}} {{yr(-Bn/2 + tw; zm)}} {{zr(-Bn/2 + tw; zm)}} {{tw/2}} {{yr(Bn/2 - tw; zm)}} {{zr(Bn/2 - tw; zm)}} {{tw}} {{H/(1 m) - tv}} beton
            balk {{Ln - tw/2}} {{yr(-Bn/2 + tw; zm)}} {{zr(-Bn/2 + tw; zm)}} {{Ln - tw/2}} {{yr(Bn/2 - tw; zm)}} {{zr(Bn/2 - tw; zm)}} {{tw}} {{H/(1 m) - tv}} beton
            // de woning op de bak
            balk {{Ln/2}} {{yr(-0.35*Bn; hv + hh/2)}} {{zr(-0.35*Bn; hv + hh/2)}} {{Ln/2}} {{yr(0.35*Bn; hv + hh/2)}} {{zr(0.35*Bn; hv + hh/2)}} {{0.9*Ln}} {{hh}} hout
            // de extra last P aan één kant
            pijl {{Ln - 0.3}} {{yr(ep; hv + 1.5)}} {{zr(ep; hv + 1.5)}} {{Ln - 0.3}} {{yr(ep; hv)}} {{zr(ep; hv)}} last
            tekst {{Ln - 0.3}} {{yr(ep; hv + 1.8)}} {{zr(ep; hv + 1.8)}} "P = {{P/(1 kN)}} kN, φ = {{round(φ; 2)}}°"
            @end
            '<i>De woning zoals hij in het water ligt, met de scheefstand die hierboven is berekend. Het blauwe vlak is het water op de waterlijn, om de bak heen: wat eronder zit, is de diepgang. Draai het beeld met de muis, of kies Zij om recht van opzij te kijken; maak P of e groter en zie de woning verder kantelen.</i>

        #end if
    #end if

    # 6. Doorsnede

    #hide
    Ln = L/(1 m)
    Bn = B/(1 m)
    Hn = H/(1 m)
    Tn = min(T/(1 m); Hn)
    hn = max(2*(z_op/(1 m) - Hn); 1)
    s = min(380/Bn; 200/(Hn + hn))
    x0 = 240
    yw = 160
    yb = yw + Tn*s
    yt = yb - Hn*s
    hoek = if(T < H; if(GM > 0 m; atan(P*e/(W*GM))/atan(1)*45; 0); 0)
    kg_y = yb - KG/(1 m)*s
    kb_y = yb - T/(2 m)*s
    km_y = if(T < H; yb - (T/(2 m) + L*B^3/12/(L*B*T)/(1 m))*s; yb)
    xp = x0 + max(min(e/(1 m); Bn/2); -Bn/2)*s
    #show
    '<svg viewBox="0 0 480 300" xmlns="http://www.w3.org/2000/svg" style="width:100%; max-width:560px; font-family:sans-serif; font-size:11px;">
    '  <rect x="0" y="'yw'" width="480" height="'300 - yw'" style="fill:#bae6fd"/>
    '  <line x1="0" y1="'yw'" x2="480" y2="'yw'" style="stroke:#0284c7; stroke-width:1.4"/>
    '  <g transform="rotate('hoek' 'x0' 'yw')">
    '    <rect x="'x0 - Bn*s/2'" y="'yt'" width="'Bn*s'" height="'Hn*s'" style="fill:#d6d3d1; stroke:#57534e; stroke-width:1"/>
    '    <rect x="'x0 - Bn*s/2 + max(t_w/(1 m)*s; 2)'" y="'yt'" width="'Bn*s - 2*max(t_w/(1 m)*s; 2)'" height="'Hn*s - max(t_v/(1 m)*s; 2)'" style="fill:#f5f5f4; stroke:#a8a29e; stroke-width:0.6"/>
    '    <rect x="'x0 - Bn*s/2 + 0.08*Bn*s'" y="'yt - hn*s'" width="'0.84*Bn*s'" height="'hn*s'" style="fill:#fef3c7; stroke:#92400e; stroke-width:1"/>
    '    <line x1="'x0'" y1="'yb + 6'" x2="'x0'" y2="'min(km_y; kg_y) - 14'" style="stroke:#64748b; stroke-width:0.8; stroke-dasharray:6 3"/>
    '    <circle cx="'x0'" cy="'kg_y'" r="4" style="fill:#1e293b"/>
    '    <text x="'x0 + 7'" y="'kg_y + 4'" style="fill:#1e293b">G</text>
    '    <path d="M'xp' 'yt - 34'v28m-5-8 5 8 5-8" style="stroke:#b91c1c; stroke-width:2; fill:none"/>
    '    <text x="'xp + 6'" y="'yt - 24'" style="fill:#b91c1c">P</text>
    '  </g>
    '  <circle cx="'x0'" cy="'kb_y'" r="4" style="fill:#0369a1"/>
    '  <text x="'x0 - 16'" y="'kb_y + 4'" style="fill:#0369a1">B</text>
    '  <circle cx="'x0'" cy="'km_y'" r="4" style="fill:#047857"/>
    '  <text x="'x0 - 16'" y="'km_y + 4'" style="fill:#047857">M</text>
    '  <text x="6" y="'yw - 5'" style="fill:#0369a1">waterlijn</text>
    '  <path d="M'x0 + Bn*s/2 + 16' 'yw'V'yb'M'x0 + Bn*s/2 + 12' 'yw'h8M'x0 + Bn*s/2 + 12' 'yb'h8" style="stroke:#b45309; stroke-width:1; fill:none"/>
    '  <text x="'x0 + Bn*s/2 + 22'" y="'(yw + yb)/2 + 4'" style="fill:#b45309">T</text>
    '</svg>

    '<i>Blauw is het water, om de bak heen. G is het zwaartepunt, B het drukkingspunt en M het metacentrum. De woning kantelt om de waterlijn door de extra last P.</i>

    #if T < H

        # 7. Wapening van de bodem

        '<i>Het water drukt de bodem omhoog. De wanden houden de randen van de bodem vast, dus de bodem buigt tussen de wanden door, net als een vloer, maar dan andersom: de trek zit boven, aan de binnenkant. Open FEM Studio rekent de momenten in de bodemplaat uit en daarna, met het drielagenmodel, hoeveel wapening er nodig is.</i>

        #hide
        f_ck = betonklasse*N/mm^2
        f_cm = f_ck + 8 N/mm^2
        E_cm = 22000*((f_cm/MPa)/10)^0.3*N/mm^2
        f_cd = f_ck/1.5
        f_yd = 500 N/mm^2/1.15
        ν_1 = 1 - f_ck/(250 N/mm^2)
        γ_G = if(CC ≡ 1; 1.1; if(CC ≡ 3; 1.3; 1.2))
        γ_Ga = if(CC ≡ 1; 1.2; if(CC ≡ 3; 1.5; 1.35))
        γ_Q = if(CC ≡ 1; 1.35; if(CC ≡ 3; 1.65; 1.5))
        #if wap_soort ≡ 1
            // Een net heeft in beide richtingen dezelfde staaf: de code is diameter·1000 + afstand.
            ø_x = floor(net/1000)*(1 mm)
            ø_y = ø_x
            s_x = mod(net; 1000)*(1 mm)
            s_y = s_x
        #else
            l_net = L
            b_net = B
            o_net = 0 mm
        #end if
        // Het hart van een laag (twee staven op elkaar) ligt gemiddeld op c + ¾·ø_x + ¼·ø_y van de rand.
        a_w = c_nom + 3*ø_x/4 + ø_y/4
        a_sx = 1000*π*(ø_x/(1 mm))^2/(4*s_x/(1 mm))
        a_sy = 1000*π*(ø_y/(1 mm))^2/(4*s_y/(1 mm))
        p_G = (G_bak + G_op)/(L*B) to kN/m^2
        p_Q = (Q + P)/(L*B) to kN/m^2
        #show
        γ_Gd = max(γ_Ga; γ_G)', belastingfactor permanent (NEN-EN 1990, 6.10a, gevolgklasse van het project)'
        γ_Q', belastingfactor veranderlijk'
        p_G', waterdruk door het blijvende gewicht'
        p_Q', waterdruk door de veranderlijke last'
        #if wap_soort ≡ 1
            'Wapening boven en onder: netten ø'ø_x/(1 mm)' – 'round(s_x/(1 mm))' mm van 'round(l_net/(1 mm))' × 'round(b_net/(1 mm))' mm met 'round(o_net/(1 mm))' mm overlap, dat is 'round(a_sx)' mm²/m per richting.
        #else
            'Wapening boven en onder: maatwerkstaven, in de lengte ø'ø_x/(1 mm)' – 'round(s_x/(1 mm))' mm ('round(a_sx)' mm²/m) en dwars ø'ø_y/(1 mm)' – 'round(s_y/(1 mm))' mm ('round(a_sy)' mm²/m).
        #end if

        ## 7.1 De wapening van de bak in 3D

        #hide
        // Buitenkant (waterkant) blauw, binnenkant rood: in de bodem onder en boven, in de wanden buiten en binnen.
        // Per laag de staven in x (afstand s_x) en daarop die in y (afstand s_y).
        z_o1 = c_nom + ø_x/2
        z_o2 = c_nom + ø_x + ø_y/2
        z_b1 = t_v - c_nom - ø_x/2
        z_b2 = t_v - c_nom - ø_x - ø_y/2
        // Netten in de bodem: elk net apart, l_net in x en b_net in y, verschoven met de lengte min de overlap.
        st_x = l_net - o_net
        st_y = b_net - o_net
        p_x = if(L - 2*c_nom > l_net; ceil((L - 2*c_nom - l_net)/st_x); 0)
        p_y = if(B - 2*c_nom > b_net; ceil((B - 2*c_nom - b_net)/st_y); 0)
        x0(i) = c_nom + i*st_x
        x1(i) = min(c_nom + i*st_x + l_net; L - c_nom)
        y0(j) = c_nom + j*st_y
        y1(j) = min(c_nom + j*st_y + b_net; B - c_nom)
        // De wanden: liggende staven op afstand s_x en staande op s_y, aan beide kanten op de dekking.
        d_1 = c_nom + ø_x/2
        d_2 = c_nom + ø_x + ø_y/2
        n_h = floor((H - 2*c_nom)/s_x)
        n_lx = floor((L - 2*c_nom)/s_y)
        n_ly = floor((B - 2*c_nom)/s_y)
        #show
        @3d
        eenheid m
        camera iso
        hoogte 380
        raster uit
        assen uit
        // de bak als omtrek: buitenkant onder en boven, de hoeken en de binnenrand bovenop
        staaf 0 0 0 {{L}} 0 0
        staaf {{L}} 0 0 {{L}} {{B}} 0
        staaf {{L}} {{B}} 0 0 {{B}} 0
        staaf 0 {{B}} 0 0 0 0
        staaf 0 0 {{H}} {{L}} 0 {{H}}
        staaf {{L}} 0 {{H}} {{L}} {{B}} {{H}}
        staaf {{L}} {{B}} {{H}} 0 {{B}} {{H}}
        staaf 0 {{B}} {{H}} 0 0 {{H}}
        staaf 0 0 0 0 0 {{H}}
        staaf {{L}} 0 0 {{L}} 0 {{H}}
        staaf {{L}} {{B}} 0 {{L}} {{B}} {{H}}
        staaf 0 {{B}} 0 0 {{B}} {{H}}
        staaf {{t_w}} {{t_w}} {{H}} {{L - t_w}} {{t_w}} {{H}}
        staaf {{L - t_w}} {{t_w}} {{H}} {{L - t_w}} {{B - t_w}} {{H}}
        staaf {{L - t_w}} {{B - t_w}} {{H}} {{t_w}} {{B - t_w}} {{H}}
        staaf {{t_w}} {{B - t_w}} {{H}} {{t_w}} {{t_w}} {{H}}
        // de bodem
        #if wap_soort ≡ 1
        #for i = 0 : p_x
        #for j = 0 : p_y
        #for k = 0 : floor((y1(j) - y0(j))/s_x)
        staaf {{x0(i)}} {{y0(j) + k*s_x}} {{z_o1}} {{x1(i)}} {{y0(j) + k*s_x}} {{z_o1}} blauw
        staaf {{x0(i)}} {{y0(j) + k*s_x}} {{z_b1}} {{x1(i)}} {{y0(j) + k*s_x}} {{z_b1}} rood
        #loop
        #for k = 0 : floor((x1(i) - x0(i))/s_y)
        staaf {{x0(i) + k*s_y}} {{y0(j)}} {{z_o2}} {{x0(i) + k*s_y}} {{y1(j)}} {{z_o2}} blauw
        staaf {{x0(i) + k*s_y}} {{y0(j)}} {{z_b2}} {{x0(i) + k*s_y}} {{y1(j)}} {{z_b2}} rood
        #loop
        #loop
        #loop
        #else
        #for i = 0 : floor((B - 2*c_nom)/s_x)
        staaf {{c_nom}} {{c_nom + i*s_x}} {{z_o1}} {{L - c_nom}} {{c_nom + i*s_x}} {{z_o1}} blauw
        staaf {{c_nom}} {{c_nom + i*s_x}} {{z_b1}} {{L - c_nom}} {{c_nom + i*s_x}} {{z_b1}} rood
        #loop
        #for j = 0 : floor((L - 2*c_nom)/s_y)
        staaf {{c_nom + j*s_y}} {{c_nom}} {{z_o2}} {{c_nom + j*s_y}} {{B - c_nom}} {{z_o2}} blauw
        staaf {{c_nom + j*s_y}} {{c_nom}} {{z_b2}} {{c_nom + j*s_y}} {{B - c_nom}} {{z_b2}} rood
        #loop
        #end if
        // de vier wanden: liggende staven rondom, dan de staande in de lange en de korte wanden
        #for k = 0 : n_h
        staaf {{c_nom}} {{d_1}} {{c_nom + k*s_x}} {{L - c_nom}} {{d_1}} {{c_nom + k*s_x}} blauw
        staaf {{c_nom}} {{t_w - d_1}} {{c_nom + k*s_x}} {{L - c_nom}} {{t_w - d_1}} {{c_nom + k*s_x}} rood
        staaf {{c_nom}} {{B - d_1}} {{c_nom + k*s_x}} {{L - c_nom}} {{B - d_1}} {{c_nom + k*s_x}} blauw
        staaf {{c_nom}} {{B - t_w + d_1}} {{c_nom + k*s_x}} {{L - c_nom}} {{B - t_w + d_1}} {{c_nom + k*s_x}} rood
        staaf {{d_1}} {{c_nom}} {{c_nom + k*s_x}} {{d_1}} {{B - c_nom}} {{c_nom + k*s_x}} blauw
        staaf {{t_w - d_1}} {{c_nom}} {{c_nom + k*s_x}} {{t_w - d_1}} {{B - c_nom}} {{c_nom + k*s_x}} rood
        staaf {{L - d_1}} {{c_nom}} {{c_nom + k*s_x}} {{L - d_1}} {{B - c_nom}} {{c_nom + k*s_x}} blauw
        staaf {{L - t_w + d_1}} {{c_nom}} {{c_nom + k*s_x}} {{L - t_w + d_1}} {{B - c_nom}} {{c_nom + k*s_x}} rood
        #loop
        #for k = 0 : n_lx
        staaf {{c_nom + k*s_y}} {{d_2}} {{c_nom}} {{c_nom + k*s_y}} {{d_2}} {{H - c_nom}} blauw
        staaf {{c_nom + k*s_y}} {{t_w - d_2}} {{c_nom}} {{c_nom + k*s_y}} {{t_w - d_2}} {{H - c_nom}} rood
        staaf {{c_nom + k*s_y}} {{B - d_2}} {{c_nom}} {{c_nom + k*s_y}} {{B - d_2}} {{H - c_nom}} blauw
        staaf {{c_nom + k*s_y}} {{B - t_w + d_2}} {{c_nom}} {{c_nom + k*s_y}} {{B - t_w + d_2}} {{H - c_nom}} rood
        #loop
        #for k = 0 : n_ly
        staaf {{d_2}} {{c_nom + k*s_y}} {{c_nom}} {{d_2}} {{c_nom + k*s_y}} {{H - c_nom}} blauw
        staaf {{t_w - d_2}} {{c_nom + k*s_y}} {{c_nom}} {{t_w - d_2}} {{c_nom + k*s_y}} {{H - c_nom}} rood
        staaf {{L - d_2}} {{c_nom + k*s_y}} {{c_nom}} {{L - d_2}} {{c_nom + k*s_y}} {{H - c_nom}} blauw
        staaf {{L - t_w + d_2}} {{c_nom + k*s_y}} {{c_nom}} {{L - t_w + d_2}} {{c_nom + k*s_y}} {{H - c_nom}} rood
        #loop
        @end
        '<i>De wapening van de hele bak: blauw aan de buitenkant, waar het water tegen de bak drukt, rood aan de binnenkant. In de bodem zijn de netten of staven getekend zoals gekozen; in de wanden staan liggende en staande staven met dezelfde diameter en afstand, doorgaand getekend. Alleen de wapening van de bodem is berekend (hieronder, door Open FEM Studio); die van de wanden is aangenomen gelijk aan die van de bodem en wordt in dit blad niet getoetst. Draai en zoom het beeld met de muis.</i>

        '<i>Het model: de bodem als plaat van L × B, aan de vier randen opgelegd op de wanden. Belastinggeval G is de waterdruk door alles wat blijvend is, met het eigen gewicht van de bodem omlaag; geval Q de waterdruk door de vloerlast en de extra last, gelijk verdeeld. De scheefstand en de vaste inklemming in de wanden zitten er niet in.</i>

        @fem bodem
          materiaal E_cm; 0.2
          maas 0.5 m
          plaat 0; 0; L; B; t_v
          lijnsteun 0; 0; L; 0
          lijnsteun 0; B; L; B
          lijnsteun 0; 0; 0; B
          lijnsteun L; 0; L; B
          geval G
            vlaklast -p_G
            eigengewicht γ_b
          geval Q
            vlaklast -p_Q
          combinatie UGT = γ_Gd*G + γ_Q*Q
          beeld UGT my
        @end

        #hide
        // Zonder antwoord van Open FEM Studio bestaat bodem_UGT_my_min niet: dan is gerekend geen 1.
        gerekend = bool(bodem_UGT_my_min < 0 kN)
        #show

        #if gerekend ≡ 1
            #hide
            // Twee punten: het midden van de bodem (het grootste veldmoment) en vlak bij een hoek (de wringing).
            x_h = 0.25 m
            MX = [fem_waarde(bodem; "UGT"; "mx"; L/2; B/2); fem_waarde(bodem; "UGT"; "mx"; x_h; x_h)]
            MY = [fem_waarde(bodem; "UGT"; "my"; L/2; B/2); fem_waarde(bodem; "UGT"; "my"; x_h; x_h)]
            MXY = [fem_waarde(bodem; "UGT"; "mxy"; L/2; B/2); fem_waarde(bodem; "UGT"; "mxy"; x_h; x_h)]
            #show
            m_y,midden = take(1; MY)', moment dwars op de bak in het midden; negatief is trek boven'
            m_x,midden = take(1; MX)', moment in de lengte in het midden'
            m_xy,hoek = take(2; MXY)', wringend moment bij de hoek'

            #if 4*a_w ≥ t_v
                '<b style="color:#b91c1c">De twee wapeningsnetten passen niet in de bodem:</b> boven en onder samen 'round(4*a_w/(1 mm))' mm, de bodem is 'round(t_v/(1 mm))' mm. Kies een dunnere staaf, minder dekking of een dikkere bodem.
            #else
            @kern wap = solve_native_fem
              per k = 1 : 2
              inputs.kind = "threeLayer"
              inputs.input.forces.nx = 0
              inputs.input.forces.ny = 0
              inputs.input.forces.nxy = 0
              inputs.input.forces.mx = round(take(k; MX)/(1 kN); 3)
              inputs.input.forces.my = round(take(k; MY)/(1 kN); 3)
              inputs.input.forces.mxy = round(take(k; MXY)/(1 kN); 3)
              inputs.input.forces.vx = 0
              inputs.input.forces.vy = 0
              inputs.input.thicknessMm = t_v
              inputs.input.topSkinMm = 2*a_w
              inputs.input.bottomSkinMm = 2*a_w
              inputs.input.topReinforcement.asX = a_sx
              inputs.input.topReinforcement.asY = a_sy
              inputs.input.bottomReinforcement.asX = a_sx
              inputs.input.bottomReinforcement.asY = a_sy
              inputs.input.fcdMpa = f_cd
              inputs.input.fydMpa = f_yd
              inputs.input.nuPrime = ν_1
              inputs.input.compressionModel = "ec2AnnexF"
            @end

            #hide
            ger_w = bool(wap.aantal > 0)
            #show
            #if ger_w ≡ 1
                #hide
                A_bx = max(take(1; wap.result.top.requiredAsXmm2PerM); take(2; wap.result.top.requiredAsXmm2PerM))
                A_by = max(take(1; wap.result.top.requiredAsYmm2PerM); take(2; wap.result.top.requiredAsYmm2PerM))
                A_ox = max(take(1; wap.result.bottom.requiredAsXmm2PerM); take(2; wap.result.bottom.requiredAsXmm2PerM))
                A_oy = max(take(1; wap.result.bottom.requiredAsYmm2PerM); take(2; wap.result.bottom.requiredAsYmm2PerM))
                #show
                '<table style="border-collapse:collapse; font-size:0.9em;">
                '<tr style="border-bottom:1.5px solid #6b7280;"><th style="padding:1px 10px; text-align:left;">Laag</th><th style="padding:1px 10px; text-align:right;">nodig x</th><th style="padding:1px 10px; text-align:right;">aanwezig x</th><th style="padding:1px 10px; text-align:right;">nodig y</th><th style="padding:1px 10px; text-align:right;">aanwezig y</th></tr>
                '<tr><td style="padding:0 10px;">boven (binnenkant)</td><td style="padding:0 10px; text-align:right;">'round(A_bx)'</td><td style="padding:0 10px; text-align:right;">'round(a_sx)'</td><td style="padding:0 10px; text-align:right;">'round(A_by)'</td><td style="padding:0 10px; text-align:right;">'round(a_sy)'</td></tr>
                '<tr><td style="padding:0 10px;">onder (waterkant)</td><td style="padding:0 10px; text-align:right;">'round(A_ox)'</td><td style="padding:0 10px; text-align:right;">'round(a_sx)'</td><td style="padding:0 10px; text-align:right;">'round(A_oy)'</td><td style="padding:0 10px; text-align:right;">'round(a_sy)'</td></tr>
                '</table>
                '<i>In mm² per meter, het grootste van het midden en de hoek. Is er meer nodig dan er ligt, kies dan een dikkere staaf of een kleinere afstand.</i>
                UC_wap = max(A_bx/a_sx; A_by/a_sy; A_ox/a_sx; A_oy/a_sy)', benutting van de wapening'
            #else
                '<b style="color:#b91c1c">Nog niet gerekend.</b> De wapening volgt uit het drielagenmodel van Open FEM Studio en staat hier zodra het antwoord er is.
            #end if
            #end if
        #else
            '<b style="color:#b91c1c">Nog niet gerekend.</b> De momenten in de bodem rekent Open FEM Studio. Dat gebeurt in de desktop-app van Open CalcSheet Studio; in de browser staat hier geen uitkomst.
        #end if
    #end if

#else
    '<b style="color:#b91c1c">Controleer de invoer: alle maten moeten groter dan nul zijn, de wanden samen smaller dan de bak en de bodem dunner dan de bak hoog is.</b>
#end if
`;
