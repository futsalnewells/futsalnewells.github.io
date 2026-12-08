# Ingresos del futsal · Newell's

App del equipo que sale a buscar ingresos para el futsal de Newell's, con el lema **Más juntos que nunca**. Tiene tres pestañas, pensadas para llegar a los **$20.000.000 por mes**:

- **Avance:** cuánto está cerrado de los 20 millones, qué empresas cerraron, cuáles están en negociación (alta, media o baja) y qué niveles tienen lugar. La vista **Proyección** muestra cómo quedaríamos si se cierran más lugares.
- **Espacios:** el estadio en 3D, las camisetas y las redes. Con la empresa al lado se arman las propuestas tocando los espacios, y **Avanzar** las convierte en una carpeta.
- **Carpeta:** el historial de carpetas, cada una a medida, que se baja en PDF.

## Usarla

- Dirección: **https://futsalnewells.github.io/** (compu o celular).
- Se entra con una cuenta de Google. Todos ven lo mismo al instante.
- Para instalarla en el celular: en Chrome, menú ⋮ → **Instalar app** (o **Agregar a la pantalla principal**). En iPhone, Safari → Compartir → **Agregar a inicio**.

## Quién entra

- Administra **facu.ysasa@gmail.com**.
- Para sumar a alguien: tocá tu inicial (arriba a la derecha) → **Personas con acceso** → su Gmail → **Dar acceso**. Desde ahí también se quita.

## Primera carga

La primera vez que entra quien administra, la app ofrece **importar los datos**: en el tablero original tocá el botón del celular (arriba a la derecha), **Copiar**, y pegalo en la app. Lleva empresas, carpetas, niveles, escudo, logos y fotos. Después, el mismo menú permite **Importar datos** o **Copiar respaldo** cuando haga falta.

## Costo: cero

- **Firebase, plan Spark:** gratis y sin tarjeta. Alcanza de sobra para el equipo (1 GiB guardado, 50.000 lecturas y 20.000 escrituras por día). Si alguna vez se pasara del límite, la app deja de guardar hasta el día siguiente: no cobra. **No pasar nunca al plan Blaze.**
- **GitHub Pages:** gratis con el repositorio público (organización gratuita futsalnewells). El código es público; los datos no: quedan en Firebase y solo los ve quien tiene acceso.

## Cómo se guardan los datos (Firestore)

- `planes/main`: niveles, precios, espacios y objetivo. `planes/marca`: escudo y logos de la portada.
- `empresas/*` y `carpetas/*`: un documento por empresa y por carpeta, para que varios carguen a la vez sin pisarse.
- `colaboradores/*`, `fotos/*` y `actividad/*`.
- `miembros/*`: los Gmail con acceso (solo los ve y cambia quien administra).

Cada documento guarda su contenido como texto en el campo `j`.

## Reglas de la base

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null && request.auth.token.email_verified == true; }
    function owner() { return signedIn() && request.auth.token.email.lower() in ['facu.ysasa@gmail.com']; }
    function member() { return owner() || (signedIn() && exists(/databases/$(database)/documents/miembros/$(request.auth.token.email.lower()))); }
    match /miembros/{email} {
      allow get: if member();
      allow list, create, update, delete: if owner();
    }
    match /{coll}/{doc} {
      allow read, write: if coll != 'miembros' && member();
    }
  }
}
```

`js/config.js` tiene la configuración web de Firebase: no es secreta, la seguridad la dan el ingreso con Google y estas reglas.
