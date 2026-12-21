import api from './api';
import type { Job } from '../types';

export interface AiSuggestionsResponse {
  suggestions?: string | string[];
  recommendedJobs?: Job[];
  jobs?: Job[];
  skillGaps?: string[];
  summary?: string;
}

export interface AiTipsResponse {
  tips?: string | string[];
  careerTips?: string[];
  skill?: string;
}

export const aiService = {
  getSuggestions(
    token: string,
    skills: string,
    location: string,
  ): Promise<AiSuggestionsResponse> {
    return api.post<AiSuggestionsResponse>(
      '/ai/suggestions',
      { skills, location },
      token,
    );
  },

  getCareerTips(token: string, skill: string): Promise<AiTipsResponse> {
    return api.post<AiTipsResponse>('/ai/career-tips', { skill }, token);
  },
};
