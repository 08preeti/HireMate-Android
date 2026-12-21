import api from './api';

export interface MyAppeal {
  reference: string;
  kind?: 'account_suspension' | 'warning' | 'job_suspension';
  sourceReportId?: string | null;
  sourceReportRef?: string;
  status: 'open' | 'under_review' | 'resolved' | 'rejected';
  message: string;
  submittedAt: string;
  decision: 'approved' | 'denied' | null;
  decidedAt: string | null;
  decisionNote: string;
}

export interface AppealState {
  suspended: boolean;
  suspendedAt: string | null;
  suspendedUntil?: string | null;
  canAppeal: boolean;
  reason: 'not_suspended' | 'pending' | 'cooldown' | null;
  retryAt?: string;
  appeal: MyAppeal | null;
  actionAppeals?: MyAppeal[];
}

export const APPEAL_MIN_CHARS = 20;
export const APPEAL_MAX_CHARS = 2000;

export const appealService = {
  getMyAppeal(token: string): Promise<AppealState> {
    return api.get<AppealState>('/appeals/mine', token);
  },

  submitAppeal(
    token: string,
    message: string,
    extra?: {
      kind?: 'account_suspension' | 'warning' | 'job_suspension';
      reportId?: string;
      reportReference?: string;
    },
  ): Promise<{ message: string; appeal: MyAppeal }> {
    return api.post<{ message: string; appeal: MyAppeal }>(
      '/appeals',
      { message, ...(extra || {}) },
      token,
    );
  },
};
