'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Trash2, Bot, MessageSquare, Plus, Menu, X, Sparkles, Activity } from 'lucide-react';
import { useAIChat } from '@/hooks/useAI';
import { PageContainer } from '@/components/common/PageContainer';
import { ChatMessage } from '@/components/ai/ChatMessage';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

const SUGGESTION_CHIPS = [
  { label: '🍳 Egg Substitutes', prompt: 'What are the best egg substitutes for baking cake?' },
  { label: '🥩 Medium-Rare Steak', prompt: 'How do I cook a thick ribeye steak to a perfect medium-rare?' },
  { label: '🧅 Dice an Onion', prompt: 'What is the fastest and safest technique to dice an onion?' },
  { label: '🔥 Scaling Recipe', prompt: 'How do I adjust the bake time if I double a cookie recipe?' },
];

export default function AiChatPage() {
  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    threads,
    activeThreadId,
    setActiveThreadId,
    messages,
    sendMessage,
    isSending,
    deleteThread,
    isInitializing,
  } = useAIChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const handleSend = (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const textToSend = customText || input;
    const trimmed = textToSend.trim();
    if (trimmed && !isSending) {
      sendMessage(trimmed);
      if (!customText) setInput('');
    }
  };

  const handleChipClick = (prompt: string) => {
    handleSend(undefined, prompt);
  };

  const handleNewChat = () => {
    setActiveThreadId(undefined);
    setSidebarOpen(false);
    setInput('');
  };

  return (
    <PageContainer size="full" className="h-[calc(100vh-4rem)] flex p-0 overflow-hidden relative">
      
      {/* Sidebar - Threads list */}
      <div
        className={cn(
          "absolute inset-y-0 left-0 z-40 w-72 bg-stone-50 border-r border-orange-100/60 flex flex-col transition-transform duration-300 transform md:relative md:translate-x-0 dark:bg-zinc-950 dark:border-zinc-900",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-orange-100/60 flex items-center justify-between dark:border-zinc-900">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-orange-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              B
            </div>
            <span className="font-bold text-sm text-stone-850 dark:text-zinc-100">Saved Chats</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-stone-500 hover:bg-stone-150 dark:hover:bg-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-3">
          <Button
            onClick={handleNewChat}
            variant="outline"
            className="w-full flex items-center justify-center gap-2 border-orange-200 text-orange-700 bg-orange-50/20 hover:bg-orange-50 dark:border-zinc-800 dark:text-orange-400 dark:bg-orange-950/10 dark:hover:bg-orange-950/20"
          >
            <Plus className="h-4 w-4" />
            New Conversation
          </Button>
        </div>

        {/* Threads List */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {threads.length === 0 ? (
            <div className="text-center py-8 px-4">
              <MessageSquare className="h-8 w-8 text-stone-300 mx-auto mb-2 dark:text-zinc-850" />
              <p className="text-xs text-stone-400 dark:text-zinc-500">No conversations saved yet.</p>
            </div>
          ) : (
            threads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <div
                  key={thread.id}
                  className={cn(
                    "group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer transition-all duration-150",
                    isActive
                      ? "bg-orange-500 text-white shadow-md shadow-orange-500/10"
                      : "text-stone-600 hover:bg-orange-50/40 dark:text-zinc-400 dark:hover:bg-zinc-900/50"
                  )}
                  onClick={() => {
                    setActiveThreadId(thread.id);
                    setSidebarOpen(false);
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <MessageSquare className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-white" : "text-stone-400 dark:text-zinc-550")} />
                    <span className="truncate pr-1">{thread.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteThread(thread.id);
                    }}
                    className={cn(
                      "p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white shrink-0",
                      isActive ? "text-orange-100 hover:bg-orange-600" : "text-stone-400 hover:text-red-100"
                    )}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Main chat window container */}
      <div className="flex-1 flex flex-col bg-white dark:bg-zinc-900 h-full overflow-hidden">
        
        {/* Chat window Header */}
        <div className="px-4 py-3 border-b border-orange-100/60 flex items-center justify-between dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg border border-orange-100 text-stone-600 hover:bg-orange-50/30 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-850"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h2 className="font-bold text-sm text-stone-850 dark:text-zinc-100">
                {activeThreadId 
                  ? threads.find(t => t.id === activeThreadId)?.title || "Cooking Chat"
                  : "Chef BiteBot Assistant"
                }
              </h2>
              <p className="text-[10px] text-stone-400 dark:text-zinc-500">
                {activeThreadId ? "Continuing thread session" : "Culinary helper"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeThreadId && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => deleteThread(activeThreadId)}
                className="flex items-center gap-1 text-[11px] h-7 border-orange-200 text-stone-500 hover:text-red-600 hover:border-red-200 dark:border-zinc-800 dark:text-zinc-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-orange-50/5 dark:bg-zinc-950/20">
          {isInitializing ? (
            <div className="space-y-4 py-6">
              <LoadingSkeleton className="h-16 w-full rounded-xl" />
              <LoadingSkeleton className="h-16 w-full rounded-xl" />
              <LoadingSkeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : !activeThreadId && messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-red-50 text-orange-600 shadow-md dark:from-orange-950/20 dark:to-red-950/20 dark:text-orange-400">
                <Bot className="h-7 w-7" />
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500" />
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-bold text-stone-900 dark:text-orange-100">
                  Ask Chef BiteBot Anything!
                </h3>
                <p className="text-xs text-stone-500 dark:text-zinc-450 max-w-sm mx-auto leading-relaxed">
                  Need ingredients swaps, scaling calculations, temperature checks, or culinary inspiration? Get started by entering a question or tapping a preset chip below:
                </p>
              </div>

              {/* Prompt presets */}
              <div className="grid gap-3 sm:grid-cols-2 max-w-md w-full pt-2">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleChipClick(chip.prompt)}
                    className="flex flex-col items-start text-left p-3 rounded-xl border border-orange-100 bg-white/95 hover:bg-orange-50/50 hover:border-orange-200 transition-all duration-200 shadow-sm hover:shadow dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:bg-zinc-900"
                  >
                    <span className="text-xs font-bold text-orange-700 dark:text-orange-400">{chip.label}</span>
                    <span className="text-[10px] text-stone-500 dark:text-zinc-500 truncate w-full mt-1">
                      {chip.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}

              {/* Typing loader indicator */}
              {isSending && (
                <div className="flex w-full items-start gap-4 p-4 rounded-xl border border-orange-50/50 bg-orange-50/5 dark:bg-zinc-900/20 dark:border-zinc-900/40 animate-pulse">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-orange-100 bg-orange-50 text-orange-600 dark:bg-orange-950/20 dark:border-orange-900 dark:text-orange-450 shadow-sm">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                      Chef BiteBot
                    </p>
                    <div className="flex gap-1.5 py-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-bounce delay-75" />
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-bounce delay-150" />
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-bounce delay-225" />
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Bar Form */}
        <div className="p-4 border-t border-orange-100/60 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <form onSubmit={(e) => handleSend(e)} className="flex gap-2">
            <Input
              placeholder="Ask about substitutions, cooking temps, techniques..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isSending || isInitializing}
              className="flex-1 border-orange-150 focus:border-orange-500 focus:ring-orange-500 dark:border-zinc-800 dark:focus:border-orange-500"
            />
            <Button
              type="submit"
              disabled={!input.trim() || isSending || isInitializing}
              className="flex items-center gap-1.5 px-5 bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </div>
      </div>
    </PageContainer>
  );
}
