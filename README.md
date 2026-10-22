# Royal CRM 2026

Sistema de gestión de relaciones con clientes para PyMEs.

## Stack Tecnológico

- **Frontend**: Next.js + TailwindCSS
- **Backend**: NestJS + TypeORM
- **Base de datos**: PostgreSQL
- **Autenticación**: OAuth2 (Google/Microsoft) + JWT
- **Compartido**: paquete `@royal-crm/shared` (tipos, constantes y utilidades)

## Requisitos Previos

- Node.js 18+
- Docker Desktop (para PostgreSQL y MailHog)
- npm

## Inicio Rápido

1. Clonar el repositorio e instalar dependencias (esto también compila `packages/shared`):
   ```bash
   npm install
   ```

2. Levantar servicios base:
   ```bash
   docker-compose up -d
   ```

3. Copiar archivo de entorno:
   ```bash
   copy .env.example .env
   ```
   En desarrollo, `.env.example` ya trae `DB_AUTO_MIGRATE=true` y `SEED_ON_BOOT=true`,
   por lo que las migraciones y el seed inicial se aplican solos al arrancar la API.
   En producción, usa valores propios para `JWT_SECRET`, `ADMIN_PASSWORD`, etc.

4. (Opcional) Ejecutar migraciones y seed de forma manual:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Iniciar en modo desarrollo:
   ```bash
   npm run dev
   ```

## Credenciales por Defecto (solo desarrollo)

- **Email**: admin@royalcrm.com
- **Password**: admin123

> Se pueden cambiar con `ADMIN_EMAIL` / `ADMIN_PASSWORD` en `.env`.
> **Cambia la contraseña después del primer login** y no uses estas credenciales en producción.

## Pruebas y calidad

```bash
npm test          # tests unitarios de la API (Jest)
npm run lint      # ESLint en api, web y shared
npm run build     # build de shared + api + web
```

## Estructura del Proyecto

```
royal-2026-master/
├── apps/
│   ├── api/          # Backend NestJS
│   └── web/          # Frontend Next.js
├── packages/
│   └── shared/       # Tipos y constantes compartidas (@royal-crm/shared)
├── docker-compose.yml
└── package.json
```

## Módulos

- Autenticación federada (Google/Microsoft) + email/password
- Gestión de clientes con campos personalizables
- Pipeline de estados tipo Kanban (arrastrar y soltar)
- Importación masiva de clientes vía CSV
- Mensajería WhatsApp y Email integrada
- Panel de configuración completo
- Dashboard con métricas de ventas
- Auditoría de acciones (clientes, usuarios, interacciones y cotizaciones)

## Notas

- Redis aparece en `docker-compose.yml` como servicio auxiliar; la app aún no lo utiliza.
- Swagger se sirve en `http://localhost:3001/api/docs` (deshabilitado en producción salvo `SWAGGER_ENABLED=true`).
