# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a cualquier persona escribir y enviar una carta al Polo Norte y recibir de inmediato una postal de respuesta personalizada de Santa Claus, además de consultar las cartas enviadas recientemente en un buzón compartido.

El proyecto está pensado como una base limpia y lista para producción en Google Cloud Run, preparada para evolucionar fácilmente hacia respuestas generadas por inteligencia artificial y almacenamiento persistente.

---

## 2. Stack técnico

- **Framework:** Next.js (`^16.5.1`, App Router, `output: "standalone"`)
- **Librería de UI:** React (`^19.3.1`)
- **Lenguaje:** TypeScript (`^6.0.3`, modo estricto)
- **Estilos:** Tailwind CSS (`^4.3.5` con `@tailwindcss/postcss`) y fuentes de Google (`Plus Jakarta Sans`, `Playfair Display` y `Caveat` para escritura manuscrita)
- **Contenedor y despliegue:** Docker multi-etapa (`node:22-alpine`) configurado para Google Cloud Run (`0.0.0.0:8080`)

---

## 3. Funcionalidades

### Formulario de envío
- Ubicado en el panel izquierdo de [src/app/page.tsx](src/app/page.tsx).
- Incluye 3 campos obligatorios:
  - **Tu nombre**
  - **Tu ciudad**
  - **Tu carta para Santa** (con contador de caracteres en vivo y límite máximo de **500 caracteres**).
- Incluye **chips de sugerencias rápidas** (*Deseo especial*, *Saludar a Rodolfo*, *Agradecer el año*, *Regalo creativo*) que rellenan el texto de la carta con un clic.
- Al enviar mediante el botón **"Enviar carta al Polo Norte"**, deshabilita controles duplicados y muestra el estado de carga **"Los elfos están entregando tu carta..."**.
- Valida los datos tanto en cliente como en servidor, mostrando mensajes de error claros si falta algún campo o se excede el límite de 500 caracteres.

### Postal de Santa
- Ubicada en la primera pestaña (**"Postal de Santa"**) del buzón navideño en el panel derecho.
- Presenta un estado inicial vacío invitando a escribir una carta, un estado animado de entrega mientras responde el servidor y, al completarse el envío, muestra la respuesta en formato de **postal navideña realista**:
  - Marco exterior tipo bastón de dulce / correo aéreo (`.postal-marco-sello`) en rojo navideño (`#c41e2e`), verde navideño (`#166534`), blanco nieve (`#fffdf8`) y dorado (`#d49b27`) en tamaño amplio.
  - Estampilla perforada del Polo Norte (`.sello-postal-perforado`) acompañada de un matasellos circular decorativo.
  - Encabezado con nombre y ciudad del destinatario, mensaje redactado con **tipografía manuscrita** (`Caveat`, `--font-handwriting`), firma manuscrita **"Santa Claus, Polo Norte"** y pie con sello del taller y fecha.

### Diseño visual, paleta y atmósfera
- **Paleta de colores y papel antiguo:** Rojo navideño vibrante (`#c41e2e` / `#9c1421`), verde navideño (`#166534`), dorado (`#d49b27` y `#7a5409` para texto de alto contraste) y tinta sepia (`#241811` / `#523c2a`) sobre fondo y paneles con textura de papel de carta antiguo (`.fondo-papel-antiguo`, `.hoja-papel-antiguo`, `.postal-papel-antiguo`), con franja superior y borde de postal tipo bastón de dulce en tamaño amplio.
- **Nieve y figuras navideñas animadas:** Tres capas ligeras en el fondo (`.nieve-capa-1`, `.nieve-capa-2` y `.nieve-figuras`) con copos grandes y figuras navideñas nevadas (copos detallados, pinos nevados, estrellas, esferas, cristales y campanas). Usan `transform: translate3d(...)` en GPU (`z-index: 0`, `pointer-events: none`) detrás del contenido (`z-10`), atenuación en móvil (`max-width: 640px`) y respeto a `prefers-reduced-motion: reduce`.

### Cartas recientes
- Ubicada en la segunda pestaña (**"Cartas recientes"**) del buzón navideño.
- Consulta `GET /api/carta` al cargar la página y se actualiza automáticamente cada vez que se envía una carta nueva.
- Lista las cartas enviadas recientemente (de la más nueva a la más antigua) con nombre, ciudad, fecha, texto de la carta y un botón **"Ver postal"** para abrir la respuesta completa de Santa en la pestaña principal.

---

## 4. Estructura de archivos

```text
.
├── .dockerignore              # Excluye node_modules, .next, .git, .env* y archivos de clase
├── .gcloudignore              # Exclusiones para despliegues con gcloud
├── .gitignore                 # Reglas estándar de Next.js + .env*
├── Dockerfile                 # Build multi-etapa (deps -> builder -> runner) en puerto 8080
├── next.config.ts             # Configuración de Next.js con output: "standalone"
├── package.json               # Dependencias y scripts (dev, build, start, lint)
├── postcss.config.mjs         # Plugin @tailwindcss/postcss
├── tsconfig.json              # Configuración estricta de TypeScript y alias @/*
└── src/
    ├── app/
    │   ├── api/
    │   │   └── carta/
    │   │       └── route.ts   # Endpoints POST (validar, responder y guardar) y GET (listar)
    │   ├── globals.css        # Paleta de papel antiguo, nieve/figuras en GPU y estilos de postal
    │   ├── layout.tsx         # Fuentes, idioma (es) y metadatos de la aplicación
    │   └── page.tsx           # Interfaz principal responsiva en dos paneles
    └── lib/
        ├── santa.ts           # Tipos (CartaInput, CartaRecord) y generarRespuesta()
        └── store.ts           # Almacén en memoria del servidor (máximo 30 cartas recientes)
```

---

## 5. Cómo correr en local

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

3. **Probar el build de producción (opcional):**
   ```bash
   npm run build
   ```
   Para ejecutar el bundle `standalone` generado:
   ```bash
   node .next/standalone/server.js
   ```

---

## 6. Cómo desplegar en Cloud Run

El proyecto incluye `output: "standalone"` en `next.config.ts`, un `Dockerfile` multi-etapa que escucha en `0.0.0.0:8080` y los archivos `.dockerignore` y `.gcloudignore` configurados.

### Opción A: Despliegue directo desde el código fuente (recomendado)
```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

### Opción B: Construir imagen con Docker y desplegar
```bash
docker build -t gcr.io/TU_PROYECTO/correspondencia-santa .
docker push gcr.io/TU_PROYECTO/correspondencia-santa

gcloud run deploy correspondencia-santa \
  --image gcr.io/TU_PROYECTO/correspondencia-santa \
  --region us-central1 \
  --port 8080 \
  --allow-unauthenticated
```

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas por ahora (`src/lib/santa.ts`):** La función `generarRespuesta({ nombre, ciudad, carta })` selecciona entre varias plantillas festivas en español que incorporan nombre, ciudad y referencias a los elfos, Rodolfo o el trineo. Se definió como función `async` que retorna `Promise<string>` para poder reemplazar su implementación por una llamada a un modelo de IA sin modificar `route.ts` ni la interfaz.
- **Cartas guardadas en memoria (`src/lib/store.ts`):** Se usa un arreglo en memoria montado sobre `globalThis` (con un tope de 30 registros recientes) para mantener la aplicación libre de dependencias externas en esta primera etapa. Esto implica que las cartas se reinician si el servidor o contenedor de Cloud Run se detiene o escala a cero.
- **Output `standalone` y contenedor no-root:** Se habilitó `output: "standalone"` para reducir drásticamente el tamaño de la imagen final en Docker y acelerar el arranque en frío (cold start) de Cloud Run.

---

## 8. Pendientes

- **Conectar un modelo de IA para las respuestas de Santa:** Integrar la API de Gemini (por ejemplo con `@google/genai`) dentro de `generarRespuesta` en `src/lib/santa.ts` para generar respuestas únicas basadas en el contenido real de cada carta, manteniendo las plantillas actuales como respaldo (*fallback*).
- **Persistir las cartas de forma permanente:** Reemplazar el almacén en memoria de `src/lib/store.ts` por una base de datos persistente (como Cloud Firestore, Cloud SQL o Supabase) para conservar el historial entre reinicios e instancias de Cloud Run.
- **Moderación y límites de tasa (rate limiting):** Añadir validación de contenido y limitación de peticiones por IP si la aplicación se abre al público general.
