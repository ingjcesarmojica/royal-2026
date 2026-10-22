# Royal CRM 2026 - Guía de Despliegue en Render

## Requisitos previos
- Cuenta en [Render.com](https://render.com)
- Repositorio en GitHub con el código del proyecto

## Paso 1: Subir código a GitHub

```bash
cd "C:\proyectos\CRM ROYAL 2026"
git init
git add .
git commit -m "Royal CRM 2026 - Initial commit"
git remote add origin https://github.com/TU_USUARIO/royal-crm-2026.git
git push -u origin main
```

## Paso 2: Desplegar en Render

### Opción A: Blueprints (Recomendado)
> Nota: el repo no incluye `render.yaml`. Si quieres usar Blueprints, primero créalo o usa la Opción B.

### Opción B: Manual
1. **Base de datos PostgreSQL:**
   - New → PostgreSQL
   - Plan: Free
   - Database Name: royal_crm
   - User: royal_crm_user
   - Region: misma región que los servicios web (por defecto Oregon)

2. **Backend API (NestJS):**
   - New → Web Service
   - Conecta el repositorio `ingjcesarmojica/royal-2026`
   - Runtime: Node
   - Build Command: `npm install --include=dev --no-audit --no-fund && npm run build --workspace=apps/api`
   - Start Command: `cd apps/api && node dist/main`
   - Variables de entorno:
     - `NODE_ENV` → production
     - `DATABASE_URL` → (Internal Database URL del PostgreSQL de Render; SSL se activa solo en producción)
     - `JWT_SECRET` → (generar uno aleatorio de 32+ caracteres)
     - `JWT_EXPIRATION` → 15m
     - `JWT_REFRESH_EXPIRATION` → 7d
     - `FRONTEND_URL` → `https://royal-crm-2026.onrender.com`
     - `DB_SSL` → true (opcional; en producción ya se activa solo)
    - Nota: `PORT` lo inyecta Render automáticamente (el código lo usa con `process.env.PORT`)
    - Variables adicionales recomendadas:
      - `DB_AUTO_MIGRATE` → `true` (aplica las migraciones al arrancar; el esquema **no** se sincroniza solo)
      - `SEED_ON_BOOT` → `true` solo la primera vez (crea admin, estados y plantillas); luego apágala
      - `ADMIN_EMAIL` / `ADMIN_PASSWORD` → credenciales del admin inicial (usa valores propios y cámbialas después)
      - `SWAGGER_ENABLED` → `false` (en producción queda deshabilitado por defecto)
    - El esquema se gestiona con migraciones: se aplican solas con `DB_AUTO_MIGRATE=true`,
      o manualmente con `npm run db:migrate`.

3. **Frontend Web:**
   - New → Web Service
   - Runtime: Node
   - Build Command: `npm install --include=dev --no-audit --no-fund && npm run build --workspace=apps/web`
   - Start Command: `cd apps/web && npm start`
   - Variables de entorno:
     - `NEXT_PUBLIC_API_URL` → URL del backend + `/api` (ej: `https://royal-crm-2026-api.onrender.com/api`)
     - `NODE_ENV` → production
   - Importante: después de cambiar variables `NEXT_PUBLIC_*`, haz
     **Trigger Deploy → Clear build cache & deploy** (se inyectan en tiempo de build).

## Paso 3: Ejecutar Seed

Si definiste `SEED_ON_BOOT=true` (solo la primera vez), el seed se ejecuta al arrancar.
Si no, ejecútalo manualmente desde la consola de Render en la raíz del repo:

```bash
npm run db:seed
```

El admin se crea con `ADMIN_EMAIL` / `ADMIN_PASSWORD` de las variables de entorno.
**Cambia la contraseña después del primer login.**

## Paso 4: Verificar

1. Abre la URL del frontend
2. Login con las credenciales de `ADMIN_EMAIL` / `ADMIN_PASSWORD`
   (por defecto en desarrollo: admin@royalcrm.com / admin123 — cámbialas después del primer login)

## Variables de Entorno Importantes

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | URL pública del backend (+ `/api`) | `https://royal-crm-2026-api.onrender.com/api` |
| `DATABASE_URL` | URL de conexión a PostgreSQL (Render) | `postgresql://user:pass@host:5432/db` |
| `FRONTEND_URL` | Origen permitido en CORS | `https://royal-crm-2026.onrender.com` |
| `JWT_SECRET` | Secreto para tokens JWT (aleatorio, 32+ caracteres) | (valor aleatorio) |
| `DB_AUTO_MIGRATE` | Aplicar migraciones al arrancar | `true` |
| `SEED_ON_BOOT` | Crear datos iniciales al arrancar | `true` (solo primera vez) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Credenciales del admin sembrado | (valores propios) |
| `SWAGGER_ENABLED` | Exponer Swagger en producción | `false` |
| `DB_HOST` | Host de PostgreSQL (solo si no usas `DATABASE_URL`) | `dpg-xxx.oregon-postgres.render.com` |

## Notas Importantes

- El tier **free** de Render apaga los servicios después de 15 min de inactividad
- La primera carga puede tardar 30-60 segundos en despertar
- Para producción, considera el plan **Starter** ($7/mes por servicio)
- Los logs están disponibles en el dashboard de Render

## URLs de Producción

- Frontend: `https://royal-crm-2026.onrender.com`
- Backend API: `https://royal-crm-2026-api.onrender.com/api`
- Swagger Docs: `https://royal-crm-2026-api.onrender.com/api/docs` (solo si `SWAGGER_ENABLED=true`)
