import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { aiService } from "@/lib/api/ai.service";
import { ChatMessage } from "@/types";
import { toast } from "sonner";

// 1. Hook for AI recipe suggestions based on ingredients list
export function useAISuggest() {
  return useMutation({
    mutationFn: (ingredients: string[]) =>
      aiService.suggestRecipes(ingredients),
    onError: (error: any) => {
      const message =
        error.response?.data?.message || "Failed to get AI suggestions.";
      toast.error(message);
    },
  });
}

import { GenerateRecipePayload } from "@/lib/api/ai.service";

// 2. Hook for AI recipe generation from descriptions
export function useAIGenerate() {
  return useMutation({
    mutationFn: (payload: GenerateRecipePayload) => aiService.generateRecipe(payload),
    onError: (error: any) => {
      const message =
        error.message || error.response?.data?.message || "Failed to generate recipe.";
      toast.error(message);
    },
  });
}

// 3. Hook for AI Chat Assistant (with DB thread persistence)
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { chatService } from "@/lib/api/chat.service";

export function useAIChat() {
  const queryClient = useQueryClient();
  const [activeThreadId, setActiveThreadId] = useState<number | undefined>(undefined);

  // 1. Fetch threads list
  const { data: threads = [], isLoading: isLoadingThreads } = useQuery({
    queryKey: ['chat-threads'],
    queryFn: () => chatService.fetchThreads(),
  });

  // 2. Fetch messages for active thread
  const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
    queryKey: ['chat-messages', activeThreadId],
    queryFn: () => chatService.fetchThreadMessages(activeThreadId!),
    enabled: !!activeThreadId,
  });

  // 3. Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (messageContent: string) => chatService.sendMessage(messageContent, activeThreadId),
    onSuccess: (data) => {
      // Invalidate queries to fetch fresh data
      queryClient.invalidateQueries({ queryKey: ['chat-messages', data.threadId] });
      queryClient.invalidateQueries({ queryKey: ['chat-threads'] });
      
      if (!activeThreadId) {
        setActiveThreadId(data.threadId);
      }
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || "Failed to send message.";
      toast.error(message);
    },
  });

  // 4. Delete thread mutation
  const deleteThreadMutation = useMutation({
    mutationFn: (threadId: number) => chatService.deleteThread(threadId),
    onSuccess: (_, threadId) => {
      queryClient.invalidateQueries({ queryKey: ['chat-threads'] });
      if (activeThreadId === threadId) {
        setActiveThreadId(undefined);
      }
      toast.success("Conversation deleted.");
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || "Failed to delete conversation.";
      toast.error(message);
    },
  });

  const clearChat = () => {
    if (activeThreadId) {
      deleteThreadMutation.mutate(activeThreadId);
    }
  };

  return {
    threads,
    activeThreadId,
    setActiveThreadId,
    messages: activeThreadId ? messages : [],
    sendMessage: sendMessageMutation.mutate,
    isSending: sendMessageMutation.isPending,
    deleteThread: deleteThreadMutation.mutate,
    isDeleting: deleteThreadMutation.isPending,
    clearChat,
    isInitializing: isLoadingThreads || (!!activeThreadId && isLoadingMessages),
  };
}
