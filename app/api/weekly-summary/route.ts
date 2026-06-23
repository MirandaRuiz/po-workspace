import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { priorities, days } = await req.json()

  const doneList = priorities.filter((p: { done: boolean }) => p.done).map((p: { text: string }) => `✅ ${p.text}`).join('\n')
  const pendingList = priorities.filter((p: { done: boolean }) => !p.done).map((p: { text: string }) => `⏳ ${p.text}`).join('\n')
  const daysSummary = days.map((d: { date: string; top3: string[]; brainDump: { content: string }[] }) =>
    `${d.date}: top3=[${d.top3.join(', ')}] entradas=${d.brainDump.length}`
  ).join('\n')

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 600,
    messages: [{
      role: 'user',
      content: `Eres asistente de una Product Owner. Genera un resumen ejecutivo de su semana.

Prioridades completadas:
${doneList || 'Ninguna marcada'}

Prioridades pendientes:
${pendingList || 'Ninguna'}

Actividad por día:
${daysSummary || 'Sin registros'}

Escribe un resumen en español, directo y útil:
1. Qué se logró esta semana (2-3 líneas)
2. Qué quedó pendiente y por qué importa (1-2 líneas)
3. Recomendación para la próxima semana (1 línea)

Tono: profesional pero humano. Máximo 150 palabras.`,
    }],
  })

  const summary = (message.content[0] as { text: string }).text
  return NextResponse.json({ ok: true, summary })
}
