import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { content } = await req.json()

  if (!content?.trim()) {
    return NextResponse.json({ error: 'No content' }, { status: 400 })
  }

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `Eres el asistente de una Product Owner. Analiza este brain dump y clasifícalo.

Brain dump: "${content}"

Responde SOLO con JSON válido (sin markdown, sin texto extra):
{
  "category": "tarea|nota|reunion|informacion|idea|backlog",
  "priority": "alta|media|baja",
  "summary": "resumen de máx 80 chars",
  "tags": ["tag1", "tag2"],
  "action": "añadir al backlog|pendiente|informativo|ninguna"
}

Categorías:
- tarea: algo que hay que hacer
- nota: apunte rápido
- reunion: notas de reunión o pendiente de reunión
- informacion: dato o contexto relevante
- idea: propuesta o concepto nuevo
- backlog: ticket que debería ir al backlog del producto`,
      },
    ],
  })

  const raw = (message.content[0] as { text: string }).text.trim()

  try {
    const parsed = JSON.parse(raw)
    return NextResponse.json({ ok: true, classification: parsed })
  } catch {
    return NextResponse.json({ ok: true, classification: { category: 'nota', priority: 'media', summary: content.slice(0, 80), tags: [], action: 'ninguna' } })
  }
}
