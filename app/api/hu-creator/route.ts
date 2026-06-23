import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const HU_STYLE = `
Estructura de HU de Miranda (úsala SIEMPRE):

**Historia de Usuario:**
Como [rol/persona],
Quiero [acción o funcionalidad],
Para [beneficio o valor de negocio].

**Criterios de Aceptación:**
- Dado [contexto], Cuando [acción], Entonces [resultado esperado].
(mínimo 3 criterios, máximo 6)

**Notas técnicas / Contexto adicional:**
[Consideraciones relevantes para desarrollo, dependencias, edge cases]

**Definición de Hecho (DoD):**
- [ ] Criterios de aceptación verificados
- [ ] Pruebas unitarias escritas
- [ ] Code review aprobado
- [ ] Documentado si aplica

Estilo: directo, claro, orientado al usuario. Sin jerga innecesaria.
`

export async function POST(req: NextRequest) {
  const { context, refine, previous } = await req.json()

  if (!context?.trim()) {
    return NextResponse.json({ error: 'No context' }, { status: 400 })
  }

  const systemPrompt = `Eres experta en escritura de Historias de Usuario para equipos ágiles.
Trabajas con Miranda, una Product Owner. ${HU_STYLE}`

  const userMsg = refine && previous
    ? `Refina esta HU con el siguiente feedback:\n\nHU anterior:\n${previous}\n\nFeedback: ${context}`
    : `Escribe una HU completa basada en este contexto:\n\n${context}`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMsg }],
  })

  const result = (message.content[0] as { text: string }).text

  return NextResponse.json({ ok: true, result })
}
