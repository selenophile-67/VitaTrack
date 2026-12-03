import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Send, Sparkles, X } from 'lucide-react';
import type { DailyLog, UserProfile } from '../types/wellness';

interface AssistantPanelProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  todayLog: DailyLog;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const QUICK_PROMPTS = [
  'I have only 15 minutes today. What should I do?',
  'Suggest a gentle rest and recovery day plan',
  'Create a balanced weekly wellness plan for me',
  'Explain my progress today and realistic next steps',
];

function formatReadableError(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    const msg = parsed?.error?.message || parsed?.message || parsed?.error;
    if (typeof msg === 'string' && msg.trim()) {
      return msg.trim();
    }
  } catch {
    // Plain text message
  }
  return raw;
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  open,
  onClose,
  profile,
  todayLog,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: `Hi ${profile.fullName.split(' ')[0]}! I'm your VitaTrack wellness companion. Ask me for quick 15-minute routines, tailored yoga flows, recovery ideas, or questions about your metrics.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages, loading, error]);

  if (!open) return null;

  const sendPrompt = async (promptText: string, isRetry = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const historyBeforeSend = isRetry
      ? messages.slice(1, -1)
      : messages.slice(1);
    const nextHistory = isRetry
      ? messages
      : [...messages, { role: 'user' as const, text: trimmed }];

    if (!isRetry) {
      setMessages(nextHistory);
      setInput('');
    }
    setError(null);
    setFailedPrompt(null);
    setLoading(true);

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyBeforeSend.slice(-8),
          profileContext: {
            age: profile.age,
            sexProfile: profile.sexProfile,
            fitnessLevel: profile.fitnessLevel,
            activityLevel: profile.activityLevel,
            primaryGoal: profile.primaryGoal,
            pregnancyStatus: profile.pregnancyStatus,
            healthConditions: profile.healthConditions,
            dailyTargets: {
              steps: profile.dailyStepTarget,
              waterMl: profile.dailyWaterTargetMl,
              yogaMin: profile.dailyYogaTargetMin,
            },
            todayProgress: {
              steps: todayLog.steps,
              waterMl: todayLog.waterMl,
              yogaMinutes: todayLog.yogaMinutes,
              activeMinutes: todayLog.activeMinutes,
              goalsCompleted: todayLog.goalsCompleted.length,
            },
          },
        }),
      });

      const rawBody = await response.text();
      let data: { reply?: string; error?: string } = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        throw new Error(
          response.status >= 500
            ? 'The wellness assistant server is temporarily busy or restarting. Please tap Retry.'
            : 'Unexpected non-JSON response from assistant service. Please tap Retry.'
        );
      }

      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Unable to reach wellness assistant.');
      }

      setMessages([...nextHistory, { role: 'model', text: data.reply }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      setError(formatReadableError(msg));
      setFailedPrompt(trimmed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              AI Personal Fitness Assistant
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Guidance only · Never diagnoses medical conditions
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistant"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Personalizing your response...
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2">
            <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
              {error}
            </p>
            {failedPrompt && (
              <button
                type="button"
                onClick={() => sendPrompt(failedPrompt, true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={loading}
            onClick={() => sendPrompt(qp)}
            className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-left"
          >
            {qp}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a routine or wellness tip..."
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="p-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
