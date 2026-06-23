'use client'
import { useState, useRef, useEffect } from 'react'

type Category = 'tarea' | 'nota' | 'reunion' | 'informacion' | 'idea' | 'backlog'

interface Entry {
  id: string
  content: string
  category: Category
  priority: 'alta' | 'media' | 'baja'
  summary: string
  tags: string[]
  action: string
  createdAt: string
}

const CATEGORY_CONFIG: Record<Category, { label: string; color: string; bg: string; icon: string }> = {
  tarea:       { label: 'Tarea',       color: '#6366f1', bg: '#f0f0ff', icon: '✅' },
  nota:        { label: 'Nota',        color: '#64748b', bg: '#f8fafc', icon: '📌' },
  reunion:     { label: 'Reunión',     color: '#f59e0b', bg: '#fffbeb', icon: '🤝' },
  informacion: { label: 'Info',        color: '#0ea5e9', bg: '#f0f9ff', icon: 'ℹ️' },
  idea:        { label: 'Idea',        color: '#ec4899', bg: '#fdf2f8', icon: '💡' },
  backlog:     { label: 'Backlog',     color: '#22c55e', bg: '#f0fdf4', icon: '📋' },
}

const PRIORITY_CONFIG = {
  alta:  { label: 'Alta',  color: '#ef4444' },
  media: { label: 'Media', color: '#f59e0b' },
  baja:  { label: 'Baja',  color: '#22c55e' },
}

const STORAGE_KEY = 'apex_brain_dump'

function loadEntries(): Entry[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

function saveEntries(entries: Entry[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

export default function BrainDumpPage() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<Category | 'all'>('all')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { setEntries(loadEntries()) }, [])

  async function handleSubmit() {
    if (!input.trim() || loading) return
    setLoading(true)

    try {
      const res = await fetch('/api/brain-dump', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: input }),
      })
      const data = await res.json()
      const cls = data.classification

      const entry: Entry = {
        id: Date.now().toString(),
        content: input,
        category: cls.category || 'nota',
        priority: cls.priority || 'media',
        summary: cls.summary || input.slice(0, 80),
        tags: cls.tags || [],
        action: cls.action || 'ninguna',
        createdAt: new Date().toISOString(),
      }

      const updated = [entry, ...entries]
      setEntries(updated)
      saveEntries(updated)
      setInput('')
      textareaRef.current?.focus()
    } catch {
      alert('Error al clasificar. Revisa tu API key.')
    } finally {
      setLoading(false)
    }
  }

  function deleteEntry(id: string) {
    const updated = entries.filter(e => e.id !== id)
    setEntries(updated)
    saveEntries(updated)
  }

  const filtered = filter === 'all' ? entries : entries.filter(e => e.category === filter)

  const counts = entries.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div style={{ padding: '40px 48px', maxWidth: '900px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.4px' }}>Brain Dump</h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: '14px', marginTop: '4px' }}>
          Escribe lo que sea. La IA lo clasifica y organiza por ti.
        </p>
      </div>

      {/* Input */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        padding: '16px',
        marginBottom: '24px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      }}>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
          }}
          placeholder="Suelta aquí lo que tienes en la cabeza... notas de reunión, tareas, ideas, info relevante. Pulsa ⌘+Enter para clasificar."
          style={{
            width: '100%',
            minHeight: '100px',
            border: 'none',
            outline: 'none',
            resize: 'none',
            fontSize: '14px',
            lineHeight: '1.6',
            background: 'transparent',
            color: 'var(--foreground)',
            fontFamily: 'inherit',
          }}
          autoFocus
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
          <span style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>
            ⌘+Enter para clasificar
          </span>
          <button
            onClick={handleSubmit}
            disabled={loading || !input.trim()}
            style={{
              background: loading || !input.trim() ? 'var(--muted)' : 'var(--primary)',
              color: loading || !input.trim() ? 'var(--muted-foreground)' : 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 20px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {loading ? 'Clasificando...' : 'Clasificar ✨'}
          </button>
        </div>
      </div>

      {/* Filters */}
      {entries.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <FilterChip
            label={`Todo (${entries.length})`}
            active={filter === 'all'}
            onClick={() => setFilter('all')}
            color="#6366f1"
          />
          {(Object.keys(CATEGORY_CONFIG) as Category[]).map(cat => {
            const count = counts[cat] || 0
            if (count === 0) return null
            const cfg = CATEGORY_CONFIG[cat]
            return (
              <FilterChip
                key={cat}
                label={`${cfg.icon} ${cfg.label} (${count})`}
                active={filter === cat}
                onClick={() => setFilter(cat)}
                color={cfg.color}
              />
            )
          })}
        </div>
      )}

      {/* Entries */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filtered.length === 0 && entries.length === 0 && (
          <div style={{
            textAlign: 'center', padding: '48px',
            color: 'var(--muted-foreground)', fontSize: '14px',
          }}>
            Aún no hay nada aquí. ¡Escribe tu primer brain dump!
          </div>
        )}
        {filtered.map(entry => (
          <EntryCard key={entry.id} entry={entry} onDelete={() => deleteEntry(entry.id)} />
        ))}
      </div>
    </div>
  )
}

function FilterChip({ label, active, onClick, color }: {
  label: string; active: boolean; onClick: () => void; color: string
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '4px 12px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: 500,
        border: `1px solid ${active ? color : 'var(--border)'}`,
        background: active ? color : 'var(--card)',
        color: active ? 'white' : 'var(--muted-foreground)',
        cursor: 'pointer',
        transition: 'all 0.15s',
      }}
    >
      {label}
    </button>
  )
}

function EntryCard({ entry, onDelete }: { entry: Entry; onDelete: () => void }) {
  const cfg = CATEGORY_CONFIG[entry.category]
  const pCfg = PRIORITY_CONFIG[entry.priority]
  const date = new Date(entry.createdAt).toLocaleString('es-MX', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  })

  return (
    <div style={{
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: '10px',
      padding: '16px 20px',
      borderLeft: `3px solid ${cfg.color}`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '11px', fontWeight: 600,
              background: cfg.bg, color: cfg.color,
              padding: '2px 8px', borderRadius: '4px',
            }}>
              {cfg.icon} {cfg.label}
            </span>
            <span style={{
              fontSize: '11px', fontWeight: 500,
              color: pCfg.color,
            }}>
              ● {pCfg.label}
            </span>
            {entry.tags.map(tag => (
              <span key={tag} style={{
                fontSize: '11px', color: 'var(--muted-foreground)',
                background: 'var(--muted)', padding: '2px 6px', borderRadius: '4px',
              }}>
                #{tag}
              </span>
            ))}
          </div>
          <p style={{ fontSize: '14px', color: 'var(--foreground)', marginBottom: '4px', lineHeight: '1.5' }}>
            {entry.content}
          </p>
          {entry.summary !== entry.content && (
            <p style={{ fontSize: '12px', color: 'var(--muted-foreground)', fontStyle: 'italic' }}>
              {entry.summary}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>{date}</span>
          <button
            onClick={onDelete}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--muted-foreground)', fontSize: '14px', padding: '2px 6px',
              borderRadius: '4px',
            }}
            title="Eliminar"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  )
}
