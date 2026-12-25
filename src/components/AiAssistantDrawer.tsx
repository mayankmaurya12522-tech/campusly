import React, { useState } from 'react';
import { X, Sparkles, CheckSquare, Square, BookOpen, ListChecks, MessageSquareText, HelpCircle } from 'lucide-react';
import type { ChatRoom, Message, StudyTask } from '../types/campus';
import {
  explainTopic,
  extractStudyTasks,
  generateStudyQuestions,
  summarizeChat,
  summarizeNotes,
} from '../services/aiService';

interface AiAssistantDrawerProps {
  activeChat: ChatRoom | null;
  messages: Message[];
  tasks: StudyTask[];
  onAddTasks: (tasks: StudyTask[]) => void;
  onToggleTask: (taskId: string) => void;
  onClose: () => void;
}

type ToolMode = 'summarize' | 'notes' | 'quiz' | 'explain' | 'tasks';

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  activeChat,
  messages,
  tasks,
  onAddTasks,
  onToggleTask,
  onClose,
}) => {
  const [mode, setMode] = useState<ToolMode>('summarize');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [output, setOutput] = useState('');
  const [quiz, setQuiz] = useState<Array<{ question: string; answer: string; difficulty: string }>>([]);

  const runTool = async () => {
    setError('');
    setOutput('');
    setQuiz([]);
    setBusy(true);
    try {
      if (mode === 'summarize') {
        if (!activeChat || messages.length === 0) {
          throw new Error('Open a conversation with messages to summarize.');
        }
        const res = await summarizeChat(activeChat.name, messages);
        setOutput(res);
      } else if (mode === 'notes') {
        const res = await summarizeNotes('Shared Study Notes', input);
        setOutput(res);
      } else if (mode === 'quiz') {
        const qs = await generateStudyQuestions(input, 5);
        setQuiz(qs);
      } else if (mode === 'explain') {
        const res = await explainTopic(input);
        setOutput(res);
      } else if (mode === 'tasks') {
        const source =
          input.trim() ||
          messages
            .slice(-25)
            .map((m) => `${m.senderName}: ${m.text}`)
            .join('\n');
        const extracted = await extractStudyTasks(source);
        onAddTasks(extracted);
        setOutput(`Added ${extracted.length} study tasks to your checklist below.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ key: ToolMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'summarize', label: 'Chat', icon: MessageSquareText },
    { key: 'notes', label: 'Notes', icon: BookOpen },
    { key: 'quiz', label: 'Quiz', icon: HelpCircle },
    { key: 'explain', label: 'Explain', icon: Sparkles },
    { key: 'tasks', label: 'Tasks', icon: ListChecks },
  ];

  return (
    <aside
      aria-label="Study Assistant"
      className="w-full md:w-[340px] h-full bg-white dark:bg-[#12161D] border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-20"
    >
      <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Study Assistant</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close study assistant"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <div className="grid grid-cols-5 gap-1 bg-slate-100 dark:bg-[#1A202A] p-1 rounded-lg">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setMode(t.key);
                  setError('');
                  setOutput('');
                  setQuiz([]);
                }}
                className={`py-1.5 rounded-md flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors ${
                  mode === t.key
                    ? 'bg-white dark:bg-[#242C3A] text-[#3B4CCA] dark:text-[#6E7FF3] shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto cc-scroll p-4 space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {mode === 'summarize' && `Summarize the latest discussion inside ${activeChat?.name || 'the active chat'}.`}
          {mode === 'notes' && 'Paste lecture notes or PDF text for a concise revision sheet.'}
          {mode === 'quiz' && 'Generate college-level practice questions with model answers.'}
          {mode === 'explain' && 'Enter any CS, math, or engineering concept for a clear breakdown.'}
          {mode === 'tasks' && 'Extract assignments and deadlines from your chat or pasted text.'}
        </p>

        {mode !== 'summarize' && (
          <textarea
            rows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'explain'
                ? 'e.g. Explain Dijkstra vs Bellman-Ford algorithm'
                : mode === 'tasks'
                ? 'Optional: paste syllabus/messages (blank uses current chat)'
                : 'Paste lecture notes or topic text here...'
            }
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 resize-none"
          />
        )}

        <button
          type="button"
          onClick={runTool}
          disabled={busy || (mode !== 'summarize' && mode !== 'tasks' && !input.trim())}
          className="w-full py-2.5 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] disabled:opacity-50 text-white text-xs font-medium transition-colors"
        >
          {busy ? 'Thinking...' : 'Run Study Assistant'}
        </button>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
            {error}
          </div>
        )}

        {output && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
            {output}
          </div>
        )}

        {quiz.length > 0 && (
          <div className="space-y-2.5">
            {quiz.map((q, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {idx + 1}. {q.question}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {q.answer}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Study Tasks */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Study Tasks ({tasks.filter((t) => !t.completed).length} remaining)
          </h4>
          {tasks.length === 0 ? (
            <p className="text-xs text-slate-500">No tasks yet.</p>
          ) : (
            <div className="space-y-1.5">
              {tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onToggleTask(t.id)}
                  className="w-full flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1A202A] text-left"
                >
                  {t.completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-medium ${
                        t.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {t.title}
                    </p>
                    <p className="text-[11px] text-slate-500">{t.due}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
        Powered by server-side Gemini API · Optional feature
      </div>
    </aside>
  );
};
