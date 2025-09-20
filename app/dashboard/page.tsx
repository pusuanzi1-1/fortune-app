'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'

type Reading = { id: string; question: string; result: string | null; created_at: string }

export default function Dashboard() {
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [list, setList] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return router.replace('/auth')
      setEmail(data.user.email)
      await fetchList()
      setLoading(false)
    })
  }, [router])

  async function fetchList() {
    const { data } = await supabase
      .from('readings')
      .select('*')
      .order('created_at', { ascending: false })
    setList((data as Reading[]) || [])
  }

  async function createReading(e: React.FormEvent) {
    e.preventDefault()
    if (!question.trim()) return
    const { data: u } = await supabase.auth.getUser()
    if (!u.user) return router.replace('/auth')
    const { error } = await supabase.from('readings').insert({
      user_id: u.user.id,
      question,
      result: null
    })
    if (!error) {
      setQuestion('')
      await fetchList()
    } else {
      alert('保存失败：' + error.message)
    }
  }

  // 新增：调用 AI 路由并写回数据库
  async function generateResult(id: string, question: string) {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    })
    const data = await res.json()

    await supabase.from('readings')
      .update({ result: data.text })
      .eq('id', id)

    await fetchList()
  }

  return (
    <main className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold">仪表盘</h1>
      <p className="mt-2">已登录：{email ?? '...'}</p>

      <form onSubmit={createReading} className="mt-6 flex gap-2">
        <input
          className="flex-1 border rounded px-3 py-2"
          placeholder="输入本次问题（例如：今年事业如何？）"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button className="px-4 py-2 rounded bg-black text-white">保存</button>
      </form>

      <div className="mt-6 space-y-3">
        {loading ? '加载中…' : list.length === 0 ? '暂无记录' : null}
        {list.map((r) => (
          <div key={r.id} className="border rounded p-3">
            <div className="text-sm text-gray-500">
              {new Date(r.created_at).toLocaleString()}
            </div>
            <div className="font-medium">问题：{r.question}</div>
            <div className="text-gray-700">
              结果：{r.result ?? '（AI 接入后生成）'}
            </div>
            <button
              onClick={() => generateResult(r.id, r.question)}
              className="mt-2 px-3 py-1 border rounded"
            >
              生成结果
            </button>
          </div>
        ))}
      </div>
    </main>
  )
}


