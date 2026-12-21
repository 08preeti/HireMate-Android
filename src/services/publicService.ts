import api from './api';
import type { PublicJobCategory, PublicSettings } from '../types';

export const publicService = {
  getSettings(): Promise<PublicSettings> {
    return api.get<PublicSettings>('/public/settings');
  },

  getJobCategories(): Promise<{ categories: PublicJobCategory[] }> {
    return api.get<{ categories: PublicJobCategory[] }>('/public/job-categories');
  },
};
