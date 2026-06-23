'use client'
import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  DndContext, DragEndEvent, DragOverEvent, DragStartEvent,
  PointerSensor, useSensor, useSensors, DragOverlay, closestCorners,
  useDroppable,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { load, save, KEYS } from '@/lib/storage'
import type { Ticket, TicketStatus, TicketType, TicketPriority } from '@/lib/storage'

// ---- Config ----

const COLUMNS: { id: TicketStatus; label: string; color: string }[] = [
  { id: 'backlog',     label: 'Backlog',      color: '#94a3b8' },
  { id: 'todo',        label: 'Por hacer',    color: '#6366f1' },
  { id: 'in_progress', label: 'En progreso',  color: '#f59e0b' },
  { id: 'done',        label: 'Hecho',        color: '#22c55e' },
]

const TYPE_CONFIG: Record<TicketType, { label: string; icon: string; color: string }> = {
  story: { label: 'Historia', icon: '📖', color: '#6366f1' },
  task:  { label: 'Tarea',    icon: '✅', color: '#0ea5e9' },
  bug:   { label: 'Bug',      icon: '🐛', color: '#ef4444' },
  epic:  { label: 'Épica',    icon: '⚡', color: '#f59e0b' },
}

const PRIORITY_CONFIG: Record<TicketPriority, { label: string; color: string; icon: string }> = {
  critical: { label: 'Crítica', color: '#ef4444', icon: '🔴' },
  high:     { label: 'Alta',    color: '#f97316', icon: '🟠' },
  medium:   { label: 'Media',   color: '#f59e0b', icon: '🟡' },
  low:      { label: 'Baja',    color: '#22c55e', icon: '🟢' },
}

// ---- Storage helpers ----

function nextKey(): string {
  const n = load<number>(KEYS.ticketCounter, 0) + 1
  save(KEYS.ticketCounter, n)
  return `APX-${n}`
}

function makeStore<T>(key: string, defaultValue: T) {
  type Listener = () => void
  const listeners = new Set<Listener>()
  let cache: { raw: string | null; value: T } | null = null
  return {
    subscribe(cb: Listener): () => void {
      listeners.add(cb)
      return () => { listeners.delete(cb) }
    },
    getSnapshot(): T {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(key) : null
      if (cache !== null && cache.raw === raw) return cache.value
      let value: T
      try { value = (JSON.parse(raw || 'null') ?? defaultValue) as T } catch { value = defaultValue }
      cache = { raw, value }
      return value
    },
    getServerSnapshot(): T { return defaultValue },
    set(value: T): void { save(key, value); cache = null; listeners.forEach(cb => cb()) },
  }
}

// ---- Brain Dump import (pure merge, no side effects) ----

type BrainDumpEntry = { id: string; content: string; category: string; priority: string; tags: string[]; createdAt: string }

function mergeTicketsWithDumps(existing: Ticket[], dumps: BrainDumpEntry[]): Ticket[] | null {
  const existingIds = new Set(existing.map(t => t.id))
  const toImport = dumps.filter(d => d.category === 'backlog' && !existingIds.has('bd-' + d.id))
  if (toImport.length === 0) return null
  const newTickets: Ticket[] = toImport.map(d => ({
    id: 'bd-' + d.id,
    key: nextKey(),
    title: d.content.slice(0, 80),
    description: d.content,
    type: 'task' as const,
    status: 'backlog' as const,
    priority: (d.priority === 'alta' ? 'high' : d.priority === 'baja' ? 'low' : 'medium') as Ticket['priority'],
    tags: d.tags,
    createdAt: d.createdAt,
    updatedAt: d.createdAt,
  }))
  return [...existing, ...newTickets]
}

// ---- Main Page ----

export default function BacklogPage() {
  const store = useMemo(() => makeStore<Ticket[]>(KEYS.backlog, []), [])
  const tickets = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editTicket, setEditTicket] = useState<Ticket | null>(null)
  const [filterType, setFilterType] = useState<TicketType | 'all'>('all')
  const [filterPriority, setFilterPriority] = useState<TicketPriority | 'all'>('all')
  const [search, setSearch] = useState('')

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  useEffect(() => {
    const existing = store.getSnapshot()
    const dumps = load<BrainDumpEntry[]>(KEYS.brainDump, [])
    const merged = mergeTicketsWithDumps(existing, dumps)
    if (merged !== null) store.set(merged)
  }, [store])

  function handleDragStart(e: DragStartEvent) { setActiveId(String(e.active.id)) }

  function handleDragOver(e: DragOverEvent) {
    const overId = e.over?.id
    if (!overId || !activeId) return
    const col = COLUMNS.find(c => c.id === overId)
    if (col) {
      const updated = tickets.map(t => t.id === activeId ? { ...t, status: col.id, updatedAt: new Date().toISOString() } : t)
      store.set(updated)
    }
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveId(null)
    const overId = e.over?.id
    if (!overId || !activeId) return
    const col = COLUMNS.find(c => c.id === overId)
    if (col) {
      const updated = tickets.map(t => t.id === activeId ? { ...t, status: col.id, updatedAt: new Date().toISOString() } : t)
      store.set(updated)
    }
  }

  function createTicket(data: Omit<Ticket, 'id' | 'key' | 'createdAt' | 'updatedAt'>) {
    const ticket: Ticket = {
      ...data,
      id: Date.now().toString(),
      key: nextKey(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    store.set([ticket, ...tickets])
    setShowForm(false)
  }

  function updateTicket(updated: Ticket) {
    store.set(tickets.map(t => t.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : t))
    setEditTicket(null)
  }

  function deleteTicket(id: string) {
    store.set(tickets.filter(t => t.id !== id))
    setEditTicket(null)
  }

  const activeTicket = tickets.find(t => t.id === activeId)

  const filtered = tickets.filter(t => {
    if (filterType !== 'all' && t.type !== filterType) return false
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.key.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div style={{ padding: '32px 40px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.4px' }}>Backlog</h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: '13px', marginTop: '2px' }}>
            {tickets.length} tickets · {tickets.filter(t => t.status === 'done').length} completados
          </p>
        </div>
        <button onClick={() => setShowForm(true)} style={{
          background: '#6366f1', color: 'white', border: 'none',
          borderRadius: '8px', padding: '10px 20px', fontSize: '14px',
          fontWeight: 500, cursor: 'pointer',
        }}>
          + Nuevo ticket
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar ticket..."
          style={{
            border: '1px solid var(--border)', borderRadius: '6px', padding: '6px 12px',
            fontSize: '13px', outline: 'none', background: 'var(--card)',
            color: 'var(--foreground)', width: '180px',
          }}
        />
        <select value={filterType} onChange={e => setFilterType(e.target.value as TicketType | 'all')} style={selectStyle}>
          <option value="all">Todos los tipos</option>
          {(Object.keys(TYPE_CONFIG) as TicketType[]).map(t => (
            <option key={t} value={t}>{TYPE_CONFIG[t].icon} {TYPE_CONFIG[t].label}</option>
          ))}
        </select>
        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value as TicketPriority | 'all')} style={selectStyle}>
          <option value="all">Todas las prioridades</option>
          {(Object.keys(PRIORITY_CONFIG) as TicketPriority[]).map(p => (
            <option key={p} value={p}>{PRIORITY_CONFIG[p].icon} {PRIORITY_CONFIG[p].label}</option>
          ))}
        </select>
      </div>

      {/* Kanban Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', flex: 1, minHeight: 0 }}>
          {COLUMNS.map(col => {
            const colTickets = filtered.filter(t => t.status === col.id)
            return (
              <KanbanColumn
                key={col.id}
                column={col}
                tickets={colTickets}
                onOpen={setEditTicket}
              />
            )
          })}
        </div>

        <DragOverlay>
          {activeTicket && <TicketCard ticket={activeTicket} onOpen={() => {}} isDragging />}
        </DragOverlay>
      </DndContext>

      {/* Create / Edit Modal */}
      {(showForm || editTicket) && (
        <TicketModal
          ticket={editTicket}
          onClose={() => { setShowForm(false); setEditTicket(null) }}
          onCreate={createTicket}
          onUpdate={updateTicket}
          onDelete={deleteTicket}
        />
      )}
    </div>
  )
}

// ---- Kanban Column ----

function KanbanColumn({ column, tickets, onOpen }: {
  column: typeof COLUMNS[0]
  tickets: Ticket[]
  onOpen: (t: Ticket) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div
      ref={setNodeRef}
      style={{
        background: isOver ? '#f0f0ff' : 'var(--muted)',
        borderRadius: '12px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '400px',
        border: `1px solid ${isOver ? '#6366f1' : 'var(--border)'}`,
        transition: 'background 0.15s, border-color 0.15s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: column.color }} />
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)' }}>{column.label}</span>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--muted-foreground)', fontWeight: 600 }}>
          {tickets.length}
        </span>
      </div>

      <SortableContext items={tickets.map(t => t.id)} strategy={verticalListSortingStrategy}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {tickets.map(ticket => (
            <TicketCard key={ticket.id} ticket={ticket} onOpen={onOpen} />
          ))}
          {tickets.length === 0 && (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--muted-foreground)', fontSize: '12px' }}>
              Arrastra aquí
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  )
}

// ---- Ticket Card ----

function TicketCard({ ticket, onOpen, isDragging }: {
  ticket: Ticket
  onOpen: (t: Ticket) => void
  isDragging?: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortableDragging } = useSortable({ id: ticket.id })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.4 : 1,
  }

  const typeCfg = TYPE_CONFIG[ticket.type]
  const priCfg = PRIORITY_CONFIG[ticket.priority]

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background: isDragging ? '#f0f0ff' : 'var(--card)',
        border: `1px solid ${isDragging ? '#6366f1' : 'var(--border)'}`,
        borderRadius: '8px',
        padding: '12px',
        cursor: 'grab',
        boxShadow: isDragging ? '0 8px 24px rgba(99,102,241,0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
        userSelect: 'none',
      }}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(ticket)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
        <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', fontWeight: 500 }}>{ticket.key}</span>
        <span title={priCfg.label} style={{ fontSize: '12px' }}>{priCfg.icon}</span>
      </div>
      <p style={{ fontSize: '13px', fontWeight: 500, lineHeight: '1.4', margin: '0 0 8px', color: 'var(--foreground)' }}>
        {ticket.title}
      </p>
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '10px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px',
          background: typeCfg.color + '20', color: typeCfg.color,
        }}>
          {typeCfg.icon} {typeCfg.label}
        </span>
        {ticket.tags.slice(0, 2).map(tag => (
          <span key={tag} style={{ fontSize: '10px', color: 'var(--muted-foreground)', background: 'var(--muted)', padding: '2px 6px', borderRadius: '4px' }}>
            #{tag}
          </span>
        ))}
      </div>
    </div>
  )
}

// ---- Ticket Modal (Create / Edit) ----

function TicketModal({ ticket, onClose, onCreate, onUpdate, onDelete }: {
  ticket: Ticket | null
  onClose: () => void
  onCreate: (data: Omit<Ticket, 'id' | 'key' | 'createdAt' | 'updatedAt'>) => void
  onUpdate: (t: Ticket) => void
  onDelete: (id: string) => void
}) {
  const isEdit = !!ticket
  const [form, setForm] = useState({
    title: ticket?.title ?? '',
    description: ticket?.description ?? '',
    type: (ticket?.type ?? 'task') as TicketType,
    status: (ticket?.status ?? 'backlog') as TicketStatus,
    priority: (ticket?.priority ?? 'medium') as TicketPriority,
    tags: ticket?.tags.join(', ') ?? '',
  })

  function handleSubmit() {
    if (!form.title.trim()) return
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean)
    if (isEdit && ticket) {
      onUpdate({ ...ticket, ...form, tags })
    } else {
      onCreate({ ...form, tags })
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        background: 'var(--card)', borderRadius: '14px', padding: '28px',
        width: '560px', maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
            {isEdit ? `${ticket!.key} — Editar` : 'Nuevo ticket'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--muted-foreground)' }}>×</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Field label="Título *">
            <input
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="¿Qué hay que hacer?"
              style={fieldInput}
              autoFocus
            />
          </Field>

          <Field label="Descripción">
            <textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="Contexto, criterios de aceptación, notas..."
              style={{ ...fieldInput, minHeight: '100px', resize: 'vertical' }}
            />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <Field label="Tipo">
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as TicketType }))} style={fieldSelect}>
                {(Object.keys(TYPE_CONFIG) as TicketType[]).map(t => (
                  <option key={t} value={t}>{TYPE_CONFIG[t].icon} {TYPE_CONFIG[t].label}</option>
                ))}
              </select>
            </Field>
            <Field label="Prioridad">
              <select value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value as TicketPriority }))} style={fieldSelect}>
                {(Object.keys(PRIORITY_CONFIG) as TicketPriority[]).map(p => (
                  <option key={p} value={p}>{PRIORITY_CONFIG[p].icon} {PRIORITY_CONFIG[p].label}</option>
                ))}
              </select>
            </Field>
            <Field label="Estado">
              <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value as TicketStatus }))} style={fieldSelect}>
                {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Tags (separados por coma)">
            <input
              value={form.tags}
              onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
              placeholder="ej: frontend, auth, sprint-3"
              style={fieldInput}
            />
          </Field>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
          <div>
            {isEdit && (
              <button onClick={() => { if (confirm('¿Eliminar ticket?')) onDelete(ticket!.id) }} style={{
                background: 'none', border: '1px solid #ef4444', color: '#ef4444',
                borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer',
              }}>
                Eliminar
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={onClose} style={{ background: 'var(--muted)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer', color: 'var(--foreground)' }}>
              Cancelar
            </button>
            <button onClick={handleSubmit} disabled={!form.title.trim()} style={{
              background: form.title.trim() ? '#6366f1' : 'var(--muted)',
              color: form.title.trim() ? 'white' : 'var(--muted-foreground)',
              border: 'none', borderRadius: '8px', padding: '8px 20px',
              fontSize: '13px', fontWeight: 500, cursor: form.title.trim() ? 'pointer' : 'not-allowed',
            }}>
              {isEdit ? 'Guardar cambios' : 'Crear ticket'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </label>
      {children}
    </div>
  )
}

const fieldInput: React.CSSProperties = {
  width: '100%', border: '1px solid var(--border)', borderRadius: '8px',
  padding: '8px 12px', fontSize: '13px', outline: 'none',
  background: 'var(--muted)', color: 'var(--foreground)', fontFamily: 'inherit',
}
const fieldSelect: React.CSSProperties = {
  width: '100%', border: '1px solid var(--border)', borderRadius: '8px',
  padding: '8px 12px', fontSize: '13px', outline: 'none',
  background: 'var(--muted)', color: 'var(--foreground)', fontFamily: 'inherit',
  cursor: 'pointer',
}
const selectStyle: React.CSSProperties = {
  border: '1px solid var(--border)', borderRadius: '6px', padding: '6px 10px',
  fontSize: '13px', outline: 'none', background: 'var(--card)',
  color: 'var(--foreground)', cursor: 'pointer',
}
