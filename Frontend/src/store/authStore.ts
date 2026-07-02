import { create } from 'zustand';
import { User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string) => void;
  logout: () => void;
  initialize: () => void;
  updateUser: (userData: Partial<User>) => void;
}

// Client-side helper to decode JWT claims without external packages
function decodeJwtClaims(token: string): Partial<User> | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const decoded = JSON.parse(jsonPayload);
    return {
      id: decoded.id || decoded.sub || '1',
      name: decoded.name || decoded.username || 'Chef',
      email: decoded.email || 'chef@bitebot.ai',
    };
  } catch (e) {
    console.error('Failed to decode JWT:', e);
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  login: (accessToken) => {
    localStorage.setItem('token', accessToken);
    
    // Sync cookie for Next.js middleware redirects
    document.cookie = `bitebot_token=${accessToken}; path=/; max-age=604800; SameSite=Lax; Secure`;

    // Decode claims or fallback
    const claims = decodeJwtClaims(accessToken);
    const user: User = {
      id: claims?.id || '1',
      name: claims?.name || 'Chef',
      email: claims?.email || 'chef@bitebot.ai',
    };

    localStorage.setItem('bitebot_user', JSON.stringify(user));

    set({
      token: accessToken,
      user,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('bitebot_user');
    
    // Clear redirect cookie
    document.cookie = 'bitebot_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';

    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  updateUser: (userData) => {
    set((state) => {
      if (!state.user) return {};
      const updatedUser = { ...state.user, ...userData };
      localStorage.setItem('bitebot_user', JSON.stringify(updatedUser));
      return { user: updatedUser };
    });
  },

  initialize: async () => {
    if (typeof window === 'undefined') return;

    try {
      const token = localStorage.getItem('token');
      if (token) {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        const response = await fetch(`${apiUrl}/users/my`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const freshUser = await response.json();
          localStorage.setItem('bitebot_user', JSON.stringify(freshUser));
          set({
            token,
            user: freshUser,
            isAuthenticated: true,
            isLoading: false,
          });
          return;
        }
      }

      // If no token or fetching failed, clear credentials
      localStorage.removeItem('token');
      localStorage.removeItem('bitebot_user');
      document.cookie = 'bitebot_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      set({
        token: null,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    } catch (e) {
      console.error('Failed to restore auth session:', e);
      // Fallback offline support
      const token = localStorage.getItem('token');
      const userJson = localStorage.getItem('bitebot_user');
      const user = userJson ? JSON.parse(userJson) : null;
      if (token && user) {
        set({
          token,
          user,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    }
  },
}));
