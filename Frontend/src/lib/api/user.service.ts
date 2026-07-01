import { api } from './axios';

export interface UserAiConfigPayload {
  aiProvider: string;
  aiApiKey?: string;
  aiBaseUrl?: string;
  aiModel?: string;
  id?: number;
}

export interface UserProfileResponse {
  id: number;
  email: string;
  name: string;
  aiProvider: string;
  aiApiKey?: string;
  aiBaseUrl?: string;
  aiModel?: string;
  dietaryPreference?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  dietaryPreference?: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface AiConfigPreset {
  id: number;
  name: string;
  aiProvider: string;
  aiApiKey?: string;
  aiBaseUrl?: string;
  aiModel?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAiConfigPayload {
  name: string;
  aiProvider: string;
  aiApiKey?: string;
  aiBaseUrl?: string;
  aiModel?: string;
  isActive?: boolean;
}

export const userService = {
  async fetchProfile(signal?: AbortSignal): Promise<UserProfileResponse> {
    const response = await api.get<UserProfileResponse>('/users/me', { signal });
    return response.data;
  },

  async updateAiConfig(data: UserAiConfigPayload): Promise<UserProfileResponse> {
    const response = await api.patch<UserProfileResponse>('/users/ai-config', data);
    return response.data;
  },

  async updateProfile(data: UpdateProfilePayload): Promise<UserProfileResponse> {
    const response = await api.patch<UserProfileResponse>('/users/profile', data);
    return response.data;
  },

  async testConnection(data: UserAiConfigPayload): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>('/ai/test-connection', data);
    return response.data;
  },

  async fetchAiConfigs(signal?: AbortSignal): Promise<AiConfigPreset[]> {
    const response = await api.get<AiConfigPreset[]>('/users/ai-configs', { signal });
    return response.data;
  },

  async createAiConfig(data: CreateAiConfigPayload): Promise<AiConfigPreset> {
    const response = await api.post<AiConfigPreset>('/users/ai-configs', data);
    return response.data;
  },

  async activateAiConfig(id: number): Promise<AiConfigPreset> {
    const response = await api.patch<AiConfigPreset>(`/users/ai-configs/${id}/activate`);
    return response.data;
  },

  async deleteAiConfig(id: number): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(`/users/ai-configs/${id}`);
    return response.data;
  },
};
