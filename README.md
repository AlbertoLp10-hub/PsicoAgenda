# PsicoAgenda

Aplicación web (PWA) Mobile First para que profesionales de la atención psicológica administren
en un solo lugar sus pacientes, expedientes, historial de sesiones, agenda, próximas consultas,
pendientes y recordatorios.

## Stack

- Next.js 15 (App Router, Server Actions) + React 19 + TypeScript
- Tailwind CSS
- PostgreSQL + Prisma
- Argon2id para contraseñas, AES-256-GCM para datos sensibles, Web Push para recordatorios

## Puesta en marcha

```bash
npm install
cp .env.example .env          # completa las variables
npx prisma migrate dev        # crea el esquema
npm run db:seed               # datos de demostración ficticios
npm run dev
```

Genera las claves de cifrado con `openssl rand -base64 32` (una para `APP_ENCRYPTION_KEY` y otra
para `APP_BLIND_INDEX_KEY`) y las de notificaciones con `npx web-push generate-vapid-keys`.

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilar y servir en producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Pruebas (Vitest) |
| `npm run db:seed` | Datos de demostración |

## Seguridad y privacidad

- Los datos personales y clínicos se cifran en la aplicación antes de guardarse; las búsquedas
  exactas usan índices ciegos HMAC.
- Sesiones opacas con cookie `httpOnly`, expiración de 12 horas y bloqueo automático por
  inactividad.
- Permisos por rol: el personal administrativo nunca ve contenido clínico.
- Cada lectura y modificación de un expediente queda registrada en la bitácora de auditoría.
- Las notificaciones son genéricas: nunca incluyen el nombre del paciente ni información clínica.
- Aislamiento multi-consultorio: todas las consultas filtran por `clinicId`.

## Recordatorios programados

El envío se dispara con un cron que llama al worker:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://tu-dominio/api/cron/reminders
```

El worker es idempotente: solo envía recordatorios vencidos y los marca como enviados.
