import {
  useState,
  useRef,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MessageCircle,
  X,
  Send,
  RotateCcw,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import type { PageRoute } from '../types/bakery';
import { BrandMark } from './BrandMark';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface BakeryChatbotProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
  onInquireCustomCake: () => void;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: "Welcome to The Golden Crumb. Ask me about today's fresh loaves, nut-free pastries, oven timings, or custom celebration cake pricing.",
};

const STARTER_PROMPTS = [
  "What's nut-free today?",
  'When do sourdough loaves come out?',
  'Custom cake sizes & pricing?',
  'Bakery hours & pickup address?',
];

export function BakeryChatbot({
  onNavigate,
  onInquireCustomCake,
}: BakeryChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const sendMessageText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setErrorMsg(
          data.error || 'Unable to reach the bakery assistant right now.'
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: data.reply!,
        },
      ]);
    } catch {
      setErrorMsg('Network error while connecting to the bakery assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessageText(input);
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessageText(input);
    }
  };

  const handleReset = () => {
    setMessages([INITIAL_GREETING]);
    setErrorMsg('');
    setInput('');
    inputRef.current?.focus();
  };

  const showStarterPrompts = messages.length === 1 && !sending;

  return (
    <div className="no-print">
      {/* Floating Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="The Golden Crumb Bakery Concierge Chat"
            className="fixed bottom-20 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[392px] max-h-[min(76vh,580px)] flex flex-col bg-[#FAF6EF] border border-[#D8C7B3] rounded-lg shadow-[0_24px_60px_rgba(40,24,16,0.22)] overflow-hidden"
          >
            {/* Header */}
            <header className="px-4 py-3.5 bg-[#3B2419] text-[#FAF6EF] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#875039] flex items-center justify-center shrink-0">
                  <BrandMark className="w-4 h-4 text-[#FAF6EF]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-sm font-semibold tracking-wide truncate">
                    Ask Our Baker
                  </h2>
                  <p className="text-[11px] text-[#D8C7B3] truncate">
                    Live menu, allergens &amp; cake concierge
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Start new conversation"
                  aria-label="Start new conversation"
                  className="p-1.5 rounded-sm text-[#D8C7B3] hover:text-[#FAF6EF] hover:bg-[#FAF6EF]/10 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close bakery chat"
                  className="p-1.5 rounded-sm text-[#D8C7B3] hover:text-[#FAF6EF] hover:bg-[#FAF6EF]/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Quick Navigation Strip */}
            <div className="px-4 py-2 bg-[#EDE2D3]/75 border-b border-[#D8C7B3]/80 flex items-center justify-between gap-2 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => {
                  onNavigate('menu');
                  setIsOpen(false);
                }}
                className="inline-flex items-center gap-1 font-medium text-[#3B2419] hover:text-[#875039] transition-colors"
              >
                <span>Browse Full Menu</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onInquireCustomCake();
                  setIsOpen(false);
                }}
                className="inline-flex items-center gap-1 font-medium text-[#875039] hover:text-[#3B2419] transition-colors"
              >
                <span>Order Custom Cake</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4EDE2]/70">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-md px-3.5 py-2.5 text-[13px] leading-[1.55] whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#875039] text-[#FAF6EF] rounded-br-xs'
                          : 'bg-[#FAF6EF] border border-[#D8C7B3] text-[#281810] rounded-bl-xs shadow-[0_2px_8px_rgba(40,24,16,0.04)]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}

              {showStarterPrompts && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessageText(prompt)}
                      className="text-left px-2.5 py-1.5 rounded-sm bg-[#FAF6EF] hover:bg-[#EDE2D3] border border-[#D8C7B3] text-[11px] font-medium text-[#3B2419] transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {sending && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2.5 rounded-md rounded-bl-xs bg-[#FAF6EF] border border-[#D8C7B3] text-xs text-[#746357] flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#875039] animate-pulse" />
                    <span>Checking the bake counter...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="px-3 py-2.5 rounded-md bg-[#875039]/10 border border-[#875039]/30 text-xs text-[#875039]"
                >
                  {errorMsg}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-[#FAF6EF] border-t border-[#D8C7B3] flex items-center gap-2 shrink-0"
            >
              <label htmlFor="bakery-chat-input" className="sr-only">
                Ask The Golden Crumb a question
              </label>
              <input
                ref={inputRef}
                id="bakery-chat-input"
                type="text"
                maxLength={800}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ask about breads, cakes, allergens..."
                className="flex-1 h-10 px-3.5 rounded-full bg-[#F4EDE2] border border-[#D8C7B3] text-xs sm:text-[13px] text-[#281810] placeholder:text-[#746357] focus:outline-none focus:border-[#875039]"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-full bg-[#3B2419] hover:bg-[#875039] disabled:opacity-45 text-[#FAF6EF] flex items-center justify-center shrink-0 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close bakery chat assistant' : 'Open bakery chat assistant'}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 h-12 px-4 sm:px-5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] shadow-[0_10px_28px_rgba(40,24,16,0.24)] border border-[#FAF6EF]/15 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2419]"
      >
        {isOpen ? (
          <X className="w-4 h-4 shrink-0" />
        ) : (
          <MessageCircle className="w-4 h-4 shrink-0" />
        )}
        <span className="text-xs font-medium uppercase tracking-[0.14em] whitespace-nowrap">
          {isOpen ? 'Close Chat' : 'Ask Our Baker'}
        </span>
      </button>
    </div>
  );
}
