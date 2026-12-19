#!/usr/bin/env python3
"""
Migra eunna.db (SQLite) a Firestore y las fotos a Firebase Storage.
Se ejecuta UNA VEZ desde tu PC. No hace falta servidor.

Antes:
  pip install firebase-admin
  Firebase Console > Configuración del proyecto > Cuentas de servicio >
  "Generar nueva clave privada". Guarda el JSON como migrar/serviceAccount.json.
  ¡Ese archivo es secreto! No lo subas nunca a GitHub.

Uso (desde la carpeta firebase/migrar):
  python migrar.py --db "..\\..\\datos\\eunna.db" --clave serviceAccount.json
  python migrar.py ... --solo clientes,inmuebles     (migrar solo algunas tablas)
  python migrar.py ... --sin-fotos                   (no subir fotos)

Cuota gratuita de Firestore: 20.000 escrituras al día. El script cuenta
las escrituras; si pasas de 20.000 en un día, vuelve a ejecutarlo al día siguiente
con --solo para las tablas que falten (los documentos se sobrescriben, no se duplican).
"""
import argparse
import json
import os
import sqlite3
from collections import defaultdict

import firebase_admin
from firebase_admin import credentials, firestore, storage

BUCKET = "eunna-crm.firebasestorage.app"
LOTE = 400  # Firestore admite hasta 500 escrituras por lote

# Campos de la web pública. Solo estos se copian a web_inmuebles.
CAMPOS_WEB_INMUEBLE = [
    "ref", "titulo", "tipo", "estado", "en_venta", "en_alquiler", "en_traspaso",
    "precio_venta", "precio_alquiler", "precio_traspaso", "destacado", "exclusiva",
    "provincia", "poblacion", "zona", "planta", "m2_construidos", "m2_utiles",
    "habitaciones", "banos", "anio", "ascensor", "garaje", "terraza", "piscina",
    "aire", "trastero", "balcon", "cert_energetica", "descripcion", "fotos",
]

# Claves de la tabla config que se publican en web/config. Lo demás se queda en el CRM.
CLAVES_WEB = {"empresa", "telefono", "email", "direccion", "cp_ciudad", "equipo", "servicios",
              "hero_imagen", "hero_titulo", "hero_subtitulo", "hero_ref", "banner_venta", "banner_equipo"}
CLAVES_SECRETAS = {"agente"}  # nunca se suben


class Escritor:
    def __init__(self, db):
        self.db = db
        self.lote = db.batch()
        self.pendientes = 0
        self.total = 0

    def set(self, ref, datos):
        self.lote.set(ref, datos)
        self.pendientes += 1
        self.total += 1
        if self.pendientes >= LOTE:
            self.flush()

    def flush(self):
        if self.pendientes:
            self.lote.commit()
            self.lote = self.db.batch()
            self.pendientes = 0


def leer(con, tabla):
    cur = con.execute(f'SELECT * FROM "{tabla}"')
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, fila)) for fila in cur.fetchall()]


def migrar_tabla(con, db, tabla, escritor):
    filas = leer(con, tabla)
    for f in filas:
        escritor.set(db.collection(tabla).document(str(f["id"])), f)
    print(f"  {tabla}: {len(filas)} documentos")


def migrar_inmuebles(con, db, escritor, carpeta_fotos, sin_fotos, bucket):
    inmuebles = leer(con, "inmuebles")
    fotos_por_inm = defaultdict(list)
    for f in leer(con, "fotos"):
        fotos_por_inm[f["inmueble_id"]].append(f)

    publicados = 0
    for inm in inmuebles:
        fotos = sorted(fotos_por_inm.get(inm["id"], []), key=lambda x: x.get("orden") or 0)
        nombres = [x["archivo"] for x in fotos if x.get("archivo")]
        inm["fotos"] = nombres

        if not sin_fotos:
            for nombre in nombres:
                pass  # las fotos se suben abajo, todas juntas

        escritor.set(db.collection("inmuebles").document(str(inm["id"])), inm)

        if inm.get("publicar_web") == 1 and inm.get("estado") in ("Disponible", "Reservado"):
            publico = {k: inm.get(k) for k in CAMPOS_WEB_INMUEBLE}
            escritor.set(db.collection("web_inmuebles").document(str(inm["id"])), publico)
            publicados += 1

    print(f"  inmuebles: {len(inmuebles)} documentos, {publicados} publicados en web")


def subir_fotos(carpeta_fotos, bucket):
    """Sube todas las imágenes de datos/fotos a Storage como fotos/<nombre> (ruta plana)."""
    if not os.path.isdir(carpeta_fotos):
        print("  (no existe la carpeta de fotos, se omite)")
        return
    n = 0
    for nombre in sorted(os.listdir(carpeta_fotos)):
        ruta = os.path.join(carpeta_fotos, nombre)
        if os.path.isfile(ruta):
            bucket.blob(f"fotos/{nombre}").upload_from_filename(ruta)
            n += 1
    print(f"  fotos: {n} subidas a Storage")


def migrar_config(con, db, escritor):
    filas = {f["clave"]: f["valor"] for f in leer(con, "config")}
    for clave in CLAVES_SECRETAS:
        filas.pop(clave, None)

    for clave in ("equipo", "servicios"):
        if clave in filas and filas[clave]:
            try:
                filas[clave] = json.loads(filas[clave])
            except ValueError:
                pass

    escritor.set(db.collection("config").document("general"), filas)
    publica = {k: v for k, v in filas.items() if k in CLAVES_WEB}
    escritor.set(db.collection("web").document("config"), publica)

    no_publicadas = sorted(set(filas) - CLAVES_WEB)
    print(f"  config: {len(filas)} claves en CRM, {len(publica)} en web")
    print(f"  claves que NO van a la web: {', '.join(no_publicadas) or '(ninguna)'}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True, help="ruta a datos/eunna.db")
    ap.add_argument("--clave", required=True, help="JSON de la cuenta de servicio")
    ap.add_argument("--solo", help="tablas a migrar, separadas por coma")
    ap.add_argument("--sin-fotos", action="store_true")
    args = ap.parse_args()

    firebase_admin.initialize_app(credentials.Certificate(args.clave), {"storageBucket": BUCKET})
    db = firestore.client()
    bucket = storage.bucket()
    con = sqlite3.connect(args.db)
    carpeta_fotos = os.path.join(os.path.dirname(os.path.abspath(args.db)), "fotos")

    todas = ["clientes", "demandas", "tareas", "comentarios", "solicitudes", "inmuebles", "config"]
    tablas = args.solo.split(",") if args.solo else todas
    escritor = Escritor(db)

    for t in tablas:
        print(f"Migrando {t}...")
        if t == "inmuebles":
            migrar_inmuebles(con, db, escritor, carpeta_fotos, args.sin_fotos, bucket)
        elif t == "config":
            migrar_config(con, db, escritor)
        else:
            migrar_tabla(con, db, t, escritor)

    if not args.sin_fotos:
        print("Subiendo fotos...")
        subir_fotos(carpeta_fotos, bucket)

    escritor.flush()
    print(f"\nListo. Escrituras totales: {escritor.total}")
    con.close()


if __name__ == "__main__":
    main()
