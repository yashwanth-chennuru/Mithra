import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowUp,
  Bot,
  ChevronDown,
  Ellipsis,
  FileText,
  FolderKanban,
  Menu,
  Moon,
  MoreHorizontal,
  Paperclip,
  Search,
  Settings2,
  Sparkles,
  SquarePen,
  Terminal,
  Sun,
  X,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type Message = {
  id: string
  role: 'assistant' | 'user'
  content: string
}

const conversations = [
  { title: 'Personal AI agent roadmap', time: 'Now', active: true },
  { title: 'Python tool architecture', time: '2h', active: false },
  { title: 'Memory and retrieval notes', time: 'Yesterday', active: false },
  { title: 'Interface references', time: 'Mon', active: false },
]

const initialMessages: Message[] = []

type StreamEvent =
  | { type: 'text-delta'; delta: string }
  | { type: 'error'; message: string }
  | { type: 'done' }

function App() {
  const [messages, setMessages] = useState(initialMessages)
  const [draft, setDraft] = useState('')
  const [isResponding, setIsResponding] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    const savedTheme = window.localStorage.getItem('mithra-theme')
    return savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    window.localStorage.setItem('mithra-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  function startNewConversation() {
    setMessages([])
    setDraft('')
    setIsSidebarOpen(false)
  }

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = draft.trim()

    if (!content || isResponding) {
      return
    }

    const userMessage: Message = { id: `user-${Date.now()}`, role: 'user', content }
    const assistantMessage: Message = { id: `assistant-${Date.now()}`, role: 'assistant', content: '' }
    const conversation = [...messages, userMessage]

    setMessages([...conversation, assistantMessage])
    setDraft('')
    setIsResponding(true)

    function updateAssistant(content: string) {
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantMessage.id ? { ...message, content } : message,
        ),
      )
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversation.map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
        }),
      })

      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.detail ?? `Request failed with status ${response.status}.`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let assistantContent = ''
      let streamBuffer = ''

      while (true) {
        const { done, value } = await reader.read()
        streamBuffer += decoder.decode(value, { stream: !done })

        const events = streamBuffer.split('\n\n')
        streamBuffer = events.pop() ?? ''

        for (const rawEvent of events) {
          const data = rawEvent
            .split('\n')
            .find((line) => line.startsWith('data: '))
            ?.slice(6)

          if (!data) {
            continue
          }

          const streamEvent = JSON.parse(data) as StreamEvent
          if (streamEvent.type === 'text-delta') {
            assistantContent += streamEvent.delta
            updateAssistant(assistantContent)
          }

          if (streamEvent.type === 'error') {
            throw new Error(streamEvent.message)
          }
        }

        if (done) {
          break
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The chat request could not be completed.'
      updateAssistant(`I could not respond: ${message}`)
    } finally {
      setIsResponding(false)
    }
  }

  return (
    <TooltipProvider delayDuration={250}>
      <div className="min-h-dvh bg-[#f6f6f2] text-[#20201e] dark:bg-[#151513] dark:text-[#efefea]">
        <div className="mx-auto flex min-h-dvh max-w-[1680px] overflow-hidden bg-[#fcfcfa] shadow-[0_0_0_1px_rgba(31,31,28,0.04)] dark:bg-[#1b1b18] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.04)]">
          {isSidebarOpen ? (
            <button
              type="button"
              aria-label="Close navigation"
              className="fixed inset-0 z-30 bg-[#171716]/50 backdrop-blur-[1px] lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
            />
          ) : null}

          <aside
            className={`fixed inset-y-0 left-0 z-40 flex w-[284px] flex-col border-r border-[#e9e9e4] bg-[#f7f7f4] p-4 transition-transform duration-200 dark:border-[#30302c] dark:bg-[#20201d] lg:static lg:translate-x-0 ${
              isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="mb-7 flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <div className="grid size-8 place-items-center rounded-[10px] bg-[#20201e] text-[#f8f8f5] shadow-sm">
                  <Sparkles className="size-4" strokeWidth={1.8} />
                </div>
                <span className="text-[15px] font-semibold tracking-[-0.02em]">Mithra</span>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                className="lg:hidden"
                aria-label="Close navigation"
                onClick={() => setIsSidebarOpen(false)}
              >
                <X />
              </Button>
            </div>

            <Button
              variant="outline"
              className="mb-5 h-10 w-full justify-start gap-2 rounded-xl border-[#e1e1db] bg-white px-3 text-[#393936] shadow-[0_1px_1px_rgba(20,20,18,0.02)] hover:bg-[#fbfbf8] dark:border-[#383833] dark:bg-[#292925] dark:text-[#e6e6df] dark:hover:bg-[#30302c]"
              onClick={startNewConversation}
            >
              <SquarePen className="size-3.5" />
              New conversation
              <span className="ml-auto text-[11px] text-[#aaa9a2]">Cmd K</span>
            </Button>

            <div className="mb-3 flex items-center gap-2 px-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#92918b] dark:text-[#96958c]">
              <span>Your conversations</span>
              <span className="h-px flex-1 bg-[#e6e6e0] dark:bg-[#353530]" />
            </div>

            <ScrollArea className="min-h-0 flex-1 pr-1">
              <nav aria-label="Conversations" className="space-y-1">
                {conversations.map((conversation) => (
                  <button
                    type="button"
                    key={conversation.title}
                    className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                      conversation.active
                        ? 'bg-white text-[#252522] shadow-[0_1px_2px_rgba(25,25,20,0.04)] dark:bg-[#2c2c28] dark:text-[#f1f1eb]'
                        : 'text-[#686762] hover:bg-white/70 hover:text-[#252522] dark:text-[#aaa9a1] dark:hover:bg-[#292925] dark:hover:text-[#f1f1eb]'
                    }`}
                    onClick={() => setIsSidebarOpen(false)}
                  >
                    <MessageMark active={conversation.active} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                      {conversation.title}
                    </span>
                    <span className="text-[11px] text-[#aaa9a2]">{conversation.time}</span>
                  </button>
                ))}
              </nav>

              <div className="mt-7 px-2">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#92918b] dark:text-[#96958c]">
                  Workspace
                </p>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] text-[#686762] hover:bg-white/70 hover:text-[#252522] dark:text-[#aaa9a1] dark:hover:bg-[#292925] dark:hover:text-[#f1f1eb]"
                >
                  <FolderKanban className="size-3.5" />
                  Agent building
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] text-[#686762] hover:bg-white/70 hover:text-[#252522] dark:text-[#aaa9a1] dark:hover:bg-[#292925] dark:hover:text-[#f1f1eb]"
                >
                  <FileText className="size-3.5" />
                  Project notes
                </button>
              </div>
            </ScrollArea>

            <div className="mt-4">
              <Separator className="mb-3 bg-[#e6e6e0] dark:bg-[#353530]" />
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left hover:bg-white/70 dark:hover:bg-[#292925]"
              >
                <Avatar size="sm">
                  <AvatarFallback className="bg-[#e8e8e1] text-[10px] font-semibold text-[#575750] dark:bg-[#363630] dark:text-[#d9d8d0]">
                    Y
                  </AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-[#393936] dark:text-[#e4e4de]">Yashwanth</span>
                  <span className="block text-[11px] text-[#92918b] dark:text-[#96958c]">Personal workspace</span>
                </span>
                <MoreHorizontal className="size-4 text-[#8b8a84]" />
              </button>
            </div>
          </aside>

          <main className="flex min-w-0 flex-1 flex-col bg-[radial-gradient(circle_at_75%_0%,rgba(220,218,201,0.2),transparent_27rem)] dark:bg-[radial-gradient(circle_at_75%_0%,rgba(116,106,75,0.12),transparent_27rem)]">
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#eeeee9] px-4 sm:px-6 dark:border-[#30302c]">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="lg:hidden"
                  aria-label="Open navigation"
                  onClick={() => setIsSidebarOpen(true)}
                >
                  <Menu />
                </Button>
                <div className="flex min-w-0 items-center gap-2">
                  <div className="grid size-7 place-items-center rounded-lg bg-[#ebeae3] text-[#3a3a36] dark:bg-[#34342f] dark:text-[#deded6]">
                    <Bot className="size-3.5" />
                  </div>
                  <button
                    type="button"
                    className="flex min-w-0 items-center gap-1.5 text-left text-[14px] font-medium tracking-[-0.01em]"
                  >
                    <span className="truncate">Mithra</span>
                    <ChevronDown className="size-3.5 text-[#8d8c86]" />
                  </button>
                </div>
                <Badge
                  variant="secondary"
                  className="hidden rounded-md border border-[#e7e6df] bg-[#f7f7f3] px-1.5 py-0.5 text-[10px] font-medium text-[#85847d] dark:border-[#393933] dark:bg-[#292925] dark:text-[#aaa9a1] sm:inline-flex"
                >
                  direct model
                </Badge>
              </div>

              <div className="flex items-center gap-1.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Search conversations">
                      <Search />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Search conversations</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Agent settings">
                      <Settings2 />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Agent settings</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={isDark ? 'Use light theme' : 'Use dark theme'}
                      onClick={() => setIsDark((current) => !current)}
                    >
                      {isDark ? <Sun /> : <Moon />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{isDark ? 'Use light theme' : 'Use dark theme'}</TooltipContent>
                </Tooltip>
                <Button variant="ghost" size="icon-sm" aria-label="More options">
                  <Ellipsis />
                </Button>
              </div>
            </header>

            <ScrollArea className="flex-1">
              <div className="mx-auto flex w-full max-w-[860px] flex-col px-5 pt-10 pb-7 sm:px-10 sm:pt-14">
                <div className="mb-9">
                  <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[#96958e] dark:text-[#9c9b92]">
                    Wednesday, July 15
                  </p>
                  <h1 className="max-w-xl text-[28px] leading-[1.12] font-semibold tracking-[-0.045em] text-[#242421] dark:text-[#f0f0e9] sm:text-[34px]">
                    Build your agent, one dependable layer at a time.
                  </h1>
                  <p className="mt-3 max-w-xl text-[14px] leading-6 text-[#77766f] dark:text-[#aaa9a1]">
                    A private workspace for thinking, planning, and eventually running your Python-based personal AI.
                  </p>
                </div>

                <section aria-label="Conversation" className="space-y-7">
                  {messages.map((message) => (
                    <article
                      key={message.id}
                      className={`flex gap-3.5 ${message.role === 'user' ? 'justify-end' : ''}`}
                    >
                      {message.role === 'assistant' ? (
                        <div className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-[#252522] text-[#f8f8f3] shadow-sm dark:bg-[#e6e5dc] dark:text-[#282824]">
                          <Sparkles className="size-3.5" strokeWidth={1.8} />
                        </div>
                      ) : null}

                      <div className={message.role === 'user' ? 'max-w-[82%] sm:max-w-[68%]' : 'max-w-[660px]'}>
                        <div
                          className={
                            message.role === 'user'
                              ? 'rounded-2xl rounded-tr-md bg-[#262624] px-4 py-3 text-[14px] leading-6 text-[#f8f8f4] shadow-[0_2px_5px_rgba(20,20,18,0.12)] dark:bg-[#e5e4da] dark:text-[#252522]'
                              : 'pt-0.5 text-[14px] leading-6 text-[#4c4b46] dark:text-[#d0cfc7]'
                          }
                        >
                          {message.content}
                        </div>

                        {message.role === 'assistant' ? (
                          <div className="mt-2.5 flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="text-[#9a9993] hover:text-[#4b4a45] dark:text-[#85847d] dark:hover:text-[#e0dfd7]"
                              aria-label="Copy response"
                            >
                              <FileText />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="text-[#9a9993] hover:text-[#4b4a45] dark:text-[#85847d] dark:hover:text-[#e0dfd7]"
                              aria-label="Response options"
                            >
                              <MoreHorizontal />
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}

                  {isResponding ? (
                    <div className="flex items-center gap-3.5">
                      <div className="grid size-7 place-items-center rounded-[9px] bg-[#252522] text-[#f8f8f3] dark:bg-[#e6e5dc] dark:text-[#282824]">
                        <Sparkles className="size-3.5" strokeWidth={1.8} />
                      </div>
                      <div className="flex h-8 items-center gap-1.5">
                        <span className="size-1.5 animate-bounce rounded-full bg-[#a4a39c] [animation-delay:-0.2s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[#a4a39c] [animation-delay:-0.1s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[#a4a39c]" />
                      </div>
                    </div>
                  ) : null}
                </section>
              </div>
            </ScrollArea>

            <div className="shrink-0 px-4 pb-4 pt-2 sm:px-8 sm:pb-6">
              <form
                onSubmit={submitMessage}
                className="mx-auto max-w-[860px] rounded-2xl border border-[#dfdfd8] bg-white p-2 shadow-[0_10px_30px_rgba(27,27,24,0.05),0_1px_2px_rgba(27,27,24,0.04)] dark:border-[#393933] dark:bg-[#292925] dark:shadow-[0_10px_30px_rgba(0,0,0,0.16)]"
              >
                <Textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      event.currentTarget.form?.requestSubmit()
                    }
                  }}
                  placeholder="Message Mithra..."
                  aria-label="Message Mithra"
                  className="min-h-15 resize-none border-0 bg-transparent px-2 py-1.5 text-[14px] leading-6 shadow-none focus-visible:ring-0 dark:bg-transparent"
                  rows={2}
                />
                <div className="flex items-center justify-between gap-3 px-1">
                  <div className="flex items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon-sm" type="button" aria-label="Attach a file">
                          <Paperclip />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Attach a file</TooltipContent>
                    </Tooltip>
                    <button
                      type="button"
                      className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#85847d] transition-colors hover:bg-[#f4f4f0] dark:text-[#aaa9a1] dark:hover:bg-[#343430] sm:inline-flex"
                    >
                      <Terminal className="size-3" />
                      Agent tools
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden text-[11px] text-[#a09f98] dark:text-[#85847d] sm:inline">Enter to send</span>
                    <Button
                      type="submit"
                      size="icon-sm"
                      disabled={!draft.trim() || isResponding}
                      className="rounded-lg bg-[#242422] text-white hover:bg-[#3a3a36] dark:bg-[#e6e5dc] dark:text-[#282824] dark:hover:bg-[#f4f3e9]"
                      aria-label="Send message"
                    >
                      <ArrowUp />
                    </Button>
                  </div>
                </div>
              </form>
              <p className="mx-auto mt-2 max-w-[860px] text-center text-[10px] text-[#a6a59e] dark:text-[#85847d]">
                Messages are sent only to the model API configured in the Python server.
              </p>
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}

function MessageMark({ active }: { active: boolean }) {
  return (
    <span
      className={`grid size-5 shrink-0 place-items-center rounded-md ${
        active ? 'bg-[#edede8] text-[#55554f] dark:bg-[#393934] dark:text-[#d3d2ca]' : 'text-[#9a9993] dark:text-[#85847d]'
      }`}
    >
      <Bot className="size-3" />
    </span>
  )
}

export default App
