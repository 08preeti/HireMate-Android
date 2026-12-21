import api from './api';
import type { Job, JobType, ShiftKey } from '../types';

export interface NewJobPayload {
  jobTitle: string;
  skills: string;
  location: string;
  latitude?: number;
  longitude?: number;
  salary: number | string;
  paymentMethod: string;
  isUrgent: boolean;
  companyName?: string;
  contactInfo?: string;
  vacancies?: number;
  category?: string;
  jobType?: JobType;
  experience?: string;
  salaryUnit?: 'hour' | 'day' | 'week' | 'month' | string;
  paymentDetails?: string;
  summary?: string;
  shift?: ShiftKey;
  workSchedule?: string;
  startDate?: string | null;
  duration?: string;
  workInstructions?: string;
  gateNote?: string;
  perkItems?: string[];
  photos?: string[];
  overtimeRate?: number;
  addressLine?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  description?: string;
}

export interface EmployerJobsSummary {
  totalJobs: number;
  activeJobs: number;
  filledJobs: number;
  closedJobs: number;
  completedJobs: number;
  totalApplications: number;
  pendingApplications: number;
  confirmedWorkers: number;
  availableVacancies: number;
}

export interface EmployerJobsResponse {
  jobs: Job[];
  summary: EmployerJobsSummary;
}

export const jobService = {
  listJobs(token?: string | null): Promise<Job[]> {
    return api.get<Job[]>('/jobs', token ?? undefined);
  },

  getJob(id: string, token?: string | null): Promise<Job> {
    return api.get<Job>(`/jobs/${encodeURIComponent(id)}`, token ?? undefined);
  },

  reportJob(
    token: string,
    id: string,
    body: { reason: string; category?: string; reporterPhone?: string },
  ): Promise<{ success?: boolean; message?: string }> {
    return api.post(`/jobs/report/${encodeURIComponent(id)}`, body, token);
  },

  postJob(token: string, payload: NewJobPayload): Promise<Job> {
    return api.post<Job>('/jobs', payload, token);
  },

  getMyJobs(token: string): Promise<EmployerJobsResponse> {
    return api.get<EmployerJobsResponse>('/jobs/mine', token);
  },

  getMyJob(token: string, id: string): Promise<{ job: Job; applications?: unknown[] } & Job> {
    return api.get(`/jobs/mine/${encodeURIComponent(id)}`, token);
  },

  updateJob(token: string, id: string, payload: Partial<NewJobPayload>): Promise<Job> {
    return api.put<Job>(`/jobs/${encodeURIComponent(id)}`, payload, token);
  },

  closeJob(token: string, id: string, declinePending: boolean): Promise<{ message?: string; job?: Job }> {
    return api.put(`/jobs/${encodeURIComponent(id)}/close`, { declinePending }, token);
  },

  reopenJob(token: string, id: string): Promise<Job> {
    return api.put(`/jobs/${encodeURIComponent(id)}/reopen`, {}, token);
  },

  fillJob(token: string, id: string, declinePending: boolean): Promise<{ message?: string; job?: Job }> {
    return api.put(`/jobs/${encodeURIComponent(id)}/fill`, { declinePending }, token);
  },

  completeJob(token: string, id: string): Promise<{ message?: string; job?: Job }> {
    return api.put(`/jobs/${encodeURIComponent(id)}/complete`, {}, token);
  },

  deleteJob(token: string, id: string): Promise<{ message?: string }> {
    return api.delete(`/jobs/${encodeURIComponent(id)}`, token);
  },
};
