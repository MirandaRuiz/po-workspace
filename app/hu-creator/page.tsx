'use client'
import { useState } from 'react'

interface HUHistory {
  id: string
  context: string
  result: string
  createdAt: string
}

const STORAGE_KEY = 'apex_hu_history'

function loadHistory(): HUHistory[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

function saveHistory(items: HUHistory[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export default function HUCreatorPage() {
  const [context, setContext] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [refineMode, setRefineMode] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [history, setHistory] = useState<HUHistory[]>(loadHistory)
  const [activeHistory, setActiveHistory] = useState<HUHistory | null>(null)
  const [copied, setCopied] = useState(false)

  async function generate(isRefine = false) {
    const text = isRefine ? feedback : context
    if (!text.trim() || loading) return
    setLoading(true)

    try {
      const res = await fetch('/api/hu-creator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: text,
          refine: isRefine,
          previous: isRefine ? result : undefined,
        }),
      })
      const data = await res.json()
      setResult(data.result)

      if (!isRefine) {
        const entry: HUHistory = {
          id: Date.now().toString(),
          context: text,
          result: data.result,
          createdAt: new Date().toISOString(),
        }
        const updated = [entry, ...history].slice(0, 20)
        setHistory(updated)
        saveHistory(updated)
      }

      setFeedback('')
      setRefineMode(false)
    } catch {
      alert('Error al generar. Revisa tu API key.')
    } finally {
      setLoading(false)
    }
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function loadFromHistory(item: HUHistory) {
    setContext(item.context)
    setResult(item.result)
    setActiveHistory(item)
    setRefineMode(false)
  }

  return (
    <div style={{ padding: '40px 48px', maxWidth: '1100px', display: 'flex', gap: '32px' }}>
      {/* Main */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.4px' }}>HU Creator</h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: '14px', marginTop: '4px' }}>
            Da el contexto y obtén una Historia de Usuario estructurada a tu estilo.
          </p>
        </div>

        {/* Context Input */}
        <div style={{
          background: 'var(--card)', border: '1px solid var(--border)',
          borderRadius: '12px', padding: '16px', marginBottom: '16px',
        }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '8px' }}>
            CONTEXTO
          </label>
          <textarea
            value={context}
            onChange={e => setContext(e.target.value)}
            placeholder="Describe la funcionalidad, el problema que resuelve, quién la usa y para qué. Cuanto más contexto, mejor HU."
            style={{
              width: '100%', minHeight: '120px', border: 'none', outline: 'none',
              resize: 'none', fontSize: '14px', lineHeight: '1.6',
              background: 'transparent', color: 'var(--foreground)', fontFamily: 'inherit',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button
              onClick={() => generate(false)}
              disabled={loading || !context.trim()}
              style={primaryBtn(loading || !context.trim())}
            >
              {loading && !refineMode ? 'Generando...' : 'Generar HU ✨'}
            </button>
          </div>
        </div>

        {/* Result */}
        {result && (
          <div style={{
            background: 'var(--card)', border: '1px solid var(--border)',
            borderRadius: '12px', padding: '20px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                HISTORIA DE USUARIO
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setRefineMode(!refineMode)}
                  style={secondaryBtn}
                >
                  {refineMode ? 'Cancelar' : '✏️ Refinar'}
                </button>
                <button onClick={copyToClipboard} style={secondaryBtn}>
                  {copied ? '✓ Copiado' : '📋 Copiar'}
                </button>
              </div>
            </div>

            <pre style={{
              fontSize: '13px', lineHeight: '1.7',
              whiteSpace: 'pre-wrap', fontFamily: 'inherit',
              color: 'var(--foreground)', margin: 0,
            }}>
              {result}
            </pre>

            {refineMode && (
              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '8px' }}>
                  FEEDBACK PARA REFINAR
                </label>
                <textarea
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  placeholder="¿Qué quieres cambiar? Ej: 'El usuario debe ser el cliente final, no el admin' o 'Agrega criterio de aceptación para móvil'"
                  style={{
                    width: '100%', minHeight: '80px', border: '1px solid var(--border)',
                    borderRadius: '8px', padding: '10px', outline: 'none',
                    resize: 'none', fontSize: '13px', lineHeight: '1.6',
                    background: 'var(--muted)', color: 'var(--foreground)', fontFamily: 'inherit',
                  }}
                  autoFocus
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                  <button
                    onClick={() => generate(true)}
                    disabled={loading || !feedback.trim()}
                    style={primaryBtn(loading || !feedback.trim())}
                  >
                    {loading && refineMode ? 'Refinando...' : 'Refinar ✨'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* History Sidebar */}
      {history.length > 0 && (
        <div style={{ width: '240px', minWidth: '240px' }}>
          <h2 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
            Historial
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {history.map(item => (
              <button
                key={item.id}
                onClick={() => loadFromHistory(item)}
                style={{
                  background: activeHistory?.id === item.id ? 'var(--accent)' : 'var(--card)',
                  border: `1px solid ${activeHistory?.id === item.id ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: '8px', padding: '10px 12px',
                  textAlign: 'left', cursor: 'pointer', width: '100%',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--foreground)', marginBottom: '2px',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.context.slice(0, 40)}...
                </div>
                <div style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>
                  {new Date(item.createdAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function primaryBtn(disabled: boolean): React.CSSProperties {
  return {
    background: disabled ? 'var(--muted)' : 'var(--primary)',
    color: disabled ? 'var(--muted-foreground)' : 'white',
    border: 'none', borderRadius: '8px', padding: '8px 20px',
    fontSize: '14px', fontWeight: 500,
    cursor: disabled ? 'not-allowed' : 'pointer', transition: 'background 0.15s',
  }
}

const secondaryBtn: React.CSSProperties = {
  background: 'var(--muted)', color: 'var(--foreground)',
  border: '1px solid var(--border)', borderRadius: '8px',
  padding: '6px 14px', fontSize: '13px', cursor: 'pointer',
}
