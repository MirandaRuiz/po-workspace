import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export type BrainDumpCategory = 'tarea' | 'nota' | 'reunion' | 'informacion' | 'idea' | 'backlog'

export interface BrainDumpEntry {
  id: string
  content: string
  category: BrainDumpCategory
  summary: string
  tags: string[]
  created_at: string
  priority?: 'alta' | 'media' | 'baja'
}

export interface HUEntry {
  id: string
  title: string
  context: string
  result: string
  created_at: string
}
