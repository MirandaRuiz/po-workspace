# Architecture

## Stack técnico

| Área | Tecnología | Versión |
|------|-----------|---------|
| Framework | Next.js (App Router) | 16.2.9 |
| Lenguaje | TypeScript | ^5 |
| React | React | 19.2.4 |
| Estilos | Tailwind CSS v4 + CSS custom properties | ^4 |
| Drag & Drop | @dnd-kit/core, sortable, utilities | ^6 / ^10 / ^3 |
| Iconos | lucide-react | ^1.21.0 |
| UI primitivos | @radix-ui (dialog, select, tabs, toast) | declarados, sin uso activo |
| AI | @anthropic-ai/sdk | ^0.105.0 |
| Base de datos (futura) | Supabase (@supabase/ssr, supabase-js) | declarado, sin tablas reales |
| Utilidades | clsx | ^2.1.1 |

## Capas actuales

```
po-workspace/
├── app/                  # Next.js App Router
│   ├── api/              # Route Handlers (server-side)
│   │   ├── brain-dump/route.ts
│   │   ├── hu-creator/route.ts
│   │   └── weekly-summary/route.ts
│   ├── brain-dump/page.tsx
│   ├── backlog/page.tsx
│   ├── daily-log/page.tsx
│   ├── hu-creator/page.tsx
│   ├── priority-week/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── Sidebar.tsx       # único componente compartido activo
│   └── ui/               # directorio vacío
├── lib/
│   ├── storage.ts        # helpers localStorage + tipos de dominio
│   ├── supabase.ts       # cliente browser (no usado en páginas)
│   └── supabase-server.ts # cliente SSR (no usado en páginas)
└── docs/
```

## Rutas y pantallas

| Ruta | Archivo | Estado |
|------|---------|--------|
| `/` | `app/page.tsx` | Funcional (landing de módulos) |
| `/brain-dump` | `app/brain-dump/page.tsx` | Funcional con IA |
| `/backlog` | `app/backlog/page.tsx` | Funcional (Kanban + DnD) |
| `/daily-log` | `app/daily-log/page.tsx` | Funcional con IA |
| `/priority-week` | `app/priority-week/page.tsx` | Funcional con IA |
| `/hu-creator` | `app/hu-creator/page.tsx` | Funcional con IA |
| `/roadmap` | — | No existe (solo referenciado en homepage) |
| `/knowledge-base` | — | No existe (solo referenciado en homepage) |

## Persistencia actual

**Todo se almacena en `localStorage` del navegador.** No existe base de datos real.

| Clave localStorage | Tipo | Módulo |
|-------------------|------|--------|
| `apex_brain_dump` | `Entry[]` | Brain Dump |
| `apex_daily` | `Record<string, DayEntry>` | Daily Log |
| `apex_weeks` | `Record<string, WeekEntry>` | Priority Week |
| `apex_hu_history` | `HUHistory[]` | HU Creator |
| `apex_backlog` | `Ticket[]` | Backlog |
| `apex_ticket_counter` | `number` | Backlog (autoincrement key) |

## Variables de entorno

| Variable | Uso real | Estado |
|----------|----------|--------|
| `ANTHROPIC_API_KEY` | APIs de IA (brain-dump, hu-creator, weekly-summary) | Activo |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase (no usado en producción) | Placeholder |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase (no usado en producción) | Placeholder |

## Modelos de IA utilizados

| API Route | Modelo | Tokens máx |
|-----------|--------|-----------|
| `/api/brain-dump` | claude-haiku-4-5-20251001 | 512 |
| `/api/hu-creator` | claude-sonnet-4-6 | 1024 |
| `/api/weekly-summary` | claude-haiku-4-5-20251001 | 600 |

## Principios de arquitectura recomendados

### Estructura objetivo (adaptar cuando escale)

```
app/                     # Next.js App Router (mantener)
components/
  shared/                # componentes reutilizables entre módulos
  ui/                    # primitivos de diseño
lib/
  storage.ts             # mantener como capa de datos local
  supabase.ts            # activar cuando se migre a DB
features/
  brain-dump/
  backlog/
  daily-log/
  priority-week/
  hu-creator/
```

### Principios de datos

- Usar IDs estables.
- Almacenar timestamps en ISO 8601.
- Preferir soft delete para registros importantes de producto.
- Mantener historial de revisiones para roadmap e historias de usuario.
- Guardar salida de IA separada del contenido aprobado por el usuario.
- Validar JSON estructurado antes de persistir.

### Principios de IA

- La IA sugiere; el usuario aprueba.
- El contenido aprobado tiene mayor autoridad que los borradores generados.
- Cada resultado generado debe preservar su contexto de origen.
- Los prompts deben versionarse cuando cambien significativamente.

## Comandos de desarrollo

```bash
npm run dev     # servidor de desarrollo (puerto 3000)
npm run build   # compilar para producción
npm run start   # servidor de producción
npm run lint    # ESLint
```
