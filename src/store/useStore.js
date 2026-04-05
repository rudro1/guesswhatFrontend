import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import api from '../api/axios';

const useStore = create(
  devtools(
    (set) => ({
      user: JSON.parse(localStorage.getItem('user') || 'null'),
      token: localStorage.getItem('token') || null,

      setAuth: (user, token, refreshToken) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
        set({ user, token });
      },

      clearAuth: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        set({ user: null, token: null });
      },

      currentTask: null,
      taskProgress: { completed: 0, total: 0 },
      setCurrentTask: (task) => set({ currentTask: task }),
      setTaskProgress: (progress) => set({ taskProgress: progress }),

      fetchNextTask: async () => {
        try {
          const { data } = await api.get('/tasks/next');
          set({ currentTask: data.task, taskProgress: data.progress });
          return data;
        } catch (error) {
          if (error.response?.status === 404 && error.response?.data?.allDone) {
            set({ currentTask: null });
            return { allDone: true };
          }
          throw error;
        }
      },

      activeTemplate: null,
      fetchDefaultTemplate: async () => {
        try {
          const { data } = await api.get('/templates/default/active');
          set({ activeTemplate: data });
          return data;
        } catch (_) {
          set({ activeTemplate: null });
          return null;
        }
      },
      setActiveTemplate: (template) => set({ activeTemplate: template }),

      adminStats: null,
      fetchAdminStats: async () => {
        try {
          const { data } = await api.get('/admin/stats');
          set({ adminStats: data });
          return data;
        } catch (error) {
          console.error('Failed to fetch admin stats:', error);
        }
      },

      users: [],
      fetchUsers: async () => {
        try {
          const { data } = await api.get('/admin/users');
          set({ users: data });
          return data;
        } catch (error) {
          console.error('Failed to fetch users:', error);
          return [];
        }
      },

      templates: [],
      fetchTemplates: async () => {
        try {
          const { data } = await api.get('/templates');
          set({ templates: data });
          return data;
        } catch (error) {
          console.error('Failed to fetch templates:', error);
          return [];
        }
      },

      uploadBatch: { batchId: null, files: {} },
      initUploadBatch: (batchId) => set({ uploadBatch: { batchId, files: {} } }),
      updateFileProgress: (fileId, update) =>
        set((state) => ({
          uploadBatch: {
            ...state.uploadBatch,
            files: {
              ...state.uploadBatch.files,
              [fileId]: { ...(state.uploadBatch.files[fileId] || {}), ...update }
            }
          }
        })),

      reviewerAnnotation: null,
      setReviewerAnnotation: (annotation) => set({ reviewerAnnotation: annotation }),
    }),
    { name: 'GuessWhatStore' }
  )
);

export default useStore;
