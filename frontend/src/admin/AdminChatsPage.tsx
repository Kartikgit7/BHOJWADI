import React, { useEffect, useState, useCallback } from 'react';
import { Send, RefreshCw, MessageSquare } from 'lucide-react';
import { AdminShell } from './AdminShell';
import { apiRequest, relativeTime } from '../lib/api';
import type { ChatMessage, ChatThread } from '../types';

export function AdminChatsPage() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');

  const loadThreads = useCallback(async () => {
    const res = await apiRequest<{ threads: ChatThread[] }>('/api/admin/chat/threads');
    setThreads(res.threads || []);
  }, []);

  const loadMessages = useCallback(async (userId: number) => {
    const res = await apiRequest<{ messages: ChatMessage[] }>(`/api/admin/chat/${userId}/messages`);
    setMessages(res.messages || []);
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    loadThreads();
    const onMsg = (e: any) => {
      const m = e.detail;
      loadThreads();
      if (m && m.userId === selectedId) {
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      }
    };
    window.addEventListener('bhojwadi:chat-message', onMsg);
    return () => window.removeEventListener('bhojwadi:chat-message', onMsg);
  }, [loadThreads, selectedId]);

  useEffect(() => {
    if (selectedId != null) loadMessages(selectedId);
  }, [selectedId, loadMessages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !input.trim()) return;
    const res = await apiRequest<{ message: ChatMessage }>(`/api/admin/chat/${selectedId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body: input.trim() }),
    });
    setMessages((prev) => [...prev, res.message]);
    setInput('');
    loadThreads();
  };

  const selectedThread = threads.find((t) => t.userId === selectedId) || null;

  return (
    <AdminShell
      title="Secure Member Chat"
      subtitle="Private one-to-one support conversations (mirroring loan app Secure Chats)"
      actions={
        <button onClick={loadThreads} className="p-2 rounded-lg border border-outline-soft bg-white hover:bg-surface-low">
          <RefreshCw className="w-4 h-4" />
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-190px)] min-h-[500px]">
        {/* Threads */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-outline-soft text-xs font-bold uppercase text-ink-subtle">
            Conversations ({threads.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-outline-soft">
            {threads.map((t) => {
              const active = t.userId === selectedId;
              return (
                <button
                  key={t.userId}
                  type="button"
                  onClick={() => setSelectedId(t.userId)}
                  className={`w-full text-left px-4 py-3.5 hover:bg-canvas transition flex items-start gap-3 ${
                    active ? 'bg-primary-soft/35' : ''
                  }`}
                >
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-primary-soft text-primary font-bold text-sm flex items-center justify-center">
                      {t.fullName[0]?.toUpperCase()}
                    </div>
                    <span
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                        t.isOnline ? 'bg-emerald-500' : 'bg-gray-300'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-ink truncate">{t.fullName}</span>
                      {t.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                          {t.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-subtle truncate mt-0.5">
                      {t.lastMessage || 'No messages yet'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden flex flex-col">
          {!selectedThread ? (
            <div className="flex-1 flex flex-col items-center justify-center text-ink-subtle p-8">
              <MessageSquare className="w-10 h-10 mb-2 opacity-40" />
              <p className="font-semibold text-sm">Select a customer thread to start chatting</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-outline-soft bg-surface-low flex items-center justify-between">
                <div>
                  <div className="font-display font-bold text-base text-ink">{selectedThread.fullName}</div>
                  <div className="text-[11px] text-ink-subtle">{selectedThread.email}</div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${selectedThread.isOnline ? 'bg-success-bg text-success-ink' : 'bg-white text-ink-subtle'}`}>
                  {selectedThread.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-canvas/50">
                {messages.map((m) => {
                  const mine = m.senderRole === 'admin';
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                          mine
                            ? 'bg-heritage-950 text-white rounded-br-sm'
                            : 'bg-white border border-outline-soft text-ink rounded-bl-sm'
                        }`}
                      >
                        <p>{m.body}</p>
                        <div className={`text-[10px] mt-1 ${mine ? 'text-white/70' : 'text-ink-subtle'}`}>
                          {relativeTime(m.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={send} className="p-3.5 border-t border-outline-soft bg-white flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Reply to ${selectedThread.fullName}…`}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-outline-soft bg-canvas text-sm focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-bold flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
