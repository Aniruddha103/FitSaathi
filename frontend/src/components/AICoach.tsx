
import { useState } from 'react'
import { Send, Bot, User, Loader2 } from 'lucide-react'
import type { FitnessProfile } from './Onboarding'

interface AICoachProps {
  profile: FitnessProfile
  onBack: () => void
}

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function AICoach({ profile, onBack }: AICoachProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Hello ${profile.name}! I'm FitSaathi, your AI fitness coach. What would you like help with today?`,
    },
  ])

  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)

  const sendMessage = async () => {
    if (!question.trim() || loading) return

    const userMessage = question.trim()

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userMessage },
    ])

    setQuestion('')
    setLoading(true)

    try {
      const response = await fetch('http://127.0.0.1:8000/api/coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: profile.name,
          goal: profile.goal,
          level: profile.level,
          question: userMessage,
        }),
      })

      if (!response.ok) {
        throw new Error('Unable to get AI response')
      }

      const data = await response.json()

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply },
      ])
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Unable to connect to FitSaathi AI. Please try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-vyam-bg text-white p-5 md:p-8">
      <div className="max-w-4xl mx-auto flex flex-col h-[90vh]">

        <button
          onClick={onBack}
          className="text-vyam-muted hover:text-white text-left mb-6"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-6">
          <p className="text-vyam-lime text-sm font-semibold">
            YOUR PERSONAL FITNESS ASSISTANT
          </p>
          <h1 className="text-3xl font-bold mt-2">
            FitSaathi AI Coach
          </h1>
          <p className="text-vyam-muted mt-2">
            Ask questions. Get guidance. Stay consistent.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 bg-vyam-card border border-white/5 rounded-2xl p-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.role === 'user'
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >
              {message.role === 'assistant' && (
                <div className="bg-vyam-lime/10 text-vyam-lime p-2 rounded-lg h-fit">
                  <Bot size={20} />
                </div>
              )}

              <div
                className={`max-w-[80%] p-4 rounded-2xl text-sm whitespace-pre-wrap ${
                  message.role === 'user'
                    ? 'bg-vyam-lime text-black'
                    : 'bg-white/5 text-white'
                }`}
              >
                {message.content}
              </div>

              {message.role === 'user' && (
                <div className="bg-white/10 p-2 rounded-lg h-fit">
                  <User size={20} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-vyam-muted text-sm">
              <Loader2 className="animate-spin" size={18} />
              FitSaathi is thinking...
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-4">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendMessage()
            }}
            placeholder="Ask your fitness coach..."
            className="flex-1 bg-vyam-card border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-vyam-lime"
          />

          <button
            onClick={sendMessage}
            disabled={loading || !question.trim()}
            className="bg-vyam-lime text-black p-3 rounded-xl disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  )
}
