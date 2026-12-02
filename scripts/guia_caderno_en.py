"""Gera o guia de resolução do caderno M1–M6 em inglês (uso interno de estudo; mesmos cálculos de guias.py).
Uso: python scripts/guia_caderno_en.py
"""
import json, math, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import calculos as C
import semana_campo as S

R = C.RAIZ; DOCS = R / "docs"; TMP = DOCS / "_build"; TMP.mkdir(exist_ok=True)
X = json.loads((DOCS / "_d9_d10.json").read_text())
br = lambda v, d=1: f"{v:,.{d}f}"   # formato inglês: 1,234.5
dt = lambda s: "/".join(reversed(s.split("-")))


def limpa(x):
    if isinstance(x, dict): return {k: limpa(v) for k, v in x.items()}
    if isinstance(x, list): return [limpa(v) for v in x]
    if x is None or (isinstance(x, float) and math.isnan(x)): return ""
    return x


def gerar(nome, spec):
    j = TMP / f"{nome}.json"; j.write_text(json.dumps(limpa(spec), ensure_ascii=False))
    subprocess.run(["node", str(R / "scripts/gerar_docx.js"), str(j), str(TMP / f"{nome}.docx")], check=True, capture_output=True)
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", str(DOCS), str(TMP / f"{nome}.docx")], check=True, capture_output=True)
    print("ok", nome)


def num(v, d=1):
    if v is None or v == "" or (isinstance(v, float) and math.isnan(v)): return ""
    if isinstance(v, (int,)) or float(v).is_integer(): return str(int(v)) if abs(v) < 1000 else br(v, 0)
    return br(v, d)


def tab(titulo, cols, linhas, fonte="G3 dossier, report annex."):
    return {"tabela": {"titulo": titulo, "cab": cols, "linhas": linhas, "fonte": 16, "fonte_txt": fonte}}

# =================== GUIA DO CADERNO ===================
sub = ["A23", "A24", "A25", "A26", "A27", "A28", "A29", "A30", "A31", "A35", "A36"]
ES, EF, LS, LF, fim = C.cpm(sub, C.D, C.tab["04_dependencias"])
efm = {"A23": 25, "A24": 11, "A25": 19, "A26": 24, "A27": 15, "A28": 17, "A29": 18, "A30": 13, "A31": 16, "A35": 23, "A36": 26}
qm = {"A23": (6400, 1.21), "A24": (22, 48.4), "A25": (9, 286), "A26": (2600, 3.74), "A27": (16, 96.8), "A28": (4, 330), "A29": (180, 14.3), "A30": (28, 35.2), "A31": (900, 2.42), "A35": (28, 35.2), "A36": (30, 44)}
def hist(es):
    return [sum(efm[i] * max(0, min(es[i] + C.D[i] - 1, w * 5 + 5) - max(es[i], w * 5 + 1) + 1) for i in sub) / 5 for w in range(math.ceil(fim / 5))]
h0 = hist(ES); esn = dict(ES); esn["A27"], esn["A30"] = 31, 23; hn = hist(esn)
m4 = [("1.1", 658, 1.0, 1.0, 667), ("1.2", 1122, 1.0, 1.0, 1301), ("1.3", 9658, .904, .681, 6879), ("1.4", 2308, .817, 0, 0), ("1.5", 11728, .101, 0, 0), ("1.6", 2100, .865, .814, 1721), ("1.7", 541, 0, 0, 0)]
T = [sum(x[1] for x in m4), sum(x[1] * x[2] for x in m4), sum(x[1] * x[3] for x in m4), sum(x[4] for x in m4)]
cap = X["cap"]; m3 = X["m3"]; cg = X["cg"]; ct = X["custo_transp"]; sc = X["score"]; lay = X["layout"]
zon = C.tab["13_layout_zonas"].set_index("id_zona"); flu = C.tab["14_fluxo_zonas"]
cen = {z: (r.x_m + r.largura_x_m / 2, r.y_m + r.comprimento_y_m / 2) for z, r in zon.iterrows()}
guia = {"rosto": {"grupo": "Group 3 · Vale Dourado Frutas · Léo Fandard and Raphaël Lafite", "titulo": "Solution guide for the handwritten notebook",
                  "subtitulo": "Internal study document: do NOT hand in. Each member redoes the calculations and drawings by hand.", "data": "November 2026",
                  "premissas": ["Split: Léo does M1, M2 and M4; Raphaël does M3, M5 and M6. Each member signs his own sheets.",
                                "A4 squared or graph paper, pen, calculations with units, and 2 to 3 lines of interpretation at the end of each sheet.",
                                "M1, M3 and M4 must match the system: the values below are the system values."],
                  "fontes": ["Group 3 dossier (section 6) and Annex D of the assignment."], "responsavel": "Léo Fandard and Raphaël Lafite"},
        "corpo": [
            {"h1": "M1 · Network and critical path (Léo)"},
            {"p": "Duration = round up (quantity × RUP ÷ (crew × 8)). Forward pass: finish-to-start → start = predecessor finish + 1 + lag; start-to-start → start = predecessor start + lag. Backward pass: the opposite, starting from the end of the sub-network. Float = LS − ES."},
            tab("Durations, dates and floats of the sub-network", ["Act.", "Duration calculation", "Dur.", "ES", "EF", "LS", "LF", "Float"],
                [[i, f"{num(qm[i][0])} × {num(qm[i][1], 3)} ÷ ({efm[i]} × 8) = {br(qm[i][0] * qm[i][1] / (efm[i] * 8), 2)}", C.D[i], ES[i], EF[i], LS[i], LF[i], LS[i] - ES[i]] for i in sub],
                "prepared by the group; matches the system."),
            {"p": f"Sub-network duration: {fim} working days. Critical path (zero float): A23 → A26 → A35 → A36. Non-critical activity to delay first: A28 (hot-water tanks, float of {LS['A28'] - ES['A28']} working days, crew of 17): it has the largest float, and delaying it frees people without changing the finish date. Drawing: activity-on-node, each box with ES, EF, LS, LF and float, arrows with the link type (SS+15, etc.)."},
            {"h1": "M2 · Histogram and levelling (Léo)"},
            {"p": "For each week (blocks of 5 working days), average workforce = Σ crew × days of the activity inside the week ÷ 5. Man-days = Σ crew × duration."},
            tab("Average workforce per week (people)", ["Wk"] + [str(k + 1) for k in range(len(h0))],
                [["Early dates"] + [num(round(x, 1)) for x in h0], ["Levelled"] + [num(round(x, 1)) for x in hn]], "prepared by the group."),
            {"p": f"Peak {num(max(h0))} people (week 3), average {br(sum(h0) / len(h0))} people, total {br(sum(efm[i] * C.D[i] for i in sub), 0)} man-days. Levelling: move A27 from working day 13 to 31 and A30 from working day 9 to 23, both within their float: the peak falls to {num(max(hn))} and the duration stays {fim} working days. The peak sizes the locker rooms, canteen, toilets, PPE and transport (Brazilian standard NR-18); the site holds 130 people."},
            {"h1": "M3 · Takt, capacity and OEE (Raphaël)"},
            {"p": f"Available time = 2 shifts × 8 h × 3,600 s × (1 − 0.10) = {br(X['tdisp'], 0)} s/day. Takt = {br(X['tdisp'], 0)} ÷ 42,000 = {br(X['takt'], 3)} s/box. Capacity = units × available time ÷ cycle × OEE; units needed = round up (42,000 × cycle ÷ (available time × OEE))."},
            tab("Capacity per station", ["Station", "Planned OEE", "Capacity (boxes/day)", "Designed units", "Units needed", "Extra investment (R$)"],
                [[c["posto"], br(c["oee"] * 100) + "%", br(c["cap"], 0), c["proj"], c["nec"], br(c["inv"], 0)] for c in cap], "prepared by the group; matches D9."),
            {"p": f"Bottleneck: PT03 (hot-water treatment), 31,878 boxes/day. Extra investment: 2 tanks (R$ 1,040,000) + 1 palletiser (R$ 190,000) = R$ 1,230,000. Chart: bars for the capacity of each station and a horizontal line at 42,000."},
            {"p": f"OEE of the shift (PT04, 04/11, shift 2): operating = 6,240 − 651 − 2,411 − 217 = {num(m3['op'])} min; availability = {num(m3['op'])} ÷ (6,240 − 651) = {br(m3['disp'] * 100)}%; performance = 7,641 × 18.5 ÷ 60 ÷ {num(m3['op'])} = {br(m3['efic'] * 100)}%; quality = (7,641 − 124.8) ÷ 7,641 = {br(m3['qual'] * 100)}%; OEE = {br(m3['oee'] * 100)}%. Attack availability first (2,411 min of unplanned stoppage)."},
            {"h1": "M4 · Earned value and PPC on 16/10 (Léo)"},
            {"p": "VP (planned value) = budget × % planned; VA (earned value) = budget × % physical progress; CR = actual cost; VPr = VA − VP; VC = VA − CR; IDP = VA ÷ VP; IDC = VA ÷ CR; estimate at completion = budget ÷ IDC."},
            tab("Earned value by phase (R$ thousand)", ["Phase", "VP", "VA", "CR", "VPr", "VC", "IDP", "IDC"],
                [[f, br(o * p, 0), br(o * r, 0), br(c, 0), br(o * r - o * p, 0), br(o * r - c, 0), br(r / p, 2) if p else "–", br(o * r / c, 2) if c else "–"] for f, o, p, r, c in m4] +
                [["Total", br(T[1], 0), br(T[2], 0), br(T[3], 0), br(T[2] - T[1], 0), br(T[2] - T[3], 0), br(T[2] / T[1], 2), br(T[2] / T[3], 2)]], "dossier, sheet M4; prepared by the group."),
            {"p": f"Estimate at completion = {br(T[0], 0)} ÷ {br(T[2] / T[3], 3)} = R$ {br(T[0] / (T[2] / T[3]), 0)} thousand. Quadrant: IDP < 1 and IDC < 1 (late and over cost). Phase to investigate first: 1.3 Structure and building (largest negative VPr; R$ {br(T[2] - T[1], 0)} thousand in total). PPC: W39 2/5 = 40%; W40 2/4 = 50%; W41 1/5 = 20%; W42 3/6 = 50%; period 8/20 = 40%. Pareto: EQUIPMENT 4, PRODUCTIVITY 4, PRECEDING TASK 3, LABOUR 1. Action for equipment: only commit a work package when the equipment is available and its preventive maintenance is scheduled. S-curve: plot by hand the monthly VP, VA and CR points of the system (Dashboard)."},
            {"h1": "M5 · Location (Raphaël)"},
            {"p": f"Centre of gravity: x = Σ(x·V) ÷ ΣV = {br(cg[0])} km; y = Σ(y·V) ÷ ΣV = {br(cg[1])} km (ΣV = 18,700 t/month). Distance CG → site: A {br(X['dist_cg']['TA'])} km, B {br(X['dist_cg']['TB'])} km, C {br(X['dist_cg']['TC'])} km. Transport cost = Σ V × freight rate × distance from each point to the site: A R$ {br(ct['TA'], 0)}/month, B R$ {br(ct['TB'], 0)}/month, C R$ {br(ct['TC'], 0)}/month. Weighted score: A {br(sc['A'], 2)}, B {br(sc['B'], 2)}, C {br(sc['C'], 2)}. Site A wins with both methods. Sensitivity: moving 5 weight points from access to tax incentives makes A and B tie (7.85 each): the decision is sensitive. Map to scale with the 8 points, the 3 sites and the CG."},
            {"h1": "M6 · Layout and flow (Raphaël)"},
            tab("Load × distance of the proposed layout", ["Origin → destination", "Trips/day", "|Δx| + |Δy| (m)", "L × D"],
                [[f"{f.id_zona_origem} → {f.id_zona_destino}", f.viagens_dia, br(abs(cen[f.id_zona_origem][0] - cen[f.id_zona_destino][0]) + abs(cen[f.id_zona_origem][1] - cen[f.id_zona_destino][1]), 2),
                  br(f.viagens_dia * (abs(cen[f.id_zona_origem][0] - cen[f.id_zona_destino][0]) + abs(cen[f.id_zona_origem][1] - cen[f.id_zona_destino][1])), 1)] for f in flu.itertuples()],
                "tables 13 and 14; zone centre = corner + half the width and half the length."),
            {"p": f"Total: {br(lay['base'], 1)} m·trips/day. Swapping REC and SEL: {br(lay['rec_sel'], 1)} (−{br((1 - lay['rec_sel'] / lay['base']) * 100)}%). It is worth it on paper, but first we must check the space for the optical sorting line, the drainage of the wet area, the hygiene sequence and the docks. Drawings: plan to scale with the centre of each zone, arrows with a thickness proportional to the trips, and the construction site layout during installation (truck access, unloading, covered storage for the equipment, crane and site facilities), as in Figure 3 of D10."},
        ]}
guia["rotulos"] = {"ufba": "FEDERAL UNIVERSITY OF BAHIA (UFBA)", "escola": "POLYTECHNIC SCHOOL · PRODUCTION ENGINEERING", "curso": "ENG037 · Production Planning and Control · Final Project 2026.2",
                  "premissas": "Assumptions", "fontes": "Data sources", "responsavel": "Prepared by", "tabela": "Table", "figura": "Figure", "fonte": "Source",
                  "fonteTab": "prepared by the group from the project tables.", "fonteFig": "prepared by the group."}
gerar("guia_caderno_M1-M6_EN", guia)
