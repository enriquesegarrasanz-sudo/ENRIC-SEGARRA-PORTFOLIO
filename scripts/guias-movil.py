"""Genera la versión móvil a partir de pareja.js sin cambiar el esqueleto del taller.
Dependencias de compilación: numpy, scipy y fast-simplification 0.2.
"""
import base64
import json
import struct
from pathlib import Path

import fast_simplification
import numpy as np
from scipy.spatial import cKDTree

carpeta = Path(__file__).resolve().parents[1] / "dist/entradas/ligera"


def codificar(datos):
    return base64.b64encode(datos).decode("ascii")


def leer_indices(datos, caras):
    indices = []
    valor = bits = 0
    for octeto in datos:
        valor |= (octeto & 127) << bits
        if octeto < 128:
            indices.append((valor >> 1) ^ -(valor & 1))
            valor = bits = 0
        else:
            bits += 7
    f = np.array(indices, dtype=np.int32).reshape(caras, 3)
    f[:, 0] = np.cumsum(f[:, 0])
    f[:, 1:] += f[:, 0:1]
    return f


def empaquetar(f):
    delta = f.copy()
    delta[:, 1:] -= f[:, 0:1]
    delta[1:, 0] -= f[:-1, 0]
    salida = bytearray()
    for num in ((delta << 1) ^ (delta >> 31)).ravel().tolist():
        while num > 127:
            salida.append(128 | (num & 127))
            num >>= 7
        salida.append(num)
    return bytes(salida)


def ajustar(pieza):
    nombre = pieza[0]
    datos = base64.b64decode(pieza[3])
    n, caras = struct.unpack_from("<II", datos)
    if caras < 450 or nombre == "cuerpo_barro":
        return caras, caras
    origen, escala = np.frombuffer(datos, "<f4", 6, 8).reshape(2, 3)
    xyz = np.frombuffer(datos, "<u2", 3*n, 32).reshape(n, 3)
    rgb = np.frombuffer(datos, "u1", 3*n, 32+6*n).reshape(n, 3)
    f = leer_indices(datos[32+9*n:], caras)
    if nombre.endswith("_hebras"):
        # Cada mechón tiene ocho puntos y su propia orientación de textura.
        # Seleccionar mechones completos evita los huecos de una reducción por caras.
        assert n % 8 == 0 and caras == n//8*6
        grupos = f.reshape(-1, 6, 3) - np.arange(n//8)[:, None, None]*8
        assert grupos.min() == 0 and grupos.max() == 7
        ids = np.arange(0, n//8, 5)
        indices = (8*ids[:, None] + np.arange(8)).ravel()
        puntos = xyz[indices]
        caras_finales = (grupos[ids] + 8*np.arange(len(ids))[:, None, None]).reshape(-1, 3).astype(np.int32)
    else:
        # Preservar el contorno del rostro y la tela que acompaña el paso.
        detalle = .34 if nombre in ("cuerpo_lino", "cabeza_piel", "cabeza_floki_piel") else .20
        if "mirada" in nombre or "boca" in nombre:
            detalle = .16
        reales = (xyz*escala+origen).astype(np.float64)
        nuevos, caras_finales = fast_simplification.simplify(
            reales, f, target_count=max(300, round(caras*detalle)), agg=5
        )
        if len(caras_finales) < 60 or len(nuevos) >= n:
            return caras, caras
        indices = cKDTree(reales).query(nuevos)[1]
        puntos = np.clip(np.rint((nuevos-origen)/np.where(escala > 0, escala, 1)), 0, 65535).astype("<u2")
    for pos, stride in [(5, 6), (6, 2)]:
        if len(pieza) > pos and pieza[pos]:
            tabla = np.frombuffer(base64.b64decode(pieza[pos]), "u1").reshape(n, stride)
            pieza[pos] = codificar(tabla[indices].tobytes())
    assert caras_finales.max() < len(puntos) and caras_finales.min() >= 0
    buf = struct.pack("<II", len(puntos), len(caras_finales)) + datos[8:32]
    buf += puntos.tobytes() + rgb[indices].tobytes() + empaquetar(caras_finales)
    pieza[3] = codificar(buf)
    return caras, len(caras_finales)


def construir():
    fuente = (carpeta/"pareja.js").read_text(encoding="utf-8")
    for personaje in ("Enric", "Floki"):
        inicio = fuente.index("const guias"+personaje+"=") + len("const guias"+personaje+"=")
        datos, fin = json.JSONDecoder().raw_decode(fuente[inicio:])
        conteos = [ajustar(p) for p in datos["piezas"]]
        print(personaje, sum(x for x, _ in conteos), "->", sum(y for _, y in conteos))
        modelo = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
        fuente = fuente[:inicio]+modelo+fuente[inicio+fin:]
    (carpeta/"pareja-movil.js").write_bytes(fuente.encode("utf-8"))


if __name__ == "__main__":
    construir()
