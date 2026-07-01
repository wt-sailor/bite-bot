import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userService, UserAiConfigPayload, CreateAiConfigPayload, UpdateProfilePayload } from '@/lib/api/user.service';
import { toast } from 'sonner';

export const USER_KEYS = {
  profile: ['user', 'profile'] as const,
  aiConfigs: ['user', 'ai-configs'] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: USER_KEYS.profile,
    queryFn: ({ signal }) => userService.fetchProfile(signal),
    staleTime: 5 * 60 * 1000, // 5 mins cache
  });
}

export function useUpdateAiConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UserAiConfigPayload) => userService.updateAiConfig(data),
    onSuccess: (updatedProfile) => {
      queryClient.setQueryData(USER_KEYS.profile, updatedProfile);
      toast.success('AI configurations saved successfully!');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to save AI configuration.';
      toast.error(message);
    },
  });
}

export function useTestConnection() {
  return useMutation({
    mutationFn: (data: UserAiConfigPayload) => userService.testConnection(data),
    onSuccess: (data) => {
      if (data.success) {
        toast.success('Connection test successful! The AI endpoint responded correctly.');
      } else {
        toast.error('Connection test failed. The AI endpoint returned an invalid response.');
      }
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Connection test failed. Verify key or endpoint.';
      toast.error(message);
    },
  });
}

export function useAiConfigs() {
  return useQuery({
    queryKey: USER_KEYS.aiConfigs,
    queryFn: ({ signal }) => userService.fetchAiConfigs(signal),
  });
}

export function useCreateAiConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateAiConfigPayload) => userService.createAiConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USER_KEYS.aiConfigs });
      toast.success('AI configuration created successfully!');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to create AI configuration.';
      toast.error(message);
    },
  });
}

export function useActivateAiConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => userService.activateAiConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USER_KEYS.aiConfigs });
      toast.success('AI integration activated.');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to activate AI configuration.';
      toast.error(message);
    },
  });
}

export function useDeleteAiConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => userService.deleteAiConfig(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USER_KEYS.aiConfigs });
      toast.success('AI configuration deleted.');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to delete AI configuration.';
      toast.error(message);
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateProfilePayload) => userService.updateProfile(data),
    onSuccess: (updatedProfile) => {
      queryClient.setQueryData(USER_KEYS.profile, updatedProfile);
      
      const stored = localStorage.getItem('bitebot_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        localStorage.setItem('bitebot_user', JSON.stringify({
          ...parsed,
          name: updatedProfile.name,
          dietaryPreference: updatedProfile.dietaryPreference,
        }));
      }

      toast.success('Profile settings updated successfully!');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update profile settings.';
      toast.error(message);
    },
  });
}
