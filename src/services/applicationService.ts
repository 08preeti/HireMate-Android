import api from './api';
import type { Application, ApplicationStatus } from '../types';

export const applicationService = {
  // Worker
  applyToJob(
    token: string,
    jobId: string,
    body: { applicantName: string; applicantContact?: string; message?: string },
  ): Promise<{ message?: string; application?: Application }> {
    return api.post(`/applications/${encodeURIComponent(jobId)}/apply`, body, token);
  },

  respondToOffer(
    token: string,
    id: string,
    response: 'accepted' | 'declined',
  ): Promise<{ message?: string }> {
    return api.put(`/applications/offer/${encodeURIComponent(id)}`, { response }, token);
  },

  updateStatus(
    token: string,
    id: string,
    status: ApplicationStatus,
  ): Promise<{ message?: string; application?: Application }> {
    return api.put(`/applications/status/${encodeURIComponent(id)}`, { status }, token);
  },

  withdraw(
    token: string,
    id: string,
    reason?: string,
  ): Promise<{ message?: string }> {
    return api.put(`/applications/withdraw/${encodeURIComponent(id)}`, { reason }, token);
  },

  requestCompletion(token: string, id: string): Promise<{ message?: string }> {
    return api.put(`/applications/completion-request/${encodeURIComponent(id)}`, {}, token);
  },

  setLocationConsent(
    token: string,
    id: string,
    consent: boolean,
  ): Promise<{ message?: string }> {
    return api.put(`/applications/location-consent/${encodeURIComponent(id)}`, { consent }, token);
  },

  // Employer
  getEmployerApplications(token: string): Promise<{ applications: Application[] }> {
    return api.get('/applications/employer', token);
  },

  getLiveApplications(token: string): Promise<{ applications?: Application[] }> {
    return api.get('/applications/employer/live', token);
  },

  decideApplication(
    token: string,
    id: string,
    decision: 'accepted' | 'declined',
  ): Promise<{ message?: string }> {
    return api.put(`/applications/decision/${encodeURIComponent(id)}`, { decision }, token);
  },

  markReviewed(token: string, id: string): Promise<{ message?: string }> {
    return api.put(`/applications/review/${encodeURIComponent(id)}`, {}, token);
  },

  cancelApplication(
    token: string,
    id: string,
    reason?: string,
  ): Promise<{ message?: string }> {
    return api.put(`/applications/cancel/${encodeURIComponent(id)}`, { reason }, token);
  },

  decideCompletion(
    token: string,
    id: string,
    decision: 'approved' | 'rejected',
    reason?: string,
  ): Promise<{ message?: string }> {
    return api.put(
      `/applications/completion-decision/${encodeURIComponent(id)}`,
      { decision, reason },
      token,
    );
  },

  rateApplication(
    token: string,
    id: string,
    body: { rating: number; review: string },
  ): Promise<{ message?: string }> {
    return api.post(`/applications/rate/${encodeURIComponent(id)}`, body, token);
  },
};
