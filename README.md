# EUNNA: web + CRM en GitHub Pages con Firebase

## Estructura

- `js/firebase.js`: configuración de Firebase (pública, no es secreta).
- `firestore.rules`: reglas de la base de datos. Pegar en Firestore > Reglas.
- `storage.rules`: reglas de las fotos. Pegar en Storage > Reglas.
- `migrar/migrar.py`: pasa `datos/eunna.db` y las fotos a Firebase. Se ejecuta una vez.

## Diseño de datos

- `inmuebles`: todos los inmuebles, con datos internos. Solo CRM.
- `web_inmuebles`: copia con campos públicos de los inmuebles publicados. Es lo único que lee la web. Así los datos internos (propietario, notas, llavero) nunca llegan al navegador público.
- `web/config`: teléfono, dirección y textos públicos.
- `config/general`: resto de la configuración, solo CRM.
- `clientes`, `demandas`, `tareas`, `comentarios`: solo CRM.
- `solicitudes`: la web solo puede crear; el CRM las lee.

## Pasos

1. En Firebase Console, pega `firestore.rules` y `storage.rules` en sus pestañas Reglas.
2. Confirma el correo completo de tu socia en `js/firebase.js`, `firestore.rules` y `storage.rules`.
3. Descarga la clave de cuenta de servicio y guárdala como `migrar/serviceAccount.json`.
4. Ejecuta la migración:
   ```
   cd migrar
   pip install firebase-admin
   python migrar.py --db "..\..\datos\eunna.db" --clave serviceAccount.json
   ```
5. Revisa en Firestore que aparecen las colecciones.

## Antes de subir a GitHub

No subas nunca: `datos/`, los `.xlsx`, los `.txt`, `serviceAccount.json` ni los `.db`. El `.gitignore` ya los excluye.

## Web pública

Ya está en la raíz de esta carpeta: `index.html`, `venta.html`, `inmueble.html`, `contacto.html`, `quienes.html`, `servicios.html`, `legal.html`, con `js/web.js` y `css/web.css`. Lee de `web_inmuebles` y `web/config`, y envía los formularios a `solicitudes`.

Para verla en local, sirve la carpeta con un servidor estático, por ejemplo `python -m http.server` dentro de `firebase/`, y abre http://localhost:8000. No funciona abriendo el HTML directamente (`file://`), porque los módulos de Firebase necesitan http.

## Pendiente

- Reescribir el CRM (`crm.js`) con inicio de sesión y Firestore.
- Mantener `web_inmuebles` al día desde el CRM al guardar un inmueble.
- Subir las fotos nuevas desde el CRM a Storage, sin redimensionar.

## Felicitación de cumpleaños (Clientes > Campaña)

- La fecha de nacimiento va en la ficha del cliente (`fecha_nacimiento`). La casilla "No enviarle felicitación" (`sin_felicitacion`) lo excluye.
- Textos, imagen y servidor de correo se editan en el CRM, en Clientes > Campaña (`config/campana_cumple`). La imagen se sube a Storage (`fotos/campana_...`); la de por defecto está en `img/campana/` y en `functions/`.
- El envío lo hacen las funciones de `functions/` (plan Blaze): `cumpleanos` cada día a las 8:00 hora de España y `pruebaCumple` para el botón Prueba. Las imágenes van incrustadas en el correo (no se cargan de ninguna web). Cada envío queda en `campana_envios` y el cliente se marca con `cumple_enviado` (año) para no repetir.
- La plantilla del correo es `functions/plantilla.js` (la usa también la vista previa del CRM).

Para activarlo (una vez, desde la carpeta del proyecto en el PC, con Node 22 instalado):
```
npm install -g firebase-tools
firebase login
cd functions && npm install && cd ..
firebase functions:secrets:set SMTP_PASS      (pide la contraseña de la cuenta de correo)
firebase deploy --only functions
```
