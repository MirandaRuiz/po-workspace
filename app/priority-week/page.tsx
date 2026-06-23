'use client'
import { useState, useMemo, useSyncExternalStore } from 'react'
import { load, save, KEYS } from '@/lib/storage'
import type { WeekEntry, WeekPriority } from '@/lib/storage'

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

function getWeekKey(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const week1 = new Date(d.getFullYear(), 0, 4)
  const weekNum = 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7)
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

function getWeekDates(weekKey: string): { start: Date; end: Date } {
  const [year, w] = weekKey.split('-W').map(Number)
  const jan4 = new Date(year, 0, 4)
  const startOfWeek = new Date(jan4)
  startOfWeek.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (w - 1) * 7)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  return { start: startOfWeek, end: endOfWeek }
}

function formatWeekLabel(weekKey: string) {
  const { start, end } = getWeekDates(weekKey)
  const fmt = (d: Date) => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
  return `${fmt(start)} – ${fmt(end)}`
}

function offsetWeek(weekKey: string, offset: number): string {
  const { start } = getWeekDates(weekKey)
  start.setDate(start.getDate() + offset * 7)
  return getWeekKey(start)
}


function emptyWeek(weekKey: string): WeekEntry {
  return { weekKey, priorities: [], summary: undefined }
}

export default function PriorityWeekPage() {
  const store = useMemo(() => makeStore<Record<string, WeekEntry>>(KEYS.weeks, {}), [])
  const [currentWeek, setCurrentWeek] = useState(getWeekKey())
  const allWeeks = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)
  const [newPriority, setNewPriority] = useState('')
  const [generating, setGenerating] = useState(false)
  const [updateInputs, setUpdateInputs] = useState<Record<string, string>>({})

  const week = allWeeks[currentWeek] ?? emptyWeek(currentWeek)
  const isCurrentWeek = currentWeek === getWeekKey()

  function updateWeek(updated: WeekEntry) {
    store.set({ ...allWeeks, [currentWeek]: updated })
  }

  function addPriority() {
    if (!newPriority.trim()) return
    const p: WeekPriority = {
      id: Date.now().toString(),
      text: newPriority,
      done: false,
      updates: [],
    }
    updateWeek({ ...week, priorities: [...week.priorities, p] })
    setNewPriority('')
  }

  function toggleDone(id: string) {
    updateWeek({
      ...week,
      priorities: week.priorities.map(p => p.id === id ? { ...p, done: !p.done } : p),
    })
  }

  function deletePriority(id: string) {
    updateWeek({ ...week, priorities: week.priorities.filter(p => p.id !== id) })
  }

  function addUpdate(id: string) {
    const text = updateInputs[id]?.trim()
    if (!text) return
    updateWeek({
      ...week,
      priorities: week.priorities.map(p =>
        p.id === id ? { ...p, updates: [...p.updates, `${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}: ${text}`] } : p
      ),
    })
    setUpdateInputs(prev => ({ ...prev, [id]: '' }))
  }

  async function generateSummary() {
    setGenerating(true)
    try {
      const dailyDays = load<Record<string, { date: string; top3: string[]; brainDump: unknown[] }>>(KEYS.daily, {})
      const { start, end } = getWeekDates(currentWeek)
      const days = Object.values(dailyDays).filter(d => {
        const date = new Date(d.date + 'T12:00:00')
        return date >= start && date <= end
      })

      const res = await fetch('/api/weekly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priorities: week.priorities, days }),
      })
      const data = await res.json()
      updateWeek({ ...week, summary: data.summary })
    } catch { alert('Error al generar resumen') }
    finally { setGenerating(false) }
  }

  const done = week.priorities.filter(p => p.done).length
  const total = week.priorities.length

  return (
    <div style={{ padding: '40px 48px', maxWidth: '800px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
        <button onClick={() => setCurrentWeek(offsetWeek(currentWeek, -1))} style={navBtn}>←</button>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.4px' }}>
            Semana {currentWeek.split('-W')[1]}
            {isCurrentWeek && <span style={{ marginLeft: '10px', fontSize: '11px', fontWeight: 600, background: '#6366f1', color: 'white', padding: '2px 8px', borderRadius: '20px' }}>ESTA SEMANA</span>}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--muted-foreground)', marginTop: '2px' }}>{formatWeekLabel(currentWeek)}</p>
        </div>
        <button onClick={() => setCurrentWeek(offsetWeek(currentWeek, 1))} style={navBtn}>→</button>
        {!isCurrentWeek && (
          <button onClick={() => setCurrentWeek(getWeekKey())} style={{ ...navBtn, fontSize: '12px', padding: '6px 12px' }}>
            Esta semana
          </button>
        )}
      </div>

      {/* Progress */}
      {total > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--muted-foreground)', marginBottom: '6px' }}>
            <span>{done} de {total} completadas</span>
            <span>{Math.round((done / total) * 100)}%</span>
          </div>
          <div style={{ height: '6px', background: 'var(--muted)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(done / total) * 100}%`, background: '#6366f1', borderRadius: '3px', transition: 'width 0.3s' }} />
          </div>
        </div>
      )}

      {/* Add priority */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <input
          value={newPriority}
          onChange={e => setNewPriority(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addPriority()}
          placeholder="Agregar prioridad de la semana..."
          style={{
            flex: 1, border: '1px solid var(--border)', borderRadius: '8px',
            padding: '10px 14px', fontSize: '14px', outline: 'none',
            background: 'var(--card)', color: 'var(--foreground)', fontFamily: 'inherit',
          }}
        />
        <button onClick={addPriority} disabled={!newPriority.trim()} style={{
          background: newPriority.trim() ? '#6366f1' : 'var(--muted)',
          color: newPriority.trim() ? 'white' : 'var(--muted-foreground)',
          border: 'none', borderRadius: '8px', padding: '10px 20px',
          fontSize: '14px', fontWeight: 500, cursor: newPriority.trim() ? 'pointer' : 'not-allowed',
        }}>
          + Agregar
        </button>
      </div>

      {/* Priorities list */}
      {week.priorities.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted-foreground)', fontSize: '14px' }}>
          Sin prioridades para esta semana. ¡Agrega la primera!
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
        {week.priorities.map(p => (
          <PriorityCard
            key={p.id}
            priority={p}
            updateInput={updateInputs[p.id] || ''}
            onUpdateInput={val => setUpdateInputs(prev => ({ ...prev, [p.id]: val }))}
            onToggle={() => toggleDone(p.id)}
            onDelete={() => deletePriority(p.id)}
            onAddUpdate={() => addUpdate(p.id)}
          />
        ))}
      </div>

      {/* Summary */}
      {week.priorities.length > 0 && (
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Resumen de semana
            </h2>
            <button onClick={generateSummary} disabled={generating} style={{
              background: generating ? 'var(--muted)' : '#6366f1',
              color: generating ? 'var(--muted-foreground)' : 'white',
              border: 'none', borderRadius: '6px', padding: '6px 14px',
              fontSize: '12px', fontWeight: 500, cursor: generating ? 'not-allowed' : 'pointer',
            }}>
              {generating ? 'Generando...' : '✨ Generar resumen'}
            </button>
          </div>
          {week.summary ? (
            <p style={{ fontSize: '14px', lineHeight: '1.7', color: 'var(--foreground)', whiteSpace: 'pre-wrap' }}>
              {week.summary}
            </p>
          ) : (
            <p style={{ fontSize: '13px', color: 'var(--muted-foreground)' }}>
              Genera un resumen al final de la semana para ver qué se logró y qué quedó pendiente.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function PriorityCard({ priority, updateInput, onUpdateInput, onToggle, onDelete, onAddUpdate }: {
  priority: WeekPriority
  updateInput: string
  onUpdateInput: (v: string) => void
  onToggle: () => void
  onDelete: () => void
  onAddUpdate: () => void
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div style={{
      background: 'var(--card)', border: '1px solid var(--border)',
      borderRadius: '10px', padding: '14px 16px',
      borderLeft: `3px solid ${priority.done ? '#22c55e' : '#6366f1'}`,
      opacity: priority.done ? 0.7 : 1,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button onClick={onToggle} style={{
          width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0,
          border: `2px solid ${priority.done ? '#22c55e' : 'var(--border)'}`,
          background: priority.done ? '#22c55e' : 'transparent',
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontSize: '11px',
        }}>
          {priority.done ? '✓' : ''}
        </button>
        <span style={{
          flex: 1, fontSize: '14px', fontWeight: 500,
          textDecoration: priority.done ? 'line-through' : 'none',
          color: 'var(--foreground)',
        }}>
          {priority.text}
        </span>
        {priority.updates.length > 0 && (
          <span style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>
            {priority.updates.length} actualización{priority.updates.length > 1 ? 'es' : ''}
          </span>
        )}
        <button onClick={() => setExpanded(!expanded)} style={iconBtn}>{expanded ? '▲' : '▼'}</button>
        <button onClick={onDelete} style={iconBtn}>×</button>
      </div>

      {expanded && (
        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          {priority.updates.length > 0 && (
            <div style={{ marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {priority.updates.map((u, i) => (
                <p key={i} style={{ fontSize: '12px', color: 'var(--muted-foreground)', margin: 0, lineHeight: '1.5' }}>
                  • {u}
                </p>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              value={updateInput}
              onChange={e => onUpdateInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && onAddUpdate()}
              placeholder="Agregar avance o cierre..."
              style={{
                flex: 1, border: '1px solid var(--border)', borderRadius: '6px',
                padding: '6px 10px', fontSize: '12px', outline: 'none',
                background: 'var(--muted)', color: 'var(--foreground)', fontFamily: 'inherit',
              }}
              autoFocus
            />
            <button onClick={onAddUpdate} disabled={!updateInput.trim()} style={{
              background: updateInput.trim() ? '#6366f1' : 'var(--muted)',
              color: updateInput.trim() ? 'white' : 'var(--muted-foreground)',
              border: 'none', borderRadius: '6px', padding: '6px 12px',
              fontSize: '12px', cursor: updateInput.trim() ? 'pointer' : 'not-allowed',
            }}>
              + Agregar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const navBtn: React.CSSProperties = {
  background: 'var(--card)', border: '1px solid var(--border)',
  borderRadius: '8px', padding: '6px 14px', fontSize: '16px',
  cursor: 'pointer', color: 'var(--foreground)',
}
const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: 'var(--muted-foreground)', fontSize: '14px', padding: '2px 4px',
}
