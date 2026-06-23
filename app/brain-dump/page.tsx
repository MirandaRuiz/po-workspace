'use client'
import { useState, useRef } from 'react'

type Category = 'tarea' | 'nota' | 'reunion' | 'informacion' | 'idea' | 'backlog'
type ClassificationStatus = 'pending' | 'classified' | 'failed'

interface Entry {
  id: string
  content: string
  category: Category
  priority: 'alta' | 'media' | 'baja'
  summary: string
  tags: string[]
  action: string
  createdAt: string
  classificationStatus?: ClassificationStatus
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
const MAX_CHARS = 5000
const COUNTER_THRESHOLD = 500

function loadEntries(): Entry[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

function saveEntries(entries: Entry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

interface StatusMessage {
  text: string
  type: 'success' | 'error'
}

export default function BrainDumpPage() {
  const [entries, setEntries] = useState<Entry[]>(loadEntries)
  const [input, setInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<Category | 'all'>('all')
  const [message, setMessage] = useState<StatusMessage | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function showMessage(msg: StatusMessage, autoClearMs?: number) {
    if (messageTimerRef.current) clearTimeout(messageTimerRef.current)
    setMessage(msg)
    if (autoClearMs) {
      messageTimerRef.current = setTimeout(() => setMessage(null), autoClearMs)
    }
  }

  async function handleSubmit() {
    const trimmed = input.trim()
    if (!trimmed || saving) return
    if (input.length > MAX_CHARS) return

    setSaving(true)
    setMessage(null)

    // 1. Build entry with default values
    const id = Date.now().toString()
    const entry: Entry = {
      id,
      content: input,
      category: 'nota',
      priority: 'media',
      summary: input.slice(0, 80),
      tags: [],
      action: '',
      createdAt: new Date().toISOString(),
      classificationStatus: 'pending',
    }

    // 2. Save to localStorage immediately
    let savedList: Entry[]
    try {
      savedList = [entry, ...entries]
      saveEntries(savedList)
      setEntries(savedList)
    } catch {
      setSaving(false)
      showMessage({ text: 'No pudimos guardar tu nota. Inténtalo nuevamente.', type: 'error' })
      return
    }

    // 3. Clear input and confirm save — note is now safe
    setInput('')
    setSaving(false)
    showMessage({ text: 'Nota guardada', type: 'success' }, 3000)
    textareaRef.current?.focus()

    // 4. Attempt AI classification in the background
    try {
      const res = await fetch('/api/brain-dump', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: entry.content }),
      })
      const data = await res.json()
      const cls = data.classification

      const classified: Entry = {
        ...entry,
        category: cls.category || 'nota',
        priority: cls.priority || 'media',
        summary: cls.summary || entry.content.slice(0, 80),
        tags: cls.tags || [],
        action: cls.action || '',
        classificationStatus: 'classified',
      }

      setEntries(prev => {
        const updated = prev.map(e => e.id === id ? classified : e)
        saveEntries(updated)
        return updated
      })
    } catch {
      setEntries(prev => {
        const updated = prev.map(e =>
          e.id === id ? { ...e, classificationStatus: 'failed' as ClassificationStatus } : e
        )
        saveEntries(updated)
        return updated
      })
      showMessage({ text: 'La nota se guardó, pero no pudimos clasificarla.', type: 'error' })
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

  const remaining = MAX_CHARS - input.length
  const showCounter = remaining <= COUNTER_THRESHOLD
  const isDisabled = saving || !input.trim() || input.length > MAX_CHARS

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
        marginBottom: message ? '12px' : '24px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      }}>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
          }}
          placeholder="Suelta aquí lo que tienes en la cabeza... notas de reunión, tareas, ideas, info relevante. Pulsa ⌘+Enter para guardar."
          maxLength={MAX_CHARS}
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
            ⌘+Enter para guardar
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {showCounter && (
              <span style={{
                fontSize: '12px',
                color: remaining <= 100 ? '#ef4444' : 'var(--muted-foreground)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {remaining}
              </span>
            )}
            <button
              onClick={handleSubmit}
              disabled={isDisabled}
              style={{
                background: isDisabled ? 'var(--muted)' : 'var(--primary)',
                color: isDisabled ? 'var(--muted-foreground)' : 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 20px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                transition: 'background 0.15s',
              }}
            >
              {saving ? 'Guardando...' : 'Guardar nota'}
            </button>
          </div>
        </div>
      </div>

      {/* Status message */}
      {message && (
        <div style={{
          marginBottom: '24px',
          padding: '10px 16px',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 500,
          background: message.type === 'success' ? '#f0fdf4' : '#fef2f2',
          color: message.type === 'success' ? '#16a34a' : '#dc2626',
          border: `1px solid ${message.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
        }}>
          {message.type === 'success' ? '✓ ' : '⚠ '}{message.text}
        </div>
      )}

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
  const isPending = entry.classificationStatus === 'pending'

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
            {isPending && (
              <span style={{
                fontSize: '11px', color: 'var(--muted-foreground)',
                background: 'var(--muted)', padding: '2px 6px', borderRadius: '4px',
                fontStyle: 'italic',
              }}>
                Clasificando…
              </span>
            )}
          </div>
          <p style={{
            fontSize: '14px', color: 'var(--foreground)',
            marginBottom: '4px', lineHeight: '1.5',
            whiteSpace: 'pre-wrap',
          }}>
            {entry.content}
          </p>
          {entry.summary !== entry.content && !isPending && (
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
