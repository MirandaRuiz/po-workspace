'use client'
import { useState, useRef, useMemo, useSyncExternalStore } from 'react'
import { save, KEYS } from '@/lib/storage'
import type { DayEntry, Meeting, DumpItem } from '@/lib/storage'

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

const CATEGORY_COLOR: Record<string, string> = {
  tarea: '#6366f1', nota: '#64748b', reunion: '#f59e0b',
  informacion: '#0ea5e9', idea: '#ec4899', backlog: '#22c55e',
}
const CATEGORY_ICON: Record<string, string> = {
  tarea: '✅', nota: '📌', reunion: '🤝', informacion: 'ℹ️', idea: '💡', backlog: '📋',
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function formatDate(key: string) {
  return new Date(key + 'T12:00:00').toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })
}


function emptyDay(date: string): DayEntry {
  return { date, top3: ['', '', ''], meetings: [], brainDump: [], comments: '' }
}

export default function DailyLogPage() {
  const store = useMemo(() => makeStore<Record<string, DayEntry>>(KEYS.daily, {}), [])
  const [selectedDate, setSelectedDate] = useState(todayKey())
  const allDays = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)
  const [dumpInput, setDumpInput] = useState('')
  const [classifying, setClassifying] = useState(false)
  const [newMeeting, setNewMeeting] = useState({ time: '', title: '' })
  const [addingMeeting, setAddingMeeting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dumpRef = useRef<HTMLTextAreaElement>(null)

  const day = allDays[selectedDate] ?? emptyDay(selectedDate)

  function updateDay(updated: DayEntry) {
    store.set({ ...allDays, [selectedDate]: updated })
  }

  function setTop3(idx: number, val: string) {
    const top3 = [...day.top3]
    top3[idx] = val
    updateDay({ ...day, top3 })
  }

  function toggleTop3Done(idx: number) {
    const top3 = [...day.top3]
    const val = top3[idx]
    if (val.startsWith('✓ ')) top3[idx] = val.slice(2)
    else top3[idx] = '✓ ' + val
    updateDay({ ...day, top3 })
  }

  async function classifyDump() {
    if (!dumpInput.trim() || classifying) return
    setClassifying(true)
    try {
      const res = await fetch('/api/brain-dump', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: dumpInput }),
      })
      const data = await res.json()
      const cls = data.classification
      const item: DumpItem = {
        id: Date.now().toString(),
        content: dumpInput,
        category: cls.category || 'nota',
        priority: cls.priority || 'media',
        summary: cls.summary || dumpInput.slice(0, 80),
        tags: cls.tags || [],
        createdAt: new Date().toISOString(),
      }
      updateDay({ ...day, brainDump: [item, ...day.brainDump] })
      setDumpInput('')
      dumpRef.current?.focus()
    } catch { alert('Error al clasificar') }
    finally { setClassifying(false) }
  }

  function deleteDump(id: string) {
    updateDay({ ...day, brainDump: day.brainDump.filter(d => d.id !== id) })
  }

  function addMeeting() {
    if (!newMeeting.title.trim()) return
    const meeting: Meeting = {
      id: Date.now().toString(),
      time: newMeeting.time || '--:--',
      title: newMeeting.title,
      notes: '',
    }
    updateDay({ ...day, meetings: [...day.meetings, meeting].sort((a, b) => a.time.localeCompare(b.time)) })
    setNewMeeting({ time: '', title: '' })
    setAddingMeeting(false)
  }

  function deleteMeeting(id: string) {
    updateDay({ ...day, meetings: day.meetings.filter(m => m.id !== id) })
  }

  function updateMeetingNotes(id: string, notes: string) {
    updateDay({ ...day, meetings: day.meetings.map(m => m.id === id ? { ...m, notes } : m) })
  }

  // navegación de días
  function goDay(offset: number) {
    const d = new Date(selectedDate + 'T12:00:00')
    d.setDate(d.getDate() + offset)
    setSelectedDate(d.toISOString().slice(0, 10))
  }

  const isToday = selectedDate === todayKey()

  // búsqueda en brain dump del día
  const filteredDump = searchQuery.trim()
    ? day.brainDump.filter(d =>
        d.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : day.brainDump

  return (
    <div style={{ padding: '40px 48px', maxWidth: '980px' }}>
      {/* Header con navegación */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
        <button onClick={() => goDay(-1)} style={navBtn}>←</button>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.4px', textTransform: 'capitalize' }}>
              {formatDate(selectedDate)}
            </h1>
            {isToday && (
              <span style={{ fontSize: '11px', fontWeight: 600, background: '#6366f1', color: 'white', padding: '2px 8px', borderRadius: '20px' }}>
                HOY
              </span>
            )}
          </div>
        </div>
        <button onClick={() => goDay(1)} style={navBtn}>→</button>
        {!isToday && (
          <button onClick={() => setSelectedDate(todayKey())} style={{ ...navBtn, marginLeft: '8px', fontSize: '12px', padding: '6px 12px' }}>
            Ir a hoy
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Top 3 */}
        <section style={card}>
          <SectionTitle>Top 3 del día</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--muted-foreground)', width: '16px' }}>
                  {i + 1}
                </span>
                <input
                  value={day.top3[i] || ''}
                  onChange={e => setTop3(i, e.target.value)}
                  placeholder={`Prioridad ${i + 1}`}
                  style={{
                    flex: 1, border: 'none', borderBottom: '1px solid var(--border)',
                    padding: '6px 4px', fontSize: '14px', background: 'transparent',
                    outline: 'none', color: 'var(--foreground)',
                    textDecoration: day.top3[i]?.startsWith('✓ ') ? 'line-through' : 'none',
                    opacity: day.top3[i]?.startsWith('✓ ') ? 0.5 : 1,
                  }}
                />
                {day.top3[i]?.trim() && (
                  <button
                    onClick={() => toggleTop3Done(i)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '0 4px' }}
                    title={day.top3[i]?.startsWith('✓ ') ? 'Desmarcar' : 'Marcar como hecho'}
                  >
                    {day.top3[i]?.startsWith('✓ ') ? '↩' : '✓'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Reuniones */}
        <section style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <SectionTitle style={{ marginBottom: 0 }}>Reuniones</SectionTitle>
            <button onClick={() => setAddingMeeting(!addingMeeting)} style={smallBtn}>
              {addingMeeting ? 'Cancelar' : '+ Agregar'}
            </button>
          </div>

          {addingMeeting && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center' }}>
              <input
                type="time"
                value={newMeeting.time}
                onChange={e => setNewMeeting(p => ({ ...p, time: e.target.value }))}
                style={inputStyle}
              />
              <input
                value={newMeeting.title}
                onChange={e => setNewMeeting(p => ({ ...p, title: e.target.value }))}
                placeholder="Nombre de la reunión"
                onKeyDown={e => e.key === 'Enter' && addMeeting()}
                style={{ ...inputStyle, flex: 1 }}
                autoFocus
              />
              <button onClick={addMeeting} style={{ ...smallBtn, background: '#6366f1', color: 'white', border: 'none' }}>
                ✓
              </button>
            </div>
          )}

          {day.meetings.length === 0 && !addingMeeting && (
            <p style={{ fontSize: '13px', color: 'var(--muted-foreground)' }}>Sin reuniones registradas</p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {day.meetings.map(m => (
              <MeetingRow key={m.id} meeting={m} onDelete={() => deleteMeeting(m.id)} onNotesChange={notes => updateMeetingNotes(m.id, notes)} />
            ))}
          </div>
        </section>

        {/* Notas / comentarios */}
        <section style={card}>
          <SectionTitle>Notas del día</SectionTitle>
          <textarea
            value={day.comments}
            onChange={e => updateDay({ ...day, comments: e.target.value })}
            placeholder="Reflexiones, pendientes, observaciones del día..."
            style={{
              width: '100%', minHeight: '100px', border: 'none', outline: 'none',
              resize: 'none', fontSize: '13px', lineHeight: '1.6',
              background: 'transparent', color: 'var(--foreground)', fontFamily: 'inherit',
            }}
          />
        </section>

        {/* Brain Dump del día */}
        <section style={{ ...card, gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <SectionTitle style={{ marginBottom: 0 }}>Brain Dump del día</SectionTitle>
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              style={{ ...inputStyle, width: '160px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
            <textarea
              ref={dumpRef}
              value={dumpInput}
              onChange={e => setDumpInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) classifyDump() }}
              placeholder="Anota aquí lo que surge durante el día... ⌘+Enter para clasificar"
              style={{
                flex: 1, border: '1px solid var(--border)', borderRadius: '8px',
                padding: '10px 12px', fontSize: '13px', lineHeight: '1.5',
                outline: 'none', resize: 'none', minHeight: '64px',
                background: 'var(--muted)', color: 'var(--foreground)', fontFamily: 'inherit',
              }}
            />
            <button
              onClick={classifyDump}
              disabled={classifying || !dumpInput.trim()}
              style={{
                background: classifying || !dumpInput.trim() ? 'var(--muted)' : '#6366f1',
                color: classifying || !dumpInput.trim() ? 'var(--muted-foreground)' : 'white',
                border: 'none', borderRadius: '8px', padding: '0 16px',
                fontSize: '13px', fontWeight: 500, cursor: classifying || !dumpInput.trim() ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {classifying ? '...' : '✨ Clasificar'}
            </button>
          </div>

          {filteredDump.length === 0 && (
            <p style={{ fontSize: '13px', color: 'var(--muted-foreground)' }}>
              {searchQuery ? 'Sin resultados para esa búsqueda.' : 'Aún no hay entradas hoy.'}
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredDump.map(item => (
              <DumpRow key={item.id} item={item} onDelete={() => deleteDump(item.id)} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function MeetingRow({ meeting, onDelete, onNotesChange }: {
  meeting: Meeting; onDelete: () => void; onNotesChange: (n: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#6366f1', minWidth: '40px' }}>{meeting.time}</span>
        <span style={{ fontSize: '13px', flex: 1 }}>{meeting.title}</span>
        <button onClick={() => setExpanded(!expanded)} style={iconBtn}>{expanded ? '▲' : '▼'}</button>
        <button onClick={onDelete} style={iconBtn}>×</button>
      </div>
      {expanded && (
        <textarea
          value={meeting.notes}
          onChange={e => onNotesChange(e.target.value)}
          placeholder="Notas de esta reunión..."
          style={{
            width: '100%', marginTop: '8px', border: 'none', borderTop: '1px solid var(--border)',
            paddingTop: '8px', outline: 'none', resize: 'none', fontSize: '12px',
            lineHeight: '1.5', background: 'transparent', fontFamily: 'inherit',
            color: 'var(--foreground)', minHeight: '60px',
          }}
          autoFocus
        />
      )}
    </div>
  )
}

function DumpRow({ item, onDelete }: { item: DumpItem; onDelete: () => void }) {
  const color = CATEGORY_COLOR[item.category] || '#64748b'
  const icon = CATEGORY_ICON[item.category] || '📌'
  return (
    <div style={{
      display: 'flex', gap: '10px', alignItems: 'flex-start',
      padding: '10px 12px', borderRadius: '8px',
      background: 'var(--muted)', borderLeft: `3px solid ${color}`,
    }}>
      <span style={{ fontSize: '14px', marginTop: '1px' }}>{icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', margin: 0, lineHeight: '1.5', color: 'var(--foreground)' }}>{item.content}</p>
        {item.tags.length > 0 && (
          <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
            {item.tags.map(t => (
              <span key={t} style={{ fontSize: '11px', color: 'var(--muted-foreground)', background: 'var(--card)', padding: '1px 6px', borderRadius: '4px' }}>
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>
      <button onClick={onDelete} style={iconBtn}>×</button>
    </div>
  )
}

function SectionTitle({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <h2 style={{
      fontSize: '11px', fontWeight: 700, color: 'var(--muted-foreground)',
      textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px', ...style,
    }}>
      {children}
    </h2>
  )
}

const card: React.CSSProperties = {
  background: 'var(--card)', border: '1px solid var(--border)',
  borderRadius: '12px', padding: '20px',
}
const navBtn: React.CSSProperties = {
  background: 'var(--card)', border: '1px solid var(--border)',
  borderRadius: '8px', padding: '6px 14px', fontSize: '16px',
  cursor: 'pointer', color: 'var(--foreground)',
}
const smallBtn: React.CSSProperties = {
  background: 'var(--muted)', border: '1px solid var(--border)',
  borderRadius: '6px', padding: '4px 10px', fontSize: '12px',
  cursor: 'pointer', color: 'var(--foreground)',
}
const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: 'var(--muted-foreground)', fontSize: '14px', padding: '2px 4px',
}
const inputStyle: React.CSSProperties = {
  border: '1px solid var(--border)', borderRadius: '6px',
  padding: '6px 10px', fontSize: '13px', outline: 'none',
  background: 'var(--muted)', color: 'var(--foreground)', fontFamily: 'inherit',
}
