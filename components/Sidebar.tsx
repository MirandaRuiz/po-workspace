'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const nav = [
  { href: '/', label: 'Home', icon: '⌂' },
  { href: '/daily-log', label: 'Daily Log', icon: '📅' },
  { href: '/priority-week', label: 'Priority Week', icon: '🎯' },
  { href: '/backlog', label: 'Backlog', icon: '📋' },
  { href: '/brain-dump', label: 'Brain Dump', icon: '🧠' },
  { href: '/hu-creator', label: 'HU Creator', icon: '📝' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside style={{
      width: '220px',
      minWidth: '220px',
      background: 'var(--card)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
    }}>
      <div style={{ padding: '0 20px 28px' }}>
        <div style={{
          fontWeight: 800,
          fontSize: '20px',
          color: 'var(--primary)',
          letterSpacing: '-0.8px',
        }}>
          apex
        </div>
        <div style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '2px' }}>
          PO Workspace
        </div>
      </div>

      <nav style={{ flex: 1, padding: '0 12px' }}>
        {nav.map(item => {
          const active = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '14px',
                color: active ? 'var(--primary)' : 'var(--foreground)',
                textDecoration: 'none',
                marginBottom: '2px',
                background: active ? 'var(--accent)' : 'transparent',
                fontWeight: active ? 600 : 400,
              }}
            >
              <span style={{ fontSize: '16px', width: '20px', textAlign: 'center' }}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
        <div style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>Miranda Ruiz</div>
      </div>
    </aside>
  )
}
