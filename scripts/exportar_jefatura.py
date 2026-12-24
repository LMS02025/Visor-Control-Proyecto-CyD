#!/usr/bin/env python3
"""Exporta el registro «Instrucciones de Jefatura de Asesoría» a data/jefatura.json.

Uso: python3 scripts/exportar_jefatura.py <archivo db_list de la colección instrucciones>

El archivo es la salida de db_list (as_file=true): una línea JSON por documento, con
`id` y `data`. Se publican solo los campos que muestra el visor; se omiten los campos
internos de la tarea de sincronización (hilo, vistos, corte).
Imprime «sin cambios» si el contenido no varió, para no generar commits vacíos.
"""
import json, sys, datetime, pathlib

CAMPOS = ["fecha", "tipo", "materia", "instruccion", "responsables", "plazo", "plazoTxt", "estado", "alerta", "nota", "url"]
raiz = pathlib.Path(__file__).resolve().parent.parent
destino = raiz / "data" / "jefatura.json"

docs = []
for linea in open(sys.argv[1], encoding="utf-8"):
    i = linea.find("{")
    if i < 0:
        continue
    try:
        d = json.loads(linea[i:])
    except json.JSONDecodeError:
        continue
    if "data" in d and "id" in d:
        docs.append(d)

registros = []
for d in docs:
    x = d["data"]
    r = {"id": d["id"], **{k: x.get(k) for k in CAMPOS}}
    r["responsables"] = r["responsables"] or []
    r["respuestas"] = sorted(
        [{"id": s.get("id", ""), "fecha": s.get("fecha", ""), "de": s.get("de", ""), "texto": s.get("texto", "")} for s in (x.get("respuestas") or [])],
        key=lambda s: s["fecha"])
    registros.append(r)
registros.sort(key=lambda r: r["fecha"] or "", reverse=True)

nuevo = {"fuente": "Registro «Instrucciones de Jefatura de Asesoría» (claude.ai), alimentado desde el correo del Jefe de Asesoría y el Libro de Obra.",
         "registros": registros}
previo = json.loads(destino.read_text(encoding="utf-8")) if destino.exists() else {}
if {k: v for k, v in previo.items() if k != "actualizado"} == nuevo:
    print("sin cambios")
    sys.exit(0)
nuevo = {"actualizado": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), **nuevo}
destino.write_text(json.dumps(nuevo, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(registros)} registros exportados")
