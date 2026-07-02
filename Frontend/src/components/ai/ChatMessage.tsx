import React from 'react';
import { User, Bot } from 'lucide-react';
import { ChatMessage as ChatMessageType } from '@/types';
import { cn } from '@/lib/utils';

interface ChatMessageProps {
  message: ChatMessageType;
}

function parseMarkdownInline(text: string): string {
  let formatted = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  // Replace bold **text**
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-stone-900 dark:text-orange-200">$1</strong>');
  // Replace italic *text*
  formatted = formatted.replace(/\*(.*?)\*/g, '<em class="italic text-stone-700 dark:text-zinc-300">$1</em>');
  // Replace inline code `code`
  formatted = formatted.replace(/`(.*?)`/g, '<code class="rounded bg-orange-100/50 px-1.5 py-0.5 font-mono text-xs text-orange-800 dark:bg-zinc-800 dark:text-orange-300">$1</code>');
  
  return formatted;
}

function formatMessageContent(content: string) {
  const lines = content.split('\n');
  const renderedNodes: React.ReactNode[] = [];
  let currentList: React.ReactNode[] = [];
  let currentListType: 'bullet' | 'ordered' | null = null;
  
  let inCodeBlock = false;
  let codeBlockLines: string[] = [];

  const pushList = (key: string | number) => {
    if (currentList.length > 0) {
      if (currentListType === 'bullet') {
        renderedNodes.push(
          <ul key={`ul-${key}`} className="space-y-1 my-2 list-disc pl-5">
            {currentList}
          </ul>
        );
      } else {
        renderedNodes.push(
          <ol key={`ol-${key}`} className="space-y-1 my-2 list-decimal pl-5">
            {currentList}
          </ol>
        );
      }
      currentList = [];
      currentListType = null;
    }
  };

  lines.forEach((line, idx) => {
    const cleanLine = line.trim();

    // Handle code blocks
    if (cleanLine.startsWith('```')) {
      if (inCodeBlock) {
        renderedNodes.push(
          <pre key={`code-${idx}`} className="rounded-lg bg-stone-105 dark:bg-zinc-950 p-3.5 my-3 overflow-x-auto border border-stone-200 dark:border-zinc-800 font-mono text-xs text-stone-850 dark:text-zinc-200">
            <code>{codeBlockLines.join('\n')}</code>
          </pre>
        );
        codeBlockLines = [];
        inCodeBlock = false;
      } else {
        pushList(idx);
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      return;
    }

    if (!cleanLine) {
      pushList(idx);
      renderedNodes.push(<div key={`space-${idx}`} className="h-2" />);
      return;
    }

    // Headings
    if (cleanLine.startsWith('### ')) {
      pushList(idx);
      const text = cleanLine.substring(4);
      renderedNodes.push(
        <h4
          key={`h3-${idx}`}
          className="text-sm font-bold text-stone-900 dark:text-orange-200 mt-3 mb-1"
          dangerouslySetInnerHTML={{ __html: parseMarkdownInline(text) }}
        />
      );
      return;
    }
    if (cleanLine.startsWith('## ')) {
      pushList(idx);
      const text = cleanLine.substring(3);
      renderedNodes.push(
        <h3
          key={`h2-${idx}`}
          className="text-base font-extrabold text-stone-900 dark:text-orange-200 mt-4 mb-1.5"
          dangerouslySetInnerHTML={{ __html: parseMarkdownInline(text) }}
        />
      );
      return;
    }
    if (cleanLine.startsWith('# ')) {
      pushList(idx);
      const text = cleanLine.substring(2);
      renderedNodes.push(
        <h2
          key={`h1-${idx}`}
          className="text-lg font-black text-stone-900 dark:text-orange-100 mt-5 mb-2"
          dangerouslySetInnerHTML={{ __html: parseMarkdownInline(text) }}
        />
      );
      return;
    }

    // Bullet items
    if (cleanLine.startsWith('- ') || cleanLine.startsWith('* ')) {
      if (currentListType !== 'bullet') {
        pushList(idx);
        currentListType = 'bullet';
      }
      const text = cleanLine.substring(2);
      currentList.push(
        <li
          key={`li-${idx}`}
          className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed"
          dangerouslySetInnerHTML={{ __html: parseMarkdownInline(text) }}
        />
      );
      return;
    }

    // Numbered items
    const numMatch = cleanLine.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      if (currentListType !== 'ordered') {
        pushList(idx);
        currentListType = 'ordered';
      }
      const text = numMatch[2];
      currentList.push(
        <li
          key={`li-${idx}`}
          className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed"
          dangerouslySetInnerHTML={{ __html: parseMarkdownInline(text) }}
        />
      );
      return;
    }

    // Normal line
    pushList(idx);
    renderedNodes.push(
      <p
        key={`p-${idx}`}
        className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed mb-2"
        dangerouslySetInnerHTML={{ __html: parseMarkdownInline(cleanLine) }}
      />
    );
  });

  // Handle any unclosed code block or list
  if (inCodeBlock && codeBlockLines.length > 0) {
    renderedNodes.push(
      <pre key="code-final" className="rounded-lg bg-stone-105 dark:bg-zinc-950 p-3.5 my-3 overflow-x-auto border border-stone-200 dark:border-zinc-800 font-mono text-xs text-stone-850 dark:text-zinc-200">
        <code>{codeBlockLines.join('\n')}</code>
      </pre>
    );
  }
  pushList('final');
  return renderedNodes;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isAssistant = message.role === 'assistant';

  return (
    <div
      className={cn(
        'flex w-full items-start gap-4 p-4 rounded-xl border transition-all duration-250 hover:shadow-sm',
        isAssistant
          ? 'bg-zinc-50 border-zinc-150/80 dark:bg-zinc-900/40 dark:border-zinc-800/80'
          : 'bg-white border-zinc-150 dark:bg-zinc-950 dark:border-zinc-900'
      )}
    >
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-semibold shadow-sm',
          isAssistant
            ? 'bg-orange-50 border-orange-100 text-orange-600 dark:bg-orange-950/40 dark:border-orange-900/60 dark:text-orange-400'
            : 'bg-zinc-50 border-zinc-200 text-zinc-650 dark:bg-zinc-900 dark:border-zinc-850 dark:text-zinc-400'
        )}
      >
        {isAssistant ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
      </div>

      <div className="flex-1 space-y-1.5 overflow-hidden">
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-450 dark:text-zinc-500">
          {isAssistant ? 'Chef BiteBot' : 'You'}
        </p>
        <div className="space-y-1">
          {formatMessageContent(message.content)}
        </div>
      </div>
    </div>
  );
}
