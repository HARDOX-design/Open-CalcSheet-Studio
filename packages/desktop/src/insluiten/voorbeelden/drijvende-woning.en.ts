/**
 * Lesblad in het Engels: dezelfde berekening als drijvende-woning.ts, met Engelse namen
 * en uitleg. Wijzig beide samen. Geen apostrof in de tekstregels: die opent een waarde.
 */

export const drijvendeWoningEn = `"Floating home — draught and stability

'<i>A home on a hollow concrete hull floats because the hull pushes aside as much water as the whole home weighs. Change the dimensions and weights below and watch what happens to the draught, the freeboard and the heel. The drawing moves along.</i>

# 1. Input

## 1.1 The concrete hull

L = ?{12}*(m)', length of the hull'
B = ?{7}*(m)', width of the hull'
H = ?{2}*(m)', height of the hull'
t_w = ?{200}*(mm)', wall thickness'
t_b = ?{250}*(mm)', bottom thickness'
γ_c = ?{25}*(kN/m^3)', unit weight of reinforced concrete'

## 1.2 The home and the loading

G_h = ?{350}*(kN)', weight of the home on the hull'
z_h = ?{3.2}*(m)', height of the centre of gravity of the home, measured from the bottom of the hull'
q = ?{1}*(kN/m^2)', uniformly distributed load on the floor: furniture and occupants'
P = ?{20}*(kN)', extra load on one side, for example a group of people on the terrace'
e = ?{3}*(m)', distance of that load from the centre of the hull'

@select water "Type of water"
  Fresh water = 1000
  Sea water = 1025
@end

## 1.3 Concrete and reinforcement of the bottom

@select concrete "Concrete strength class"
  C30/37 = 30
  C25/30 = 25
  C35/45 = 35
  C40/50 = 40
@end
c_nom = ?{35}*(mm)', concrete cover, according to the exposure class of the project'
@select reinf_type "Type of reinforcement"
  Meshes = 1
  Custom bars = 2
@end
#if reinf_type ≡ 1
@select mesh "Mesh: bar diameter and spacing, in both directions"
  ø12-100 = 12100
  ø8-150 = 8150
  ø10-150 = 10150
  ø10-100 = 10100
  ø12-150 = 12150
@end
l_mesh = ?{5000}*(mm)', length of a mesh sheet, the size from the supplier'
b_mesh = ?{2150}*(mm)', width of a mesh sheet, the size from the supplier'
o_mesh = ?{500}*(mm)', overlap of the meshes; check it with the module Anchorage and lap length'
#else
ø_x = ?{12}*(mm)', bar diameter of the bars along the length (x)'
s_x = ?{100}*(mm)', bar spacing of the bars along the length'
ø_y = ?{12}*(mm)', bar diameter of the bars across (y)'
s_y = ?{100}*(mm)', bar spacing of the bars across'
#end if

#hide
input_ok = bool(L > 0 m)*bool(B > 0 m)*bool(H > 0 m)*bool(t_w > 0 mm)*bool(t_b > 0 mm)*bool(2*t_w < B)*bool(t_b < H)
#show

#if input_ok ≡ 1

    # 2. The weight

    '<i>First we add up everything the hull has to carry: the concrete of the hull itself, the home, the load on the floor and the extra load on one side.</i>

    V_hull = L*B*t_b + 2*t_w*(L + B - 2*t_w)*(H - t_b) to m^3', volume of concrete: bottom plus four walls'
    G_hull = γ_c*V_hull to kN', weight of the hull'
    Q = q*L*B to kN', load on the floor'
    W = G_hull + G_h + Q + P to kN', total weight'

    # 3. The draught

    '<i>The law of Archimedes: a floating body sinks until the weight of the displaced water equals its own weight. For a rectangular hull the displaced volume is L × B × T, so T = W / (γ<sub>w</sub> × L × B).</i>

    #hide
    ρ_w = water*(1 kg/m^3)
    #show
    ρ_w', density of the water'
    γ_w = ρ_w*(9.81 m/s^2) to kN/m^3', weight of one cubic metre of water'
    T = W/(γ_w*L*B) to m', draught: how deep the hull lies in the water'
    f = H - T to m', freeboard: how much hull sticks out above the water'

    #if T ≥ H
        '<b style="color:#b91c1c">The hull is overloaded: the draught is larger than the height of the hull, so it fills up and sinks. Make the hull bigger or the home lighter.</b>
    #else

        # 4. Stability

        '<i>A floating home must right itself after a push. That depends on three points on the centre line, measured from the keel K (the bottom of the hull): the centre of gravity G of everything together, the centre of buoyancy B (the centre of the displaced water) and the metacentre M. As long as M lies above G, the metacentric height GM is positive and the home rights itself.</i>

        #hide
        z_hull = (L*B*t_b*t_b/2 + 2*t_w*(L + B - 2*t_w)*(H - t_b)*(t_b + (H - t_b)/2))/V_hull to m
        #show
        z_hull', centre of gravity of the hull: the bottom at half its thickness, the walls at half their height, weighted by volume'
        KG = (G_hull*z_hull + G_h*z_h + (Q + P)*H)/W to m', centre of gravity of everything together; the loads stand on the floor'
        KB = T/2 to m', centre of buoyancy: halfway the draught'
        I_w = L*B^3/12 to m^4', second moment of area of the waterplane about the long axis'
        V_w = L*B*T to m^3', displaced volume of water'
        BM = I_w/V_w to m', distance from the centre of buoyancy to the metacentre'
        GM = KB + BM - KG to m', metacentric height'

        '<i>A wide hull has a large second moment of area and so a high metacentre: make B smaller and watch GM drop. A tall, heavy home lifts G and works the other way.</i>

        #if GM ≤ 0 m
            '<b style="color:#b91c1c">GM is not positive: the home is unstable and capsizes. Make the hull wider or bring the weight down.</b>
        #else

            # 5. Heel from the extra load

            '<i>The load P at distance e gives a heeling moment P × e. The home heels until the righting moment W × GM × tan φ is just as large.</i>

            t_φ = P*e/(W*GM)', tangent of the heel angle'
            #hide
            // In degrees, whatever angle unit the app uses: atan(1) is 45° or π/4.
            φ = atan(t_φ)/atan(1)*45
            #show
            φ', heel angle in degrees'
            f_low = f - B/2*t_φ to m', freeboard on the low side'

            #if f_low ≤ 0 m
                '<b style="color:#b91c1c">On the low side the edge goes under water: reduce the load or the distance e, or make the hull higher.</b>
            #end if

            ## 5.1 The home in 3D

            #hide
            // Rotate about the long axis through the centre of the waterline, without angle functions:
            // cos φ and sin φ from tan φ. Local: y' across, z' up from the waterline.
            c_r = 1/sqrt(1 + t_φ^2)
            s_rot = t_φ/sqrt(1 + t_φ^2)
            Ln = L/(1 m)
            Bn = B/(1 m)
            Tn = T/(1 m)
            hv = H/(1 m) - Tn
            tw = t_w/(1 m)
            tb = t_b/(1 m)
            hh = max(2*(z_h/(1 m) - H/(1 m)); 1)
            yr(y; z) = y*c_r + z*s_rot
            zr(y; z) = z*c_r - y*s_rot
            zm = -Tn + tb + (H/(1 m) - tb)/2
            ep = max(min(e/(1 m); Bn/2 - 0.15); -Bn/2 + 0.15)
            #show
            @3d
            eenheid m
            camera iso
            hoogte 340
            raster uit
            assen uit
            // the water around the hull: four planes at the waterline, with a hole where the hull passes through the water.
            // A sloping wall crosses the waterline at y = ±(B/2)/cos φ.
            plaat -3 {{-Bn/2 - 3}} -0.02 {{Ln + 6}} {{3 + Bn/2 - Bn/2/c_r}} 0.02 #7dd3fc
            plaat -3 {{Bn/2/c_r}} -0.02 {{Ln + 6}} {{3 + Bn/2 - Bn/2/c_r}} 0.02 #7dd3fc
            plaat -3 {{-Bn/2/c_r}} -0.02 3 {{Bn/c_r}} 0.02 #7dd3fc
            plaat {{Ln}} {{-Bn/2/c_r}} -0.02 3 {{Bn/c_r}} 0.02 #7dd3fc
            // the hull: bottom and four walls, each a prism across the long axis
            balk {{Ln/2}} {{yr(-Bn/2; -Tn + tb/2)}} {{zr(-Bn/2; -Tn + tb/2)}} {{Ln/2}} {{yr(Bn/2; -Tn + tb/2)}} {{zr(Bn/2; -Tn + tb/2)}} {{Ln}} {{tb}} beton
            balk {{Ln/2}} {{yr(-Bn/2; zm)}} {{zr(-Bn/2; zm)}} {{Ln/2}} {{yr(-Bn/2 + tw; zm)}} {{zr(-Bn/2 + tw; zm)}} {{Ln}} {{H/(1 m) - tb}} beton
            balk {{Ln/2}} {{yr(Bn/2 - tw; zm)}} {{zr(Bn/2 - tw; zm)}} {{Ln/2}} {{yr(Bn/2; zm)}} {{zr(Bn/2; zm)}} {{Ln}} {{H/(1 m) - tb}} beton
            balk {{tw/2}} {{yr(-Bn/2 + tw; zm)}} {{zr(-Bn/2 + tw; zm)}} {{tw/2}} {{yr(Bn/2 - tw; zm)}} {{zr(Bn/2 - tw; zm)}} {{tw}} {{H/(1 m) - tb}} beton
            balk {{Ln - tw/2}} {{yr(-Bn/2 + tw; zm)}} {{zr(-Bn/2 + tw; zm)}} {{Ln - tw/2}} {{yr(Bn/2 - tw; zm)}} {{zr(Bn/2 - tw; zm)}} {{tw}} {{H/(1 m) - tb}} beton
            // the home on the hull
            balk {{Ln/2}} {{yr(-0.35*Bn; hv + hh/2)}} {{zr(-0.35*Bn; hv + hh/2)}} {{Ln/2}} {{yr(0.35*Bn; hv + hh/2)}} {{zr(0.35*Bn; hv + hh/2)}} {{0.9*Ln}} {{hh}} hout
            // the extra load P on one side
            pijl {{Ln - 0.3}} {{yr(ep; hv + 1.5)}} {{zr(ep; hv + 1.5)}} {{Ln - 0.3}} {{yr(ep; hv)}} {{zr(ep; hv)}} last
            tekst {{Ln - 0.3}} {{yr(ep; hv + 1.8)}} {{zr(ep; hv + 1.8)}} "P = {{P/(1 kN)}} kN, φ = {{round(φ; 2)}}°"
            @end
            '<i>The home as it lies in the water, with the heel calculated above. The blue plane is the water at the waterline, around the hull: what is below it is the draught. Turn the view with the mouse, or choose Side to look straight from the side; make P or e larger and watch the home heel further.</i>

        #end if
    #end if

    # 6. Cross-section

    #hide
    Ln = L/(1 m)
    Bn = B/(1 m)
    Hn = H/(1 m)
    Tn = min(T/(1 m); Hn)
    hn = max(2*(z_h/(1 m) - Hn); 1)
    s = min(380/Bn; 200/(Hn + hn))
    x0 = 240
    yw = 160
    yb = yw + Tn*s
    yt = yb - Hn*s
    angle = if(T < H; if(GM > 0 m; atan(P*e/(W*GM))/atan(1)*45; 0); 0)
    kg_y = yb - KG/(1 m)*s
    kb_y = yb - T/(2 m)*s
    km_y = if(T < H; yb - (T/(2 m) + L*B^3/12/(L*B*T)/(1 m))*s; yb)
    xp = x0 + max(min(e/(1 m); Bn/2); -Bn/2)*s
    #show
    '<svg viewBox="0 0 480 300" xmlns="http://www.w3.org/2000/svg" style="width:100%; max-width:560px; font-family:sans-serif; font-size:11px;">
    '  <rect x="0" y="'yw'" width="480" height="'300 - yw'" style="fill:#bae6fd"/>
    '  <line x1="0" y1="'yw'" x2="480" y2="'yw'" style="stroke:#0284c7; stroke-width:1.4"/>
    '  <g transform="rotate('angle' 'x0' 'yw')">
    '    <rect x="'x0 - Bn*s/2'" y="'yt'" width="'Bn*s'" height="'Hn*s'" style="fill:#d6d3d1; stroke:#57534e; stroke-width:1"/>
    '    <rect x="'x0 - Bn*s/2 + max(t_w/(1 m)*s; 2)'" y="'yt'" width="'Bn*s - 2*max(t_w/(1 m)*s; 2)'" height="'Hn*s - max(t_b/(1 m)*s; 2)'" style="fill:#f5f5f4; stroke:#a8a29e; stroke-width:0.6"/>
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
    '  <text x="6" y="'yw - 5'" style="fill:#0369a1">waterline</text>
    '  <path d="M'x0 + Bn*s/2 + 16' 'yw'V'yb'M'x0 + Bn*s/2 + 12' 'yw'h8M'x0 + Bn*s/2 + 12' 'yb'h8" style="stroke:#b45309; stroke-width:1; fill:none"/>
    '  <text x="'x0 + Bn*s/2 + 22'" y="'(yw + yb)/2 + 4'" style="fill:#b45309">T</text>
    '</svg>

    '<i>Blue is the water, around the hull. G is the centre of gravity, B the centre of buoyancy and M the metacentre. The home heels about the waterline under the extra load P.</i>

    #if T < H

        # 7. Reinforcement of the bottom

        '<i>The water pushes the bottom upwards. The walls hold the edges of the bottom, so the bottom bends between the walls, like a floor, but the other way round: the tension is at the top, on the inside. Open FEM Studio calculates the moments in the bottom slab and then, with the three-layer model, how much reinforcement is needed.</i>

        #hide
        f_ck = concrete*N/mm^2
        f_cm = f_ck + 8 N/mm^2
        E_cm = 22000*((f_cm/MPa)/10)^0.3*N/mm^2
        f_cd = f_ck/1.5
        f_yd = 500 N/mm^2/1.15
        ν_1 = 1 - f_ck/(250 N/mm^2)
        γ_G = if(CC ≡ 1; 1.1; if(CC ≡ 3; 1.3; 1.2))
        γ_Ga = if(CC ≡ 1; 1.2; if(CC ≡ 3; 1.5; 1.35))
        γ_Q = if(CC ≡ 1; 1.35; if(CC ≡ 3; 1.65; 1.5))
        #if reinf_type ≡ 1
            // A mesh has the same bar in both directions: the code is diameter·1000 + spacing.
            ø_x = floor(mesh/1000)*(1 mm)
            ø_y = ø_x
            s_x = mod(mesh; 1000)*(1 mm)
            s_y = s_x
        #else
            l_mesh = L
            b_mesh = B
            o_mesh = 0 mm
        #end if
        // The centre of a layer (two bars on top of each other) lies on average at c + ¾·ø_x + ¼·ø_y from the face.
        a_w = c_nom + 3*ø_x/4 + ø_y/4
        a_sx = 1000*π*(ø_x/(1 mm))^2/(4*s_x/(1 mm))
        a_sy = 1000*π*(ø_y/(1 mm))^2/(4*s_y/(1 mm))
        p_G = (G_hull + G_h)/(L*B) to kN/m^2
        p_Q = (Q + P)/(L*B) to kN/m^2
        #show
        γ_Gd = max(γ_Ga; γ_G)', load factor permanent (EN 1990, 6.10a, consequence class of the project)'
        γ_Q', load factor variable'
        p_G', water pressure from the permanent weight'
        p_Q', water pressure from the variable load'
        #if reinf_type ≡ 1
            'Reinforcement top and bottom: meshes ø'ø_x/(1 mm)' – 'round(s_x/(1 mm))' mm of 'round(l_mesh/(1 mm))' × 'round(b_mesh/(1 mm))' mm with 'round(o_mesh/(1 mm))' mm overlap, that is 'round(a_sx)' mm²/m per direction.
        #else
            'Reinforcement top and bottom: custom bars, along the length ø'ø_x/(1 mm)' – 'round(s_x/(1 mm))' mm ('round(a_sx)' mm²/m) and across ø'ø_y/(1 mm)' – 'round(s_y/(1 mm))' mm ('round(a_sy)' mm²/m).
        #end if

        ## 7.1 The reinforcement of the hull in 3D

        #hide
        // Outside (water side) blue, inside red: in the bottom below and above, in the walls outside and inside.
        // Per layer the bars in x (spacing s_x) and on them those in y (spacing s_y).
        z_o1 = c_nom + ø_x/2
        z_o2 = c_nom + ø_x + ø_y/2
        z_b1 = t_b - c_nom - ø_x/2
        z_b2 = t_b - c_nom - ø_x - ø_y/2
        // Meshes in the bottom: each sheet separately, l_mesh in x and b_mesh in y, shifted by the length minus the overlap.
        st_x = l_mesh - o_mesh
        st_y = b_mesh - o_mesh
        p_x = if(L - 2*c_nom > l_mesh; ceil((L - 2*c_nom - l_mesh)/st_x); 0)
        p_y = if(B - 2*c_nom > b_mesh; ceil((B - 2*c_nom - b_mesh)/st_y); 0)
        x0(i) = c_nom + i*st_x
        x1(i) = min(c_nom + i*st_x + l_mesh; L - c_nom)
        y0(j) = c_nom + j*st_y
        y1(j) = min(c_nom + j*st_y + b_mesh; B - c_nom)
        // The walls: horizontal bars at spacing s_x and vertical ones at s_y, on both faces at the cover.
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
        // the hull as an outline: outside at the bottom and top, the corners and the inner rim on top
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
        // the bottom
        #if reinf_type ≡ 1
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
        // the four walls: horizontal bars all round, then the vertical ones in the long and the short walls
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
        '<i>The reinforcement of the whole hull: blue on the outside, where the water presses against the hull, red on the inside. In the bottom the meshes or bars are drawn as chosen; in the walls there are horizontal and vertical bars with the same diameter and spacing, drawn continuous. Only the reinforcement of the bottom is calculated (below, by Open FEM Studio); that of the walls is assumed equal to the bottom and is not checked in this sheet. Turn and zoom the view with the mouse.</i>

        '<i>The model: the bottom as a slab of L × B, supported on the walls along its four edges. Load case G is the water pressure from everything permanent, with the self-weight of the bottom downwards; case Q the water pressure from the floor load and the extra load, uniformly distributed. The heel and the fixity in the walls are not included.</i>

        @fem bottom
          materiaal E_cm; 0.2
          maas 0.5 m
          plaat 0; 0; L; B; t_b
          lijnsteun 0; 0; L; 0
          lijnsteun 0; B; L; B
          lijnsteun 0; 0; 0; B
          lijnsteun L; 0; L; B
          geval G
            vlaklast -p_G
            eigengewicht γ_c
          geval Q
            vlaklast -p_Q
          combinatie ULS = γ_Gd*G + γ_Q*Q
          beeld ULS my
        @end

        #hide
        // Without an answer from Open FEM Studio bottom_ULS_my_min does not exist: then calculated is not 1.
        calculated = bool(bottom_ULS_my_min < 0 kN)
        #show

        #if calculated ≡ 1
            #hide
            // Two points: the centre of the bottom (the largest span moment) and close to a corner (the twisting).
            x_c = 0.25 m
            MX = [fem_waarde(bottom; "ULS"; "mx"; L/2; B/2); fem_waarde(bottom; "ULS"; "mx"; x_c; x_c)]
            MY = [fem_waarde(bottom; "ULS"; "my"; L/2; B/2); fem_waarde(bottom; "ULS"; "my"; x_c; x_c)]
            MXY = [fem_waarde(bottom; "ULS"; "mxy"; L/2; B/2); fem_waarde(bottom; "ULS"; "mxy"; x_c; x_c)]
            #show
            m_y,centre = take(1; MY)', moment across the hull at the centre; negative is tension at the top'
            m_x,centre = take(1; MX)', moment along the hull at the centre'
            m_xy,corner = take(2; MXY)', twisting moment near the corner'

            #if 4*a_w ≥ t_b
                '<b style="color:#b91c1c">The two reinforcement meshes do not fit in the bottom:</b> top and bottom together 'round(4*a_w/(1 mm))' mm, the bottom is 'round(t_b/(1 mm))' mm. Choose a thinner bar, less cover or a thicker bottom.
            #else
            @kern reinf = solve_native_fem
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
              inputs.input.thicknessMm = t_b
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
            calc_r = bool(reinf.aantal > 0)
            #show
            #if calc_r ≡ 1
                #hide
                A_tx = max(take(1; reinf.result.top.requiredAsXmm2PerM); take(2; reinf.result.top.requiredAsXmm2PerM))
                A_ty = max(take(1; reinf.result.top.requiredAsYmm2PerM); take(2; reinf.result.top.requiredAsYmm2PerM))
                A_bx = max(take(1; reinf.result.bottom.requiredAsXmm2PerM); take(2; reinf.result.bottom.requiredAsXmm2PerM))
                A_by = max(take(1; reinf.result.bottom.requiredAsYmm2PerM); take(2; reinf.result.bottom.requiredAsYmm2PerM))
                #show
                '<table style="border-collapse:collapse; font-size:0.9em;">
                '<tr style="border-bottom:1.5px solid #6b7280;"><th style="padding:1px 10px; text-align:left;">Layer</th><th style="padding:1px 10px; text-align:right;">required x</th><th style="padding:1px 10px; text-align:right;">provided x</th><th style="padding:1px 10px; text-align:right;">required y</th><th style="padding:1px 10px; text-align:right;">provided y</th></tr>
                '<tr><td style="padding:0 10px;">top (inside)</td><td style="padding:0 10px; text-align:right;">'round(A_tx)'</td><td style="padding:0 10px; text-align:right;">'round(a_sx)'</td><td style="padding:0 10px; text-align:right;">'round(A_ty)'</td><td style="padding:0 10px; text-align:right;">'round(a_sy)'</td></tr>
                '<tr><td style="padding:0 10px;">bottom (water side)</td><td style="padding:0 10px; text-align:right;">'round(A_bx)'</td><td style="padding:0 10px; text-align:right;">'round(a_sx)'</td><td style="padding:0 10px; text-align:right;">'round(A_by)'</td><td style="padding:0 10px; text-align:right;">'round(a_sy)'</td></tr>
                '</table>
                '<i>In mm² per metre, the largest of the centre and the corner. If more is required than provided, choose a thicker bar or a smaller spacing.</i>
                UC_reinf = max(A_tx/a_sx; A_ty/a_sy; A_bx/a_sx; A_by/a_sy)', utilisation of the reinforcement'
            #else
                '<b style="color:#b91c1c">Not calculated yet.</b> The reinforcement follows from the three-layer model of Open FEM Studio and appears here once the answer is in.
            #end if
            #end if
        #else
            '<b style="color:#b91c1c">Not calculated yet.</b> Open FEM Studio calculates the moments in the bottom. That happens in the desktop app of Open CalcSheet Studio; in the browser there is no result here.
        #end if
    #end if

#else
    '<b style="color:#b91c1c">Check the input: all dimensions must be greater than zero, the two walls narrower than the hull and the bottom thinner than the hull is high.</b>
#end if
`;
