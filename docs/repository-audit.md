# Repository Audit — POW-001

**Fecha:** 2026-06-23  
**Rama auditada:** `docs/pow-001-repository-audit`  
**Auditor:** Claude Code (lectura de código, sin ejecución)

---

## 1. Resumen ejecutivo

El repositorio contiene una aplicación Next.js funcional con cinco módulos operativos del MVP: Brain Dump, Backlog (Kanban), Daily Log, Priority Week y HU Creator. Todos los módulos persisten datos en `localStorage` del navegador; no existe base de datos activa. La integración con la API de Anthropic está operativa para tres flujos de IA. Supabase está declarado como dependencia pero no está conectado a ninguna tabla real. El código es limpio, legible y sin tests. La deuda técnica más crítica es la ausencia de persistencia real y la falta de autenticación.

---

## 2. Stack técnico

| Categoría | Tecnología | Versión | Estado |
|-----------|-----------|---------|--------|
| Framework | Next.js (App Router) | 16.2.9 | Activo |
| Lenguaje | TypeScript | ^5 | Activo |
| UI library | React | 19.2.4 | Activo |
| Estilos | Tailwind CSS v4 + CSS custom properties | ^4 | Activo |
| Drag & Drop | @dnd-kit/core + sortable + utilities | ^6 / ^10 / ^3 | Activo (Backlog) |
| IA | @anthropic-ai/sdk | ^0.105.0 | Activo |
| UI primitivos | @radix-ui (dialog, select, tabs, toast) | ^1.x | Instalado, sin uso |
| Iconos | lucide-react | ^1.21.0 | Instalado, sin uso |
| Supabase cliente | @supabase/ssr + supabase-js | ^0.12 / ^2 | Instalado, sin tablas |
| Utilidades | clsx | ^2.1.1 | Instalado, sin uso |
| Linting | ESLint + eslint-config-next | ^9 / 16.2.9 | Activo |
| Build tool | Webpack (interno de Next.js) | — | Activo |

### Observación sobre dependencias instaladas vs. usadas
`@radix-ui`, `lucide-react` y `clsx` están en `package.json` pero no se importan en ninguna página ni componente. Son candidatos a eliminar o a usar en módulos futuros.

---

## 3. Estructura del repositorio

```
po-workspace/
├── app/                          # Next.js App Router
│   ├── api/
│   │   ├── brain-dump/route.ts   # POST — clasifica texto con Claude Haiku
│   │   ├── hu-creator/route.ts   # POST — genera HU con Claude Sonnet
│   │   └── weekly-summary/route.ts # POST — genera resumen con Claude Haiku
│   ├── backlog/page.tsx          # Kanban con DnD
│   ├── brain-dump/page.tsx       # Captura + clasificación IA
│   ├── daily-log/page.tsx        # Log diario con navegación por fecha
│   ├── hu-creator/page.tsx       # Generador de Historias de Usuario
│   ├── priority-week/page.tsx    # Prioridades semanales + resumen
│   ├── globals.css               # Design tokens (CSS custom properties)
│   ├── layout.tsx                # Root layout con Sidebar
│   └── page.tsx                  # Homepage (dashboard de módulos)
├── components/
│   ├── Sidebar.tsx               # Único componente compartido activo
│   └── ui/                       # VACÍO — preparado para design system
├── lib/
│   ├── storage.ts                # Helpers localStorage + tipos de dominio
│   ├── supabase.ts               # Cliente browser Supabase (sin uso real)
│   └── supabase-server.ts        # Cliente SSR Supabase (sin uso real)
├── docs/
│   ├── architecture.md           # Actualizado en este issue
│   ├── backlog.md                # Backlog de producto (documento)
│   ├── claude-task-prompt.md     # Prompt para tareas con Claude
│   ├── data-model.md             # Modelo de datos objetivo
│   ├── github-workflow.md        # Flujo de trabajo Git
│   ├── product-definition.md     # Definición de producto
│   └── repository-audit.md      # Este documento
├── public/                       # Assets estáticos de Next.js (por defecto)
├── .env.local                    # Variables de entorno (API keys)
├── .github/                      # Templates de PR e issues
├── next.config.ts                # Configuración Next.js (vacía)
├── postcss.config.mjs            # Integración Tailwind CSS v4
└── tsconfig.json                 # TypeScript config
```

---

## 4. Rutas y pantallas

| Ruta | Componente | Funcional | Descripción |
|------|-----------|-----------|-------------|
| `/` | `app/page.tsx` | Sí | Dashboard de navegación a módulos. Nombre hardcodeado "Miranda". |
| `/brain-dump` | `app/brain-dump/page.tsx` | Sí | Input de texto libre + clasificación IA + filtros por categoría. |
| `/backlog` | `app/backlog/page.tsx` | Sí | Kanban 4 columnas con DnD, CRUD de tickets, filtros. |
| `/daily-log` | `app/daily-log/page.tsx` | Sí | Top 3 del día, reuniones, notas, brain dump contextual. |
| `/priority-week` | `app/priority-week/page.tsx` | Sí | Prioridades semanales, progreso, actualizaciones, resumen IA. |
| `/hu-creator` | `app/hu-creator/page.tsx` | Sí | Generación de Historias de Usuario + refinamiento + historial. |
| `/roadmap` | — | No | Solo referenciado en homepage como "Próximamente". |
| `/knowledge-base` | — | No | Solo referenciado en homepage como "Próximamente". |

### APIs internas

| Ruta | Método | Modelo IA | Función |
|------|--------|-----------|---------|
| `/api/brain-dump` | POST | claude-haiku-4-5-20251001 | Clasifica texto libre en categoría, prioridad, tags, acción |
| `/api/hu-creator` | POST | claude-sonnet-4-6 | Genera o refina Historia de Usuario estructurada |
| `/api/weekly-summary` | POST | claude-haiku-4-5-20251001 | Genera resumen ejecutivo de semana |

---

## 5. Componentes reutilizables

### Activos

| Componente | Archivo | Uso |
|-----------|---------|-----|
| `Sidebar` | `components/Sidebar.tsx` | Layout raíz, presente en todas las páginas |

### Internos a cada página (no extraídos)

Los siguientes componentes están definidos dentro del archivo de su página y no son reutilizables actualmente:

| Nombre | Definido en | Descripción |
|--------|------------|-------------|
| `FilterChip` | `brain-dump/page.tsx` | Chip de filtro activo/inactivo |
| `EntryCard` | `brain-dump/page.tsx` | Tarjeta de entrada clasificada |
| `KanbanColumn` | `backlog/page.tsx` | Columna del tablero Kanban |
| `TicketCard` | `backlog/page.tsx` | Tarjeta de ticket con DnD |
| `TicketModal` | `backlog/page.tsx` | Modal crear/editar ticket |
| `Field` | `backlog/page.tsx` | Wrapper de campo de formulario |
| `MeetingRow` | `daily-log/page.tsx` | Fila de reunión expandible |
| `DumpRow` | `daily-log/page.tsx` | Fila de item del brain dump |
| `SectionTitle` | `daily-log/page.tsx` | Título de sección con estilo fijo |
| `PriorityCard` | `priority-week/page.tsx` | Card de prioridad semanal con updates |

### Vacío preparado

- `components/ui/` — directorio creado pero sin archivos.

---

## 6. Manejo de datos

### Capa de persistencia actual: `lib/storage.ts`

```typescript
export function load<T>(key: string, fallback: T): T  // lee localStorage
export function save(key: string, value: unknown)       // escribe localStorage
```

**Todo el estado de la aplicación vive en localStorage del navegador.** No hay servidor de datos, no hay sincronización entre dispositivos, no hay backup.

### Tipos de dominio definidos en `lib/storage.ts`

| Tipo | Campos principales |
|------|--------------------|
| `Meeting` | id, time, title, notes |
| `DayEntry` | date, top3[], meetings[], brainDump[], comments |
| `DumpItem` | id, content, category, priority, summary, tags[], createdAt |
| `WeekPriority` | id, text, done, updates[] |
| `WeekEntry` | weekKey, priorities[], summary? |
| `Ticket` | id, key (APX-N), title, description, type, status, priority, tags[], createdAt, updatedAt |

### Claves localStorage

| Clave | Tipo de valor | Módulo |
|-------|--------------|--------|
| `apex_brain_dump` | `Entry[]` | Brain Dump |
| `apex_daily` | `Record<string, DayEntry>` | Daily Log |
| `apex_weeks` | `Record<string, WeekEntry>` | Priority Week |
| `apex_hu_history` | `HUHistory[]` | HU Creator |
| `apex_backlog` | `Ticket[]` | Backlog |
| `apex_ticket_counter` | `number` | Backlog |

### Supabase (preparado, inactivo)

- `lib/supabase.ts` — crea cliente browser con `createBrowserClient`.
- `lib/supabase-server.ts` — crea cliente SSR con cookies de Next.js.
- Ningún módulo de UI importa estos clientes.
- Las env vars `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` tienen valores placeholder en `.env.local`.

---

## 7. Datos mockeados

No existen archivos de mock data separados. Todos los datos son ingresados por el usuario y persisten en `localStorage`. Sin embargo, hay valores hardcodeados en el código:

| Valor hardcodeado | Ubicación | Riesgo |
|------------------|-----------|--------|
| `"Miranda"` en saludo | `app/page.tsx:58` | No es multi-usuario |
| `"Miranda Ruiz"` en Sidebar | `components/Sidebar.tsx:71` | No es multi-usuario |
| `"Fases 1, 2 y 3 — Disponible ahora"` | `app/page.tsx:66` | Texto de estado hardcodeado |
| Prefijo de ticket `APX-` | `backlog/page.tsx:44` | No configurable |

---

## 8. Estado de cada módulo

| Módulo | Funcional | IA integrada | Persistencia | Loading state | Empty state | Error state |
|--------|-----------|-------------|-------------|--------------|------------|------------|
| Brain Dump | ✅ | ✅ Haiku | localStorage | ✅ "Clasificando..." | ✅ mensaje | ✅ alert() |
| Backlog | ✅ | ❌ | localStorage | ❌ no hay | ✅ "Arrastra aquí" | ❌ no hay |
| Daily Log | ✅ | ✅ Haiku | localStorage | ✅ "..." | ✅ mensajes | ✅ alert() |
| Priority Week | ✅ | ✅ Haiku | localStorage | ✅ "Generando..." | ✅ mensaje | ✅ alert() |
| HU Creator | ✅ | ✅ Sonnet | localStorage | ✅ "Generando..." | — | ✅ alert() |
| Roadmap | ❌ no existe | — | — | — | — | — |
| Knowledge Base | ❌ no existe | — | — | — | — | — |

**Observación sobre errores:** todos los módulos con IA usan `alert()` nativo para mostrar errores. No hay sistema de notificaciones consistente, aunque `@radix-ui/react-toast` está instalado.

---

## 9. Deuda técnica

### Alta prioridad

1. **Sin persistencia real.** Todos los datos se pierden si el usuario limpia el navegador o cambia de dispositivo. `localStorage` tiene un límite de ~5MB. La infraestructura Supabase está instalada pero sin tablas ni uso.

2. **Sin autenticación.** La aplicación no tiene login. El nombre del usuario está hardcodeado. No existe sesión, roles ni multi-tenant.

3. **Manejo de errores con `alert()`.** Cinco módulos usan `alert()` nativo. El toast system de Radix está instalado pero sin implementar.

4. **Componentes no extraídos.** Decenas de componentes viven dentro de archivos de página. Dificulta reuso y testing. `components/ui/` está vacío.

### Media prioridad

5. **Sin tests.** No existe ningún archivo de test (`.test.ts`, `.spec.ts`, Cypress, Playwright). Funciones de negocio como `getWeekKey()`, `nextKey()` y los parsers de IA no tienen cobertura.

6. **Estilos inline proliferados.** Casi todo el CSS está en objetos `style={{}}` inline. `globals.css` solo define tokens y scrollbar. No hay clases de Tailwind en uso real. Dificulta mantenimiento y temas.

7. **Importación cruzada de datos entre módulos vía localStorage.** Backlog importa entradas de Brain Dump leyendo directamente `KEYS.brainDump`. Si cambia la estructura de datos de Brain Dump, Backlog puede romperse silenciosamente.

8. **La ANTHROPIC_API_KEY está expuesta en `.env.local` con valor real.** Aunque `.env.local` está en `.gitignore`, el valor no debería aparecer en archivos documentados ni en logs.

### Baja prioridad

9. **`components/ui/` vacío.** Directorio reservado sin contenido. Las dependencias de Radix están instaladas pero no hay wrappers.

10. **`lucide-react` y `clsx` instalados sin uso.** Peso innecesario mientras no se use.

11. **`next.config.ts` vacío.** Sin optimizaciones declaradas (imágenes, dominios, headers de seguridad).

12. **El nombre de la app es inconsistente.** El `package.json` usa `"apex"`, el sidebar muestra `apex`, el título de la pestaña dice `"Apex — PO Workspace"`. No hay definición canónica.

---

## 10. Riesgos

| Riesgo | Impacto | Probabilidad | Mitigación sugerida |
|--------|---------|-------------|---------------------|
| Pérdida de datos por limpieza de caché | Alto | Alta | Migrar a Supabase |
| API key de Anthropic en `.env.local` real | Alto | Media | Rotar key, usar variables de entorno seguras |
| Sin autenticación — cualquiera con acceso a la URL ve los datos | Alto | Alta | Añadir Supabase Auth |
| Datos corruptos en localStorage sin validación de esquema | Medio | Media | Añadir zod o validación en `load()` |
| `alert()` bloqueante en flujos de IA | Bajo | Alta | Implementar toast system |
| Cambio en estructura de BrainDump rompe importación en Backlog | Medio | Baja | Centralizar tipos, añadir tests |

---

## 11. Recomendaciones priorizadas

### P0 — Antes de cualquier nueva funcionalidad

1. **Activar Supabase y migrar persistencia.** Crear tablas para los tipos ya definidos en `lib/storage.ts`. Adaptar helpers `load`/`save` para operar contra Supabase. Los tipos de dominio ya están listos.

2. **Añadir autenticación básica.** Supabase Auth con email/magic link. Eliminar nombre hardcodeado del código; obtenerlo del perfil de usuario.

### P1 — Primera semana de desarrollo

3. **Implementar toast system.** Usar `@radix-ui/react-toast` ya instalado. Reemplazar todos los `alert()` por notificaciones no bloqueantes.

4. **Extraer componentes compartidos.** `FilterChip`, `Field`, `SectionTitle`, cards genéricas. Poblar `components/ui/`.

5. **Añadir validación de esquema en la capa de storage.** Usar zod para validar datos al leer de localStorage/Supabase, especialmente para JSON generado por IA.

### P2 — Siguiente ciclo

6. **Añadir tests para funciones críticas.** `getWeekKey`, `nextKey`, parser de respuesta IA, lógica de importación BrainDump→Backlog.

7. **Migrar estilos inline a clases Tailwind.** Definir un design system consistente usando los tokens de `globals.css`.

8. **Versionar prompts de IA.** Mover los prompts de los route handlers a `lib/ai/prompts/` o similar, con constantes nombradas y versionadas.

---

## 12. Propuesta del siguiente issue técnico

### POW-002 — Activar persistencia real con Supabase

**Objetivo:** reemplazar `localStorage` por Supabase como capa de persistencia, sin romper los flujos actuales.

**Alcance:**
- Crear proyecto Supabase y configurar variables de entorno reales.
- Crear migraciones para las tablas: `brain_dump_entries`, `daily_logs`, `backlog_tickets`, `week_entries`, `hu_history`.
- Añadir Supabase Auth con magic link.
- Actualizar `lib/storage.ts` para usar Supabase en lugar de localStorage.
- Mantener fallback a localStorage si Supabase no está disponible (modo offline).

**Criterios de aceptación:**
- Los datos persisten tras limpiar caché del navegador.
- Los datos persisten al abrir la app en otro dispositivo con el mismo usuario.
- Los flujos de IA siguen funcionando igual.
- No se modifica la UI existente.

---

## Notas de auditoría

**Aspectos confirmados leyendo el código:** estructura de archivos, tipos, flujos de datos, dependencias, prompts de IA, claves de localStorage, componentes definidos.

**Aspectos que requieren ejecución para confirmar:**
- Si la API key de Anthropic en `.env.local` está activa o expirada.
- El comportamiento real del DnD bajo carga o en mobile.
- Límites de tamaño de datos en localStorage con uso real.
- Si hay errores de TypeScript no capturados en build.
