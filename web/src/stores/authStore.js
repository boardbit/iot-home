import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      // 初始状态
      token: null,
      user: null,
      isAuthenticated: false,
      isHydrated: false, // 标记是否已从 localStorage 恢复

      // 设置认证信息
      setAuth: (token, user) => {
        set({
          token,
          user,
          isAuthenticated: true,
        });
      },

      // 清除认证信息
      clearAuth: () => {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
        });
      },

      // 更新用户信息
      updateUser: (userData) => {
        const currentUser = get().user;
        if (currentUser) {
          set({
            user: { ...currentUser, ...userData },
          });
        }
      },

      // 检查是否有指定角色
      hasRole: (roles) => {
        const user = get().user;
        if (!user) return false;
        return roles.includes(user.role);
      },

      // 是否是管理员
      isAdmin: () => {
        const user = get().user;
        if (!user) return false;
        return user.role === 'admin';
      },

      // 设置 hydration 完成状态
      setHydrated: () => set({ isHydrated: true }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        token: state.token, 
        user: state.user, 
        isAuthenticated: state.isAuthenticated 
      }),
      onRehydrateStorage: () => (state, error) => {
        // 在 hydration 完成后设置标志
        if (!error && state) {
          // 使用 setTimeout 确保在 Zustand 内部处理完成后再设置
          setTimeout(() => {
            useAuthStore.getState().setHydrated();
          }, 0);
        }
      },
    }
  )
);
