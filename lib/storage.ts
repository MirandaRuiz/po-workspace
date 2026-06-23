// Shared localStorage helpers

export function load<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback } catch { return fallback }
}

export function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

// ---- Types ----

export interface Meeting {
  id: string
  time: string      // "09:00"
  title: string
  notes: string
}

export interface DayEntry {
  date: string        // "2026-06-23"
  top3: string[]      // máx 3
  meetings: Meeting[]
  brainDump: DumpItem[]
  comments: string
}

export interface DumpItem {
  id: string
  content: string
  category: string
  priority: string
  summary: string
  tags: string[]
  createdAt: string
}

export interface WeekPriority {
  id: string
  text: string
  done: boolean
  updates: string[]   // comentarios/cierres
}

export interface WeekEntry {
  weekKey: string     // "2026-W26"
  priorities: WeekPriority[]
  summary?: string
}

export type TicketStatus = 'backlog' | 'todo' | 'in_progress' | 'done'
export type TicketType = 'story' | 'task' | 'bug' | 'epic'
export type TicketPriority = 'critical' | 'high' | 'medium' | 'low'

export interface Ticket {
  id: string
  key: string           // e.g. "APX-12"
  title: string
  description: string
  type: TicketType
  status: TicketStatus
  priority: TicketPriority
  tags: string[]
  createdAt: string
  updatedAt: string
}

// ---- Keys ----
export const KEYS = {
  brainDump: 'apex_brain_dump',
  daily: 'apex_daily',
  weeks: 'apex_weeks',
  hu: 'apex_hu_history',
  backlog: 'apex_backlog',
  ticketCounter: 'apex_ticket_counter',
}
