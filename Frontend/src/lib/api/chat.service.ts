import { api } from './axios';

export interface ChatThread {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string | number;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
}

export interface ChatResponse {
  reply: string;
  threadId: number;
  title: string;
}

export const chatService = {
  async fetchThreads(signal?: AbortSignal): Promise<ChatThread[]> {
    const response = await api.get<ChatThread[]>('/ai/threads', { signal });
    return response.data;
  },

  async fetchThreadMessages(threadId: number, signal?: AbortSignal): Promise<ChatMessage[]> {
    const response = await api.get<ChatMessage[]>(`/ai/threads/${threadId}/messages`, { signal });
    return response.data;
  },

  async deleteThread(threadId: number): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(`/ai/threads/${threadId}`);
    return response.data;
  },

  async sendMessage(message: string, threadId?: number): Promise<ChatResponse> {
    const response = await api.post<ChatResponse>('/ai/chat', { message, threadId });
    return response.data;
  },
};
