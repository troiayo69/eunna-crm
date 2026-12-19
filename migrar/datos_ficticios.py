#!/usr/bin/env python3
"""
Carga datos FICTICIOS de prueba en Firestore: 10 clientes, 5 inmuebles y 5 demandas.
No usa datos reales ni toca datos/eunna.db. Todo lleva "FICTICIO" o IDs desde el 9001,
así que se puede borrar con --borrar cuando quieras.

Uso (desde la carpeta firebase/migrar, con serviceAccount.json en esa misma carpeta):
  python datos_ficticios.py --clave serviceAccount.json           (cargar)
  python datos_ficticios.py --clave serviceAccount.json --borrar  (borrar los ficticios)
"""
import argparse
from datetime import datetime

import firebase_admin
from firebase_admin import credentials, firestore

BASE = 9000  # los IDs ficticios van del 9001 al 9010 (clientes) y 9001-9005 (inmuebles y demandas)
AHORA = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

CLIENTES = [
    ("Ana García Ficticia", "600000001", "ana@ejemplo.test", "Comprador", True, False),
    ("Luis Pérez Ficticio", "600000002", "luis@ejemplo.test", "Vendedor", True, False),
    ("Marta López Ficticia", "600000003", "marta@ejemplo.test", "Inquilino", False, True),
    ("Javier Ruiz Ficticio", "600000004", "javier@ejemplo.test", "Inversor", False, True),
    ("Carmen Díaz Ficticia", "600000005", "carmen@ejemplo.test", "Propietario", True, False),
    ("Pablo Moreno Ficticio", "600000006", "pablo@ejemplo.test", "Comprador", False, True),
    ("Lucía Sánchez Ficticia", "600000007", "lucia@ejemplo.test", "Arrendador", True, False),
    ("David Martín Ficticio", "600000008", "david@ejemplo.test", "Comprador", False, True),
    ("Elena Gil Ficticia", "600000009", "elena@ejemplo.test", "Inquilino", False, True),
    ("Raúl Navarro Ficticio", "600000010", "raul@ejemplo.test", "Propietario", True, False),
]

INMUEBLES = [
    # ref, tipo, venta, precio_venta, alquiler, precio_alquiler, poblacion, zona, hab, banos, m2, publicar, propietario (índice 0-9)
    ("F-001", "Piso", True, 185000, False, None, "Valencia", "Ruzafa", 3, 2, 95, True, 4),
    ("F-002", "Ático", True, 240000, False, None, "Alboraya", "Centro", 3, 2, 120, True, 0),
    ("F-003", "Piso", False, None, True, 750, "Burjassot", "Centro", 2, 1, 70, True, 6),
    ("F-004", "Casa / Chalet", True, 320000, False, None, "Paterna", "Urbanización", 4, 3, 210, False, 9),
    ("F-005", "Estudio", False, None, True, 520, "Valencia", "Benimaclet", 1, 1, 40, False, 2),
]

DEMANDAS = [
    # cliente (índice), operacion, tipo, precio, poblacion, zona
    (0, "Venta", "Piso", 200000, "Valencia", "Ruzafa"),
    (2, "Alquiler", "Piso", 800, "Burjassot", ""),
    (3, "Venta", "Casa / Chalet", 300000, "Paterna", ""),
    (5, "Venta", "Ático", 230000, "Alboraya", ""),
    (7, "Alquiler", "Estudio", 500, "Valencia", "Benimaclet"),
]

TODAS_COLECCIONES = ["clientes", "inmuebles", "demandas", "web_inmuebles"]


def cargar(db):
    clientes_ids = []
    for k, (nombre, tel, mail, grupo, prop, dem) in enumerate(CLIENTES, start=1):
        cid = BASE + k
        clientes_ids.append(cid)
        db.collection("clientes").document(str(cid)).set({
            "id": cid, "nombre": nombre, "telefono": tel, "email": mail, "grupo": grupo,
            "origen": "Web", "es_propietario": 1 if prop else 0, "es_demandante": 1 if dem else 0,
            "calificacion": 3, "poblacion": "Valencia", "notas": "FICTICIO: dato de prueba",
            "alta": AHORA, "modificado": AHORA,
        })
    print(f"  clientes ficticios: {len(CLIENTES)}")

    for k, (ref, tipo, venta, pv, alq, pa, pob, zona, hab, banos, m2, publicar, prop) in enumerate(INMUEBLES, start=1):
        iid = BASE + k
        doc = {
            "id": iid, "ref": ref, "tipo": tipo, "estado": "Disponible",
            "en_venta": 1 if venta else 0, "precio_venta": pv,
            "en_alquiler": 1 if alq else 0, "precio_alquiler": pa, "en_traspaso": 0,
            "provincia": "Valencia", "poblacion": pob, "zona": zona,
            "direccion": "Calle Ficticia 1 (no se publica)", "habitaciones": hab, "banos": banos,
            "m2_construidos": m2, "publicar_web": 1 if publicar else 0, "destacado": 0,
            "alias": f"FICTICIO {ref}", "titulo": f"{tipo} de prueba en {pob}",
            "descripcion": "Inmueble de prueba. No es real.",
            "notas_internas": "FICTICIO", "propietario_id": clientes_ids[prop],
            "fotos": [], "alta": AHORA, "modificado": AHORA,
        }
        db.collection("inmuebles").document(str(iid)).set(doc)
        if publicar:
            pub = {c: doc.get(c) for c in ["ref", "titulo", "tipo", "estado", "en_venta", "en_alquiler", "en_traspaso",
                                           "precio_venta", "precio_alquiler", "precio_traspaso", "destacado", "provincia",
                                           "poblacion", "zona", "m2_construidos", "habitaciones", "banos", "descripcion"]}
            pub["id"] = iid
            pub["fotos"] = []
            db.collection("web_inmuebles").document(str(iid)).set(pub)
    print(f"  inmuebles ficticios: {len(INMUEBLES)} (3 publicados en web)")

    for k, (ci, op, tipo, precio, pob, zona) in enumerate(DEMANDAS, start=1):
        did = BASE + k
        db.collection("demandas").document(str(did)).set({
            "id": did, "cliente_id": clientes_ids[ci], "activa": 1, "estado": "En proceso",
            "operacion": op, "tipo": tipo, "precio": precio, "poblacion": pob, "zona": zona,
            "origen": "Web", "notas": "FICTICIO: demanda de prueba", "alta": AHORA, "modificado": AHORA,
        })
    print(f"  demandas ficticias: {len(DEMANDAS)}")


def borrar(db):
    total = 0
    for k in range(1, 11):
        for col in ["clientes"]:
            db.collection(col).document(str(BASE + k)).delete(); total += 1
    for k in range(1, 6):
        for col in ["inmuebles", "web_inmuebles", "demandas"]:
            db.collection(col).document(str(BASE + k)).delete(); total += 1
    print(f"  borrados {total} documentos ficticios (IDs 9001-9010 y 9001-9005)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--clave", required=True, help="JSON de la cuenta de servicio")
    ap.add_argument("--borrar", action="store_true", help="borrar los datos ficticios en vez de cargarlos")
    args = ap.parse_args()
    firebase_admin.initialize_app(credentials.Certificate(args.clave))
    db = firestore.client()
    if args.borrar:
        print("Borrando datos ficticios...")
        borrar(db)
    else:
        print("Cargando datos ficticios...")
        cargar(db)
    print("Listo.")


if __name__ == "__main__":
    main()
