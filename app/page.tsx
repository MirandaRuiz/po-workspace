'use client'
import Link from 'next/link'

const today = new Date().toLocaleDateString('es-MX', {
  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
})

const modules = [
  {
    href: '/daily-log',
    icon: '📅',
    title: 'Daily Log',
    desc: 'Tu día en un vistazo: reuniones, top 3 prioridades y brain dump del día.',
    color: '#f59e0b',
    bg: '#fffbeb',
  },
  {
    href: '/priority-week',
    icon: '🎯',
    title: 'Priority Week',
    desc: 'Arma tus prioridades semanales, registra avances y genera resumen.',
    color: '#22c55e',
    bg: '#f0fdf4',
  },
  {
    href: '/backlog',
    icon: '📋',
    title: 'Backlog',
    desc: 'Kanban con tus tickets. Arrastra, crea y mueve entre columnas.',
    color: '#0ea5e9',
    bg: '#f0f9ff',
  },
  {
    href: '/brain-dump',
    icon: '🧠',
    title: 'Brain Dump',
    desc: 'Vuelca ideas, notas y tareas. La IA las clasifica automáticamente.',
    color: '#6366f1',
    bg: '#f0f0ff',
  },
  {
    href: '/hu-creator',
    icon: '📝',
    title: 'HU Creator',
    desc: 'Da contexto y obtén Historias de Usuario bien estructuradas a tu estilo.',
    color: '#ec4899',
    bg: '#fdf2f8',
  },
]

export default function HomePage() {
  return (
    <div style={{ padding: '40px 48px', maxWidth: '900px' }}>
      <div style={{ marginBottom: '40px' }}>
        <p style={{ fontSize: '13px', color: 'var(--muted-foreground)', textTransform: 'capitalize' }}>
          {today}
        </p>
        <h1 style={{ fontSize: '28px', fontWeight: 700, marginTop: '4px', letterSpacing: '-0.5px' }}>
          Hola, Miranda 👋
        </h1>
        <p style={{ color: 'var(--muted-foreground)', marginTop: '6px', fontSize: '15px' }}>
          Tu workspace de Product Owner. ¿Qué hacemos hoy?
        </p>
      </div>

      <section>
        <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>
          Fases 1, 2 y 3 — Disponible ahora
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {modules.map(m => (
            <Link key={m.href} href={m.href} style={{ textDecoration: 'none' }}>
              <div style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '24px',
                cursor: 'pointer',
                transition: 'box-shadow 0.15s, transform 0.15s',
              }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'
                  ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.boxShadow = 'none'
                  ;(e.currentTarget as HTMLElement).style.transform = 'none'
                }}
              >
                <div style={{
                  width: '44px', height: '44px', borderRadius: '10px',
                  background: m.bg, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '22px', marginBottom: '14px',
                }}>
                  {m.icon}
                </div>
                <div style={{ fontWeight: 600, fontSize: '16px', marginBottom: '6px', color: 'var(--foreground)' }}>
                  {m.title}
                </div>
                <div style={{ fontSize: '13px', color: 'var(--muted-foreground)', lineHeight: '1.5' }}>
                  {m.desc}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ marginTop: '40px' }}>
        <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>
          Próximamente — Fases 3 y 4
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
          {['Roadmap', 'Knowledge Base'].map(name => (
            <div key={name} style={{
              background: 'var(--muted)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '16px',
              opacity: 0.6,
            }}>
              <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--muted-foreground)' }}>{name}</div>
              <div style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '4px' }}>En construcción</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
