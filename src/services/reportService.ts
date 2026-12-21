import api from './api';

export type ReportTargetType = 'job' | 'worker' | 'employer';

export type ReportCategory =
  | 'payment'
  | 'safety'
  | 'harassment'
  | 'fraud'
  | 'asking_for_money'
  | 'fake_job'
  | 'wrong_info'
  | 'spam'
  | 'no_show'
  | 'misconduct'
  | 'job_content'
  | 'other';

export interface EvidenceAttachmentInput {
  name: string;
  dataUrl: string;
}

export interface MyReport {
  id: string;
  reference: string;
  status: 'open' | 'under_review' | 'resolved' | 'rejected';
  statusLabel: string;
  isClosed: boolean;
  category: string;
  subjectType: ReportTargetType | 'application';
  subjectLabel: string;
  description: string;
  outcome?: string;
  outcomeMessage?: string;
  withdrawnAt?: string | null;
  reReviewRequestedAt?: string | null;
  canRequestReReview?: boolean;
  attachments?: { id?: string; name: string; url: string }[];
  submittedAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  updates?: { status: string; label: string; at: string }[];
}

export interface ReportAboutMe {
  id: string;
  reference: string;
  status: 'open' | 'under_review' | 'resolved' | 'rejected';
  statusLabel: string;
  isClosed: boolean;
  subjectType: ReportTargetType | 'application';
  subjectLabel: string;
  category: string;
  submittedAt: string;
  resolvedAt: string | null;
  notices: {
    kind: 'warning' | 'suspended' | 'job_suspended' | 'disclosure' | 'ask_side' | 'outcome';
    message: string;
    at: string;
    canAppeal?: boolean;
  }[];
  reply?: {
    text: string;
    createdAt: string;
    updatedAt: string;
    editCount: number;
    canEdit: boolean;
  } | null;
  jobFixedAt?: string | null;
  jobFixedNote?: string;
}

export const reportService = {
  submit(
    token: string,
    body: {
      targetType: ReportTargetType;
      targetId: string;
      reason: string;
      category?: ReportCategory;
      attachments?: EvidenceAttachmentInput[];
    },
  ): Promise<{ success: boolean; message: string; reference: string }> {
    return api.post('/reports', body, token);
  },

  getMine(
    token: string,
    page = 1,
    limit = 20,
  ): Promise<{ reports: MyReport[]; total: number; openCount: number; page: number; hasMore: boolean }> {
    return api.get(`/reports/mine?page=${page}&limit=${limit}`, token);
  },

  getMineDetail(token: string, id: string): Promise<{ report: MyReport }> {
    return api.get(`/reports/mine/${encodeURIComponent(id)}`, token);
  },

  addDetails(
    token: string,
    id: string,
    text: string,
    attachments?: EvidenceAttachmentInput[],
  ): Promise<{ success: boolean; report: MyReport }> {
    return api.post(`/reports/mine/${encodeURIComponent(id)}/details`, { text, attachments }, token);
  },

  withdraw(token: string, id: string): Promise<{ success: boolean }> {
    return api.post(`/reports/mine/${encodeURIComponent(id)}/withdraw`, {}, token);
  },

  reReview(token: string, id: string): Promise<{ success: boolean }> {
    return api.post(`/reports/mine/${encodeURIComponent(id)}/re-review`, {}, token);
  },

  getAboutMe(
    token: string,
    page = 1,
    limit = 20,
  ): Promise<{ reports: ReportAboutMe[]; total: number; openCount: number; page: number; hasMore: boolean }> {
    return api.get(`/reports/about-me?page=${page}&limit=${limit}`, token);
  },

  replyAboutMe(token: string, id: string, text: string): Promise<{ success: boolean }> {
    return api.post(`/reports/about-me/${encodeURIComponent(id)}/reply`, { text }, token);
  },

  markFixed(token: string, id: string, note?: string): Promise<{ success: boolean }> {
    return api.post(`/reports/about-me/${encodeURIComponent(id)}/fixed`, { note }, token);
  },
};
