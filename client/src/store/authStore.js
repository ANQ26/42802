import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../services/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,

      setToken: (token) => {
        if (token) {
          localStorage.setItem('token', token);
        } else {
          localStorage.removeItem('token');
        }
        set({ token });
      },

      setUser: (user) => {
        if (user) {
          localStorage.setItem('user', JSON.stringify(user));
        } else {
          localStorage.removeItem('user');
        }
        set({ user });
      },

      login: async (username, password) => {
        set({ isLoading: true });
        try {
          const response = await authApi.login({ username, password });
          
          if (response.success) {
            const { token, user } = response.data;
            get().setToken(token);
            get().setUser(user);
            set({ isAuthenticated: true, isLoading: false });
            return { success: true, user };
          } else {
            set({ isLoading: false });
            return { success: false, message: response.message };
          }
        } catch (error) {
          set({ isLoading: false });
          return { success: false, message: error.message || '登录失败' };
        }
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch (error) {
          console.log('登出API调用失败:', error);
        }
        
        get().setToken(null);
        get().setUser(null);
        set({ isAuthenticated: false });
        
        return { success: true };
      },

      fetchCurrentUser: async () => {
        set({ isLoading: true });
        try {
          const response = await authApi.getCurrentUser();
          
          if (response.success) {
            get().setUser(response.data);
            set({ isAuthenticated: true, isLoading: false });
            return { success: true, user: response.data };
          } else {
            set({ isLoading: false });
            return { success: false, message: response.message };
          }
        } catch (error) {
          set({ isLoading: false });
          return { success: false, message: error.message };
        }
      },

      initializeAuth: () => {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        
        if (token && userStr) {
          try {
            const user = JSON.parse(userStr);
            set({
              token,
              user,
              isAuthenticated: true
            });
          } catch (error) {
            console.error('解析用户信息失败:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          }
        }
      },

      isStudent: () => {
        const { user } = get();
        return user?.role === 'student';
      },

      isAdmin: () => {
        const { user } = get();
        return user?.role === 'admin' || user?.role === 'super_admin';
      },

      isSuperAdmin: () => {
        const { user } = get();
        return user?.role === 'super_admin';
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);

export default useAuthStore;
