export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  const { question } = await req.json()

  const system = '你是温和、克制的命理顾问，给出依据与建议，避免绝对化结论。'
  const resp = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: `用户问题：${question}` }
    ],
    temperature: 0.7
  })

  const text = resp.choices[0]?.message?.content ?? '（暂无内容）'
  return NextResponse.json({ text })
}
