
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  Bot,
  User,
  ArrowLeft,
  Sparkles,
  Dumbbell,
  HeartPulse,
  Utensils,
  Trash2,
} from 'lucide-react'
import type { FitnessProfile } from './Onboarding'

interface AICoachProps {
  profile: FitnessProfile
  onBack: () => void
}

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const suggestions = [
  { icon: Dumbbell, text: 'Create a workout plan for me' },
  { icon: Utensils, text: 'Suggest a healthy diet' },
  { icon: HeartPulse, text: 'How can I improve my stamina?' },
]

export default function AICoach({ profile, onBack }: AICoachProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `# Hey ${profile.name}!

I'm **FitSaathi**, your personal AI fitness coach.

I know your goal is **${profile.goal}** and your current experience level is **${profile.level}**.

What would you like to work on today?`,
    },
  ])

  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    })
  }, [messages, loading])

  const sendMessage = async (text?: string) => {
    const userMessage = (text ?? question).trim()

    if (!userMessage || loading) return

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
        {
          role: 'assistant',
          content: data.reply || 'I could not generate a response. Please try again.',
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I am having trouble connecting to the server. Please check that FitSaathi backend is running and try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: `# Welcome back, ${profile.name}!

I'm ready to help you with your fitness journey. What shall we work on today?`,
      },
    ])
  }

  return (
    <div className="min-h-screen bg-vyam-bg text-white p-4 md:p-8">
      <div className="mx-auto flex h-[92vh] max-w-5xl flex-col">

        {/* Header */}
        <header className="mb-5 flex items-center justify-between border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="rounded-xl border border-white/10 p-2.5 text-gray-400 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={19} />
            </button>

            <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-vyam-lime text-black">
              <Bot size={26} />
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-vyam-bg bg-green-400" />
            </div>

            <div>
              <h1 className="font-bold text-lg">FitSaathi AI</h1>
              <p className="text-xs text-green-400">AI Fitness Coach · Online</p>
            </div>
          </div>

          <button
            onClick={clearChat}
            title="Clear conversation"
            className="rounded-xl border border-white/10 p-2.5 text-gray-400 transition hover:bg-white/10 hover:text-red-400"
          >
            <Trash2 size={18} />
          </button>
        </header>

        {/* Profile context */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-vyam-lime/10 px-3 py-1.5 text-xs text-vyam-lime">
            <Sparkles size={12} className="mr-1 inline" />
            Personalised for {profile.name}
          </span>
          <span className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-gray-400">
            {profile.goal}
          </span>
          <span className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-gray-400">
            {profile.level}
          </span>
        </div>

        {/* Chat */}
        <div className="flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-vyam-card p-4 md:p-6">

          <div className="space-y-6">
            <AnimatePresence initial={false}>
              {messages.map((message, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  className={`flex gap-3 ${
                    message.role === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-vyam-lime text-black">
                      <Bot size={19} />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 md:max-w-[80%] ${
                      message.role === 'user'
                        ? 'rounded-tr-sm bg-vyam-lime text-black'
                        : 'rounded-tl-sm border border-white/5 bg-[#19221b] text-gray-100'
                    }`}
                  >
                    {message.role === 'assistant' ? (
                      <div className="prose prose-invert prose-sm max-w-none break-words
                        prose-headings:mb-2 prose-headings:mt-4 prose-headings:font-bold prose-headings:text-vyam-lime
                        prose-h1:text-xl prose-h2:text-lg prose-h3:text-base
                        prose-p:my-2 prose-p:leading-7 prose-p:text-gray-200
                        prose-strong:font-bold prose-strong:text-white
                        prose-ul:my-2 prose-ol:my-2
                        prose-li:my-1 prose-li:text-gray-200
                        prose-blockquote:border-vyam-lime prose-blockquote:text-gray-300
                        prose-hr:border-white/10
                        prose-a:text-vyam-lime
                        prose-code:rounded prose-code:bg-black/30 prose-code:px-1 prose-code:py-0.5 prose-code:text-vyam-lime
                        prose-pre:rounded-xl prose-pre:bg-black/40
                        prose-table:text-sm
                        prose-th:border prose-th:border-white/10 prose-th:bg-white/5 prose-th:p-2
                        prose-td:border prose-td:border-white/10 prose-td:p-2
                      ">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap text-sm leading-6">
                        {message.content}
                      </p>
                    )}
                  </div>

                  {message.role === 'user' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      <User size={18} />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Animated typing indicator */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-vyam-lime text-black">
                  <Bot size={19} />
                </div>

                <div className="flex items-center gap-3 rounded-2xl bg-[#19221b] px-4 py-3">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        animate={{ y: [0, -5, 0] }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: dot * 0.15,
                        }}
                        className="h-2 w-2 rounded-full bg-vyam-lime"
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-400">
                    FitSaathi is thinking...
                  </span>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Suggested prompts */}
        {messages.length === 1 && !loading && (
          <div className="my-4 flex flex-wrap gap-2">
            {suggestions.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.text}
                  onClick={() => sendMessage(item.text)}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-vyam-card px-3 py-2.5 text-xs text-gray-300 transition hover:border-vyam-lime/50 hover:text-vyam-lime"
                >
                  <Icon size={15} />
                  {item.text}
                </button>
              )
            })}
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendMessage()
          }}
          className="mt-4 flex items-end gap-3 rounded-2xl border border-white/10 bg-vyam-card p-2 focus-within:border-vyam-lime/50"
        >
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage()
              }
            }}
            placeholder="Ask your fitness coach..."
            rows={1}
            className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-gray-500"
          />

          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="mb-0.5 rounded-xl bg-vyam-lime p-3 text-black transition hover:bg-[#d5ff80] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={19} />
          </button>
        </form>

        <p className="mt-2 text-center text-[10px] text-gray-600">
          FitSaathi AI can make mistakes. Verify important health and fitness advice.
        </p>
      </div>
    </div>
  )
}
