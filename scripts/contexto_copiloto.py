"""Gera app/data/copiloto.json: os números do relatório gerencial (data de status 13/11/2026)
que o copiloto de IA pode citar. A IA não calcula nada: só lê estes números e os do sistema."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
rel = json.loads((RAIZ / "docs/_relatorio.json").read_text(encoding="utf-8"))
cen = json.loads((RAIZ / "docs/_cenarios.json").read_text(encoding="utf-8"))

saida = {
    "data_status": "2026-11-13",
    "legenda": {
        "evm": "cumulative earned value (R$): O = total budget (BAC), VP = PV, VA = EV, CR = AC, IDP = SPI, IDC = CPI, EAC",
        "prazo": "dates and working days (du): baseline, forecast with no action, contract, penalty (multa) and lost operating gain",
        "ppc": "overall PPC, last weeks and reasons for non-completion (count)",
        "he": "effect of overtime on RUP and extra cost",
        "qual": "quality inspections (FVS): inspections, rejections and rework (man-hours and R$)",
        "cap": "new plant capacity per station (boxes/day), OEE and machines needed",
        "rup": "actual × budgeted RUP per activity (deviation as a fraction)",
        "equip": "equipment: utilisation, idle days and idle cost (R$)",
        "forn": "suppliers: average delay (days), orders late today, value (R$)",
        "atrasos": "late activities: baseline finish × actual or forecast finish",
        "demanda_alvo_cx_dia": "target demand of the new plant in boxes per day (D9)",
        "cenarios": "3 decision scenarios with forecast finish, extra cost, penalty and total impact (R$)",
    },
    **{k: v for k, v in rel.items() if k not in ("curvaS", "cen")},
    "demanda_alvo_cx_dia": 42000,  # D9: demanda-alvo da nova unidade (2 turnos de 8 h)
    "cenarios": cen["cenarios"],
    "premissas_cenarios": cen.get("premissas", {}),
}
# nomes em inglês (fases, postos, cenários, categorias), com o mesmo dicionário do site
EN = json.loads((RAIZ / "app/data/en.json").read_text(encoding="utf-8"))
def traduz(x):
    if isinstance(x, dict): return {EN.get(k, k): traduz(v) for k, v in x.items()}
    if isinstance(x, list): return [traduz(v) for v in x]
    return EN.get(x, x) if isinstance(x, str) else x
saida = {k: (v if k == "legenda" else traduz(v)) for k, v in saida.items()}
destino = RAIZ / "app/data/copiloto.json"
destino.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")).replace("NaN", "null"), encoding="utf-8")
print(f"{destino.relative_to(RAIZ)}: {destino.stat().st_size / 1024:.1f} kB")
