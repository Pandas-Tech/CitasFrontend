# Dary Nails — Frontend React + TypeScript

Proyecto con **React + Vite + TypeScript**, manteniendo los endpoints del backend existente en Node.js.
Incluye login, JWT (como versión previa), sesión persistente, ruta protegida, dashboard por rol y diseño con el logo y cinco fotografías reales del estudio.

## Dónde colocar las imágenes

Todas las imágenes usadas por React viven en **`src/assets/images/`**:

```text
src/
  assets/
    images/
      logo-dary-nails.png
      local-1.jpg
      local-2.jpg
      local-3.jpg
      local-4.jpg
      local-5.jpg
    css/
      Login.css
      Dashboard.css
```

**Ya vienen dentro del ZIP**, usando las seis imágenes que compartiste (1 logo + 5 fotos). No necesitas copiarlas otra vez. Si decides reemplazar una foto, conserva el nombre exacto para evitar cambiar los imports.

Imports en `src/pages/Login.tsx`:

```tsx
import logo from '../assets/images/logo-dary-nails.png';
import local1 from '../assets/images/local-1.jpg';
```

El dashboard utiliza `logo-dary-nails.png`, `local-1.jpg` y `local-3.jpg` desde esa carpeta.
El archivo `public/favicon-dary-nails.png` es una copia del logo para la pestaña del navegador.

## Incorporar a tu proyecto React TS existente

1. Realiza un commit de tus cambios actuales, o una copia de seguridad.
2. Descomprime el ZIP.
3. Copia **el contenido de `src/`** del paquete a tu `C:\Workspace\DaryNails\Frontend\src\`, sobrescribiendo los archivos anteriores.
4. Copia `public/favicon-dary-nails.png` dentro de `Frontend/public/`.
5. En tu `index.html`, cambia el favicon y título por los valores del archivo de ejemplo (opcional, si solo quieres el login personalizado).
6. **NO reemplaces** tu `.env`, `.git`, `package.json`, `package-lock.json`, `node_modules` ni tus archivos `tsconfig*` existentes.

Instala dependencias desde `C:\Workspace\DaryNails\Frontend`:

```powershell
npm install axios react-router-dom
npm run dev
```

## Configuración

En tu archivo `Frontend/.env`, define:

```env
VITE_API_URL=http://localhost:3000/api
```

La API Node debe ejecutar `POST /api/usuarios/login` y `GET /api/usuarios/profile`.
Las contraseñas y las credenciales de Supabase se quedan en el backend; nunca utilices `VITE_` para secretos.

## Estructura

```text
src/
  api/api.ts
  assets/css/Login.css
  assets/css/Dashboard.css
  assets/images/logo-dary-nails.png
  assets/images/local-1.jpg ... local-5.jpg
  context/AuthContext.tsx
  pages/Login.tsx
  pages/Dashboard.tsx
  routes/ProtectedRoute.tsx
  types/auth.ts
  App.tsx
  App.css
  index.css
  main.tsx
  vite-env.d.ts
```

## Ejecutar proyecto de forma independiente

```bash
npm install
npm run dev
```

El backend Node no cambia con esta actualización visual.
La pantalla de registro de usuarios y los módulos reales de citas se desarrollarán después; no se simula funcionalidad que aún no existe.
