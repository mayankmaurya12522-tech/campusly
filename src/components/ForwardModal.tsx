import React from 'react';
import { X, Forward } from 'lucide-react';
import type { ChatRoom, Message } from '../types/campus';
import { Avatar } from './Avatar';

export const ForwardModal: React.FC<{
  message: Message;
  chats: ChatRoom[];
  onClose: () => void;
  onForward: (targetChatId: string) => void;
}> = ({ message, chats, onClose, onForward }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Forward message"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="animate-cc-in w-full max-w-sm rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Forward className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
            Forward Message
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close forward dialog"
            className="p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 bg-slate-50 dark:bg-[#0E1117] text-xs text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800 truncate">
          “{message.text}”
        </div>
        <div className="max-h-72 overflow-y-auto cc-scroll p-2 space-y-1">
          {chats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onForward(c.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1F2631] text-left transition-colors"
            >
              <Avatar name={c.name} src={c.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{c.name}</p>
                <p className="text-xs text-slate-500 truncate">{c.type}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
