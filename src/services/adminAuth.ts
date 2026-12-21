/**
 * HireMate Admin API service.
 * Uses the dedicated /api/admin namespace and HttpOnly cookie sessions.
 * Access/refresh tokens are never read or stored by JavaScript.
 */
import { API_BASE_URL, API_PREFIX, API_TIMEOUT_MS } from '../constants/config';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  accountType: 'super_admin' | 'staff_admin';
  status: 'active' | 'disabled';
  permissions: string[];
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminSessionPayload {
  stage: 'authenticated';
  admin: AdminUser;
  csrfToken: string;
  accessTokenExpiresAt: string;
  remainingRecoveryCodes?: number;
  recoveryCodes?: string[];
}

export interface AdminChallengePayload {
  stage: 'mfa_required' | 'mfa_setup_required';
  challengeToken: string;
}

export type AdminLoginResponse = AdminSessionPayload | AdminChallengePayload;

export interface AdminMfaSetupBegin {
  secret: string;
  otpauthUri: string;
}

export interface WorkRecord {
  id: string;
  workStatus: string;
  workStartedAt?: string | null;
  workCompletedAt?: string | null;
  workCancelledAt?: string | null;
  appliedAt?: string | null;
  worker: Record<string, any> | null;
  [key: string]: any;
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

const REQUESTED_WITH = 'hiremate-admin';
let csrfToken: string | null = null;
let refreshInFlight: Promise<AdminSessionPayload> | null = null;
let sessionLostHandler: (() => void) | null = null;

export function setAdminSessionLostHandler(handler: (() => void) | null): void {
  sessionLostHandler = handler;
}

const NO_AUTO_REFRESH = [
  '/auth/login',
  '/auth/mfa/verify',
  '/auth/mfa/setup',
  '/auth/refresh',
  '/auth/logout',
];

function buildAdminUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const prefix = API_PREFIX.replace(/\/+$/, '');
  return `${API_BASE_URL}${prefix}/admin${clean}`;
}

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method.toUpperCase() !== 'GET') {
    headers['X-Requested-With'] = REQUESTED_WITH;
    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(buildAdminUrl(path), {
      method,
      headers,
      credentials: 'include',
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AdminApiError('The Admin request timed out. Please try again.', 0, 'REQUEST_TIMEOUT');
    }
    throw new AdminApiError('Unable to connect to the Admin server. Check your connection and try again.', 0, 'NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
  }
}

async function parse<T>(response: Response): Promise<T> {
  const raw = await response.text().catch(() => '');
  let data: any = {};
  if (raw) {
    try { data = JSON.parse(raw); } catch { data = { message: raw }; }
  }
  if (!response.ok) {
    throw new AdminApiError(
      typeof data?.message === 'string' ? data.message : `Admin request failed (${response.status}).`,
      response.status,
      typeof data?.code === 'string' ? data.code : undefined,
    );
  }
  return data as T;
}

function remember<T extends AdminLoginResponse | AdminSessionPayload>(payload: T): T {
  if ('csrfToken' in payload && typeof payload.csrfToken === 'string') csrfToken = payload.csrfToken;
  return payload;
}

async function refreshAdminSession(): Promise<AdminSessionPayload> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const payload = await parse<AdminSessionPayload>(await send('POST', '/auth/refresh'));
      csrfToken = payload.csrfToken;
      return payload;
    })().finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const first = await send(method, path, body);
  if (first.status !== 401 || NO_AUTO_REFRESH.some((endpoint) => path.startsWith(endpoint))) {
    return parse<T>(first);
  }
  try {
    await refreshAdminSession();
  } catch {
    csrfToken = null;
    sessionLostHandler?.();
    return parse<T>(first);
  }
  return parse<T>(await send(method, path, body));
}

function queryString(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  const value = params.toString();
  return value ? `?${value}` : '';
}

const adminAuth = {
  async dashboard(days: 7 | 30 | 90 = 30) {
    const response = await send('GET', `/portal/dashboard?days=${days}`);
    return parse<{ success: boolean; data: Record<string, any> }>(response);
  },

  async login(email: string, password: string): Promise<AdminLoginResponse> {
    return remember(await request<AdminLoginResponse>('POST', '/auth/login', { email, password }));
  },

  async beginMfaSetup(challengeToken: string): Promise<AdminMfaSetupBegin> {
    return request<AdminMfaSetupBegin>('POST', '/auth/mfa/setup/begin', { challengeToken });
  },

  async verifyMfa(
    challengeToken: string,
    input: { code: string } | { recoveryCode: string },
  ): Promise<AdminSessionPayload> {
    return remember(await request<AdminSessionPayload>('POST', '/auth/mfa/verify', { challengeToken, ...input }));
  },

  async confirmMfaSetup(challengeToken: string, code: string): Promise<AdminSessionPayload> {
    return remember(await request<AdminSessionPayload>('POST', '/auth/mfa/setup/confirm', { challengeToken, code }));
  },

  async restore(): Promise<AdminSessionPayload> {
    return refreshAdminSession();
  },

  async logout(): Promise<void> {
    try { await request<{ success: boolean }>('POST', '/auth/logout', {}); }
    finally { csrfToken = null; }
  },

  clearSession(): void {
    csrfToken = null;
    refreshInFlight = null;
  },

  async listWorkers(query: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      verificationStatus?: string;
      availability?: string;
      sort?: string;
    } = {}) {
      const params = new URLSearchParams();
  
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.set(key, String(value));
        }
      });
  
      const queryString = params.toString();
      const path = `/portal/workers${queryString ? `?${queryString}` : ''}`;
  
      const response = await send('GET', path);
      return parse<{
        success: true;
        data: {
          id: string;
          fullName: string;
          email: string;
          phone: string;
          city: string;
          state: string;
          skills: string[];
          experienceYears: number;
          availability: 'available' | 'unavailable';
          status: 'active' | 'suspended';
          verificationStatus?: string;
          rating: number;
          reviewCount: number;
          registeredAt: string;
        }[];
        pagination: {
          page: number;
          pages: number;
          total: number;
          limit: number;
        };
      }>(response);
    },

  async getWorker(id: string) {
    const response = await send(
      'GET',
      `/portal/workers/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: true;
      data: {
        id: string;
        fullName: string;
        email: string;
        phone: string;
        city: string;
        state: string;
        address?: string;
        skills: string[];
        experienceYears: number;
        experienceDetails?: string;
        availability: string;
        bio: string;
        status: string;
        verified?: boolean;
        verificationStatus?: string;
        verification?: {
          status: string;
          verified: boolean;
          submittedAt: string | null;
          reviewedAt: string | null;
          rejectionReason: string;
          notes: string;
          documents: {
            id: string;
            title: string;
            filename: string;
            status: string;
            uploadedAt: string;
          }[];
        };
        rating: number;
        reviewCount: number;
        completedJobs: number;
        registeredAt: string;
        applications?: {
          id: string;
          status: string;
          appliedAt: string | null;
          job?: { title: string };
          employer?: { companyName: string };
        }[];
        workHistory?: {
          id: string;
          workStatus: string;
          workStartedAt?: string | null;
          workCompletedAt?: string | null;
          job?: { title: string };
        }[];
        applicationStats?: Record<string, number>;
      };
    }>(response);
  },

  async listEmployers(query: {
    page?: number;
    limit?: number;
    search?: string;
    jobActivity?: 'with_jobs' | 'no_jobs';
    registeredFrom?: string;
    registeredTo?: string;
    sort?: 'newest' | 'oldest' | 'name' | 'email';
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const queryString = params.toString();
    const path = `/portal/employers${queryString ? `?${queryString}` : ''}`;
  
    const response = await send('GET', path);
  
    return parse<{
      employers: {
        id: string;
        companyName: string;
        email: string;
        jobCount: number;
        activeJobs: number;
        applicationCount: number;
        completedWork: number;
        createdAt: string;
      }[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(response);
  },

  async getEmployer(id: string) {
    const response = await send(
      'GET',
      `/portal/employers/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: true;
      data: {
        id: string;
        companyName: string;
        contactName: string;
        email: string;
        phone: string;
        industry: string;
        city: string;
        state: string;
        address: string;
        pincode: string;
        website: string;
        companySize: string;
        about: string;
        status: string;
        verified: boolean;
        verificationStatus: string;
        verificationSubmittedAt: string | null;
        verificationReviewedAt: string | null;
        rejectionReason: string;
        rating: number;
        reviewCount: number;
        registeredAt: string;
        suspensionReason: string;
        suspendedAt: string | null;
        suspendedUntil: string | null;
        strikes: Record<string, unknown>;
        reportingActivity: Record<string, unknown>;
        verification: {
          status: string;
          verified: boolean;
          submittedAt: string | null;
          reviewedAt: string | null;
          rejectionReason: string;
          notes: string;
          documents: {
            id: string;
            title: string;
            filename: string;
            status: string;
            uploadedAt: string;
          }[];
        };
        jobs: {
          id: string;
          title: string;
          description: string;
          category: string;
          location: string;
          lifecycleStatus: string;
          moderationStatus: string;
          applicationCount: number;
          postedAt: string;
        }[];
        applications: {
          id: string;
          status: string;
          appliedAt: string | null;
          worker: { fullName: string } | null;
          job: { title: string } | null;
        }[];
        completedWork: number;
        jobStats: Record<string, number>;
        reports: Record<string, unknown>;
      };
    }>(response);
  },

  async listAdminJobs(query: {
    page?: number;
    limit?: number;
    search?: string;
    moderationStatus?: string;
    lifecycleStatus?: string;
    category?: string;
    location?: string;
    employer?: string;
    sort?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const response = await send(
      'GET',
      `/portal/jobs?${params.toString()}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        title: string;
        description: string;
        category: string;
        location: string;
        salaryMin: number | null;
        salaryMax: number | null;
        salaryPeriod: string;
        jobType: string | null;
        skills: string[];
        vacancies: number;
        lifecycleStatus: string;
        moderationStatus: string;
        moderationReason: string;
        moderatedAt: string | null;
        postedAt: string;
        applicationCount: number;
        employer: {
          id: string | null;
          companyName: string;
        } | null;
      }[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
      counts: {
        pending: number;
        approved: number;
        rejected: number;
        suspended: number;
      };
    }>(response);
  },

  async getAdminJob(id: string) {
    const response = await send(
      'GET',
      `/portal/jobs/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        title: string;
        description: string;
        category: string;
        location: string;
        salaryMin: number | null;
        salaryMax: number | null;
        salaryPeriod: string;
        jobType: string | null;
        skills: string[];
        vacancies: number;
        lifecycleStatus: string;
        moderationStatus: string;
        moderationReason: string;
        moderatedAt: string | null;
        postedAt: string;
        applicationCount: number;
        employer: {
          id: string | null;
          companyName: string;
          email: string;
        } | null;
        applications: {
          id: string;
          status: string;
          worker: { name: string };
          appliedAt: string;
        }[];
      };
    }>(response);
  },

  async moderateAdminJob(
    id: string,
    payload: {
      action: 'approve' | 'reject' | 'suspend' | 'restore';
      confirmation: true;
      reason?: string;
    },
  ) {
    const response = await send(
      'POST',
      `/portal/jobs/${encodeURIComponent(id)}/moderate`,
      payload,
    );
  
    return parse<{
      success: boolean;
      message: string;
      data: {
        moderationStatus: string;
        lifecycleStatus: string;
        applications: unknown;
      };
    }>(response);
  },

  async listAdminApplications(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    workStatus?: string;
    from?: string;
    to?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const response = await send(
      'GET',
      `/portal/applications?${params.toString()}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        status: string;
        originalStatus: string;
        workStatus: string;
        appliedAt: string | null;
        worker: {
          id: string;
          fullName: string;
          city: string;
          phone: string;
        } | null;
        employer: {
          id: string;
          companyName: string;
        } | null;
        job: {
          id: string;
          title: string;
          category: string;
          location: string;
        } | null;
        workerRating: number | null;
        employerRating: number | null;
      }[];
      pagination: {
        page: number;
        pages: number;
        total: number;
        limit: number;
      };
    }>(response);
  },

  async getAdminApplication(id: string) {
    const response = await send(
      'GET',
      `/portal/applications/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        status: string;
        originalStatus: string;
        workStatus: string;
        appliedAt: string | null;
        workStartedAt: string | null;
        workCompletedAt: string | null;
        workCancelledAt: string | null;
        worker: Record<string, any> | null;
        employer: Record<string, any> | null;
        job: Record<string, any> | null;
        timeline: {
          label: string;
          detail?: string;
          at?: string;
          actor: string;
        }[];
        coverNote: string;
        workNotes: string;
        workerRating: number | null;
        workerReview: string;
        employerRating: number | null;
        employerReview: string;
      };
    }>(response);
  },

  async listAdminWork(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const suffix = params.toString();
    const response = await send(
      'GET',
      `/portal/work${suffix ? `?${suffix}` : ''}`,
    );
  
    return parse<{
      success: boolean;
      data: Array<{
        id: string;
        workStatus: string;
        workStartedAt?: string | null;
        workCompletedAt?: string | null;
        workCancelledAt?: string | null;
        appliedAt?: string | null;
        worker: {
          id: string;
          fullName?: string;
          city?: string;
          phone?: string;
        } | null;
        employer: {
          id: string;
          companyName?: string;
          contactName?: string;
        } | null;
        job: {
          id: string;
          title?: string;
          category?: string;
          location?: string;
        } | null;
        workNotes?: string;
        readOnly?: true;
      }>;
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(response);
  },

  async getAdminWork(id: string) {
    const response = await send(
      'GET',
      `/portal/work/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        workStatus: string;
        workStartedAt?: string | null;
        workCompletedAt?: string | null;
        workCancelledAt?: string | null;
        appliedAt?: string | null;
        worker: Record<string, any> | null;
        employer: Record<string, any> | null;
        job: Record<string, any> | null;
        timeline: Array<{
          label: string;
          detail?: string;
          at?: string;
          actor: string;
        }>;
        workNotes?: string;
        workerRating?: number | null;
        workerReview?: string;
        readOnly?: true;
      };
    }>(response);
  },

  async listAdminReports(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    priority?: string;
    type?: string;
    category?: string;
    flag?: string;
    overdue?: boolean;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const suffix = params.toString();
    const response = await send(
      'GET',
      `/portal/reports${suffix ? `?${suffix}` : ''}`,
    );
  
    return parse<{
      success: boolean;
      data: Array<{
        id: string;
        type: 'report' | 'appeal';
        reference: string;
        category: string;
        reporterName: string;
        reporterEmail: string;
        subjectType: string;
        subjectLabel: string;
        description: string;
        status: string;
        priority: string;
        dueAt?: string | null;
        isOverdue?: boolean;
        isEscalated?: boolean;
        submittedAt: string;
        assignedToName?: string;
        noteCount?: number;
      }>;
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(response);
  },

  async getAdminReport(id: string) {
    const response = await send(
      'GET',
      `/portal/reports/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: boolean;
      data: Record<string, any>;
    }>(response);
  },

  async addAdminReportNote(id: string, note: string) {
    const response = await send(
      'POST',
      `/portal/reports/${encodeURIComponent(id)}/notes`,
      { note },
    );
  
    return parse(response);
  },

  async assignAdminReport(id: string) {
    const response = await send(
      'POST',
      `/portal/reports/${encodeURIComponent(id)}/assign`,
      { assignToSelf: true },
    );
  
    return parse(response);
  },

  async escalateAdminReport(id: string, reason: string) {
    const response = await send(
      'POST',
      `/portal/reports/${encodeURIComponent(id)}/escalate`,
      { reason },
    );
  
    return parse(response);
  },

  async updateAdminReportStatus(
    id: string,
    input: {
      status: 'under_review' | 'resolved' | 'rejected';
      note?: string;
      resolution?: string;
      reporterMessage?: string;
      subjectMessage?: string;
    },
  ) {
    const response = await send(
      'POST',
      `/portal/reports/${encodeURIComponent(id)}/status`,
      input,
    );
  
    return parse(response);
  },

  async decideAdminAppeal(
    id: string,
    input: {
      decision: 'approve' | 'deny';
      message?: string;
    },
  ) {
    const response = await send(
      'POST',
      `/portal/reports/${encodeURIComponent(id)}/appeal-decision`,
      { ...input, confirmation: true },
    );
  
    return parse(response);
  },

  async getAuditOptions() {
    const response = await send('GET', '/portal/audit/options');
  
    return parse<{
      success: boolean;
      data: {
        types: Array<'action' | 'view' | 'export'>;
        modules: string[];
        actions: string[];
        admins: {
          id: string;
          name: string;
          email: string;
        }[];
      };
    }>(response);
  },

  async listAuditLogs(query: {
    page?: number;
    limit?: number;
    search?: string;
    module?: string;
    action?: string;
    type?: string;
    adminId?: string;
    from?: string;
    to?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const response = await send(
      'GET',
      `/portal/audit?${params.toString()}`,
    );
  
    return parse<{
      success: boolean;
      data: Array<{
        id: string;
        adminId?: string;
        actorName: string;
        actorEmail: string;
        action: string;
        module: string;
        targetType: string;
        targetId: string;
        targetLabel: string;
        type?: 'action' | 'view' | 'export';
        details?: Record<string, unknown>;
        before?: Record<string, unknown>;
        after?: Record<string, unknown>;
        ip: string;
        userAgent: string;
        occurredAt: string;
      }>;
      pagination: {
        page: number;
        pages: number;
        total: number;
        limit: number;
      };
    }>(response);
  },

  async getAuditLog(id: string) {
    const response = await send(
      'GET',
      `/portal/audit/${encodeURIComponent(id)}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        adminId?: string;
        actorName: string;
        actorEmail: string;
        action: string;
        module: string;
        targetType: string;
        targetId: string;
        targetLabel: string;
        type?: 'action' | 'view' | 'export';
        details?: Record<string, unknown>;
        before?: Record<string, unknown>;
        after?: Record<string, unknown>;
        ip: string;
        userAgent: string;
        occurredAt: string;
      };
    }>(response);
  },

  async jarvisOverview(days: 7 | 30 | 90 = 30) {
    const response = await send(
      'GET',
      `/portal/jarvis?days=${days}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        rangeDays: number;
        privacy: {
          aggregateOnly: boolean;
          conversationContentExposed: boolean;
          note: string;
        };
        summary: {
          totalInteractions: number;
          failedRequests: number;
          successRate: number;
          avgResponseMs: number;
          minResponseMs: number;
          maxResponseMs: number;
        };
        daily: {
          date: string;
          interactions: number;
        }[];
        languages: { name: string; value: number }[];
        userTypes: { name: string; value: number }[];
        inputModes: { name: string; value: number }[];
        intents: {
          name: string;
          value: number;
          successRate: number;
        }[];
        recentFailures: {
          intent: string;
          language: string;
          userType: string;
          inputMode: string;
          errorCode?: string;
          occurredAt: string;
          responseTimeMs: number;
        }[];
        historical?: {
          conversations: number;
          assistantMessages: number;
        };
        telemetryCoverage?: {
          eventsRecorded: number;
          note: string;
        };
        demoData: false;
      };
    }>(response);
  },

  async getAnalytics(query: {
    from?: string;
    to?: string;
    days?: number;
  }) {
    const params = new URLSearchParams();
  
    if (query.from) params.set('from', query.from);
    if (query.to) params.set('to', query.to);
    if (query.days) params.set('days', String(query.days));
  
    const response = await send(
      'GET',
      `/portal/analytics?${params.toString()}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        range: {
          from: string;
          to: string;
          days: number;
        };
        series: {
          workers: { date: string; value: number }[];
          employers: { date: string; value: number }[];
          jobs: { date: string; value: number }[];
          applications: { date: string; value: number }[];
          growth: {
            date: string;
            workers: number;
            employers: number;
            jobs: number;
          }[];
        };
        categories: { name: string; value: number }[];
        locations: { name: string; value: number }[];
        applicationFunnel: { name: string; value: number }[];
        workStatuses: { name: string; value: number }[];
        conversion: {
          totalApplications: number;
          hired: number;
          hiredRate: number;
          workStarted: number;
          completed: number;
          completionRate: number;
        };
        revenue: {
          available: false;
          message: string;
        };
        demoData: false;
      };
    }>(response);
  },

  async getSettings() {
    const response = await send('GET', '/portal/settings');
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        platform: {
          name: string;
          supportEmail: string;
          timezone: string;
          maintenanceMode: boolean;
          maintenanceMessage: string;
        };
        jobCategories: {
          name: string;
          slug: string;
          type?: string;
          active: boolean;
          imageUrl?: string | null;
        }[];
        languages: string[];
        notifications: {
          emailEnabled: boolean;
          smsEnabled: boolean;
          announcementDigest: boolean;
          moderationAlerts: boolean;
        };
        moderation: {
          autoApproveJobs: boolean;
          requireReasonForSuspension: boolean;
          requireApprovalForNewEmployers: boolean;
          defaultReportPriority: string;
          reportDeadlineHours?: {
            critical: number;
            high: number;
            medium: number;
            low: number;
          };
          appealWindowDays?: number;
          serialReporterMinReports?: number;
          serialReporterDismissedPct?: number;
        };
        jarvis: {
          enabled: boolean;
          voiceEnabled: boolean;
          languages: string[];
          analyticsRetentionDays: number;
          allowConversationReview: boolean;
        };
        security: {
          sessionHours: number;
          enforceMfaForAdmins: boolean;
          passwordMinLength: number;
          maxLoginAttemptsPer15Minutes: number;
        };
        updatedAt: string;
      };
    }>(response);
  },

  async listStaffAdmins(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const response = await send(
      'GET',
      `/portal/admins?${params.toString()}`,
    );
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        name: string;
        email: string;
        role: 'super_admin' | 'staff_admin';
        accountType: 'super_admin' | 'staff_admin';
        permissions: string[];
        status: 'active' | 'deactivated';
        rawStatus: string;
        mfaEnabled: boolean;
        lastLoginAt: string | null;
        createdAt: string;
        updatedAt: string;
        activeSessions: number;
      }[];
      pagination: {
        page: number;
        pages: number;
        total: number;
        limit: number;
      };
    }>(response);
  },

  async getAdminPermissionCatalogue() {
    const response = await send('GET', '/portal/admins/permissions');
  
    return parse<{
      success: boolean;
      data: string[];
      presets: {
        key: string;
        label: string;
        permissions: string[];
      }[];
    }>(response);
  },

  async createStaffAdmin(input: {
    name: string;
    email: string;
    password: string;
    permissions: string[];
  }) {
    const response = await send('POST', '/portal/admins', input);
  
    return parse<{ success: boolean; data: unknown; message?: string }>(
      response,
    );
  },

  async updateStaffAdmin(
    id: string,
    input: {
      name?: string;
      email?: string;
      permissions?: string[];
    },
  ) {
    const response = await send(
      'PATCH',
      `/portal/admins/${encodeURIComponent(id)}`,
      input,
    );
  
    return parse<{ success: boolean; data: unknown }>(response);
  },

  async toggleStaffAdmin(id: string) {
    const response = await send(
      'POST',
      `/portal/admins/${encodeURIComponent(id)}/toggle`,
      {},
    );
  
    return parse<{
      success: boolean;
      data: { status: string };
    }>(response);
  },

  async revokeStaffAdminSessions(id: string) {
    const response = await send(
      'POST',
      `/portal/admins/${encodeURIComponent(id)}/revoke-sessions`,
      {},
    );
  
    return parse<{
      success: boolean;
      data: { revoked: boolean };
    }>(response);
  },

  async resetStaffAdminPassword(id: string, newPassword: string) {
    const response = await send(
      'POST',
      `/portal/admins/${encodeURIComponent(id)}/reset-password`,
      { newPassword },
    );
  
    return parse<{
      success: boolean;
      data: { reset: boolean };
    }>(response);
  },

  async getStaffAdminActivity(
    id: string,
    page = 1,
    limit = 25,
  ) {
    const response = await send(
      'GET',
      `/portal/admins/${encodeURIComponent(id)}/activity?page=${page}&limit=${limit}`,
    );
  
    return parse<{
      success: boolean;
      admin: {
        id: string;
        name: string;
        email: string;
        role: string;
        status: string;
      };
      data: {
        id: string;
        action: string;
        module: string;
        targetType: string;
        targetLabel: string;
        details?: Record<string, unknown>;
        ip: string;
        occurredAt: string;
      }[];
      pagination: {
        page: number;
        pages: number;
        total: number;
        limit: number;
      };
    }>(response);
  },

  async getAccount() {
    const response = await send('GET', '/portal/account');
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        name: string;
        email: string;
        accountType: 'super_admin' | 'staff_admin';
        status: string;
        permissions: string[];
        mfaEnabled: boolean;
        lastLoginAt: string | null;
        createdAt: string;
      };
    }>(response);
  },

  async updateAccount(input: {
    name?: string;
    email?: string;
  }) {
    const response = await send('PATCH', '/portal/account', input);
  
    return parse<{
      success: boolean;
      message?: string;
      data: {
        id: string;
        name: string;
        email: string;
        accountType: 'super_admin' | 'staff_admin';
        status: string;
        permissions: string[];
        mfaEnabled: boolean;
        lastLoginAt: string | null;
        createdAt: string;
      };
    }>(response);
  },

  async changeAccountPassword(input: {
    currentPassword: string;
    newPassword: string;
  }) {
    const response = await send(
      'POST',
      '/portal/account/password',
      input,
    );
  
    return parse<{
      success: boolean;
      message?: string;
      data: { changed: boolean };
    }>(response);
  },

  async getMyAccount() {
    const response = await send('GET', '/portal/account');
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        name: string;
        email: string;
        accountType: 'super_admin' | 'staff_admin';
        status: string;
        permissions: string[];
        mfaEnabled: boolean;
        lastLoginAt: string | null;
        createdAt: string;
      };
    }>(response);
  },

  async updateMyAccount(input: {
    name?: string;
    email?: string;
  }) {
    const response = await send('PATCH', '/portal/account', input);
  
    return parse<{
      success: boolean;
      data: {
        id: string;
        name: string;
        email: string;
        accountType: 'super_admin' | 'staff_admin';
        status: string;
        permissions: string[];
        mfaEnabled: boolean;
        lastLoginAt: string | null;
        createdAt: string;
      };
    }>(response);
  },

  async changeMyPassword(input: {
    currentPassword: string;
    newPassword: string;
  }) {
    const response = await send(
      'POST',
      '/portal/account/password',
      input,
    );
  
    return parse<{
      success: boolean;
      data: { changed: boolean };
      message?: string;
    }>(response);
  },

  async listAnnouncements(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    audience?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const response = await send(
      'GET',
      `/portal/announcements?${params.toString()}`,
    );
  
    return parse<{
      data: {
        id: string;
        title: string;
        body: string;
        audience: 'workers' | 'employers' | 'all';
        status: 'draft' | 'scheduled' | 'published' | 'archived';
        priority: 'normal' | 'important' | 'urgent';
        scheduledAt: string | null;
        publishedAt: string | null;
        archivedAt: string | null;
        createdAt: string;
        updatedAt: string;
        createdBy?: { name: string; email: string };
        delivery: {
          status: 'not_sent' | 'sent' | 'failed';
          message?: string;
          attemptedAt?: string;
        };
      }[];
      pagination: {
        page: number;
        pages: number;
        total: number;
        limit: number;
      };
    }>(response);
  },

  async createAnnouncement(input: {
    title: string;
    body: string;
    audience: 'workers' | 'employers' | 'all';
    priority: 'normal' | 'important' | 'urgent';
    status: 'draft' | 'scheduled';
    scheduledAt: string | null;
  }) {
    const response = await send('POST', '/portal/announcements', input);
    return parse<{ success: boolean; data: unknown }>(response);
  },

  async updateAnnouncement(
    id: string,
    input: {
      title: string;
      body: string;
      audience: 'workers' | 'employers' | 'all';
      priority: 'normal' | 'important' | 'urgent';
      scheduledAt: string | null;
    },
  ) {
    const response = await send(
      'PATCH',
      `/portal/announcements/${encodeURIComponent(id)}`,
      input,
    );
  
    return parse<{ success: boolean; data: unknown }>(response);
  },

  async publishAnnouncement(id: string) {
    const response = await send(
      'POST',
      `/portal/announcements/${encodeURIComponent(id)}/publish`,
      {},
    );
  
    return parse<{ success: boolean; data: unknown }>(response);
  },

  async scheduleAnnouncement(id: string, scheduledAt: string) {
    const response = await send(
      'POST',
      `/portal/announcements/${encodeURIComponent(id)}/schedule`,
      { scheduledAt },
    );
  
    return parse<{ success: boolean; data: unknown }>(response);
  },

  async archiveAnnouncement(id: string) {
    const response = await send(
      'POST',
      `/portal/announcements/${encodeURIComponent(id)}/archive`,
      {},
    );
  
    return parse<{ success: boolean; data: { status: string } }>(response);
  },

  async deleteAnnouncement(id: string) {
    const response = await send(
      'DELETE',
      `/portal/announcements/${encodeURIComponent(id)}`,
    );
  
    return parse<{ success: boolean; data: { deleted: boolean } }>(response);
  },

  async listWorkRecords(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {}) {
    const params = new URLSearchParams();
  
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
  
    const response = await send('GET', `/portal/work?${params.toString()}`);
  
    return parse<{
      data: WorkRecord[];
      pagination: {
        page: number;
        pages: number;
        total: number;
        limit: number;
      };
    }>(response);
  },

  async getWorkRecord(id: string) {
    const response = await send(
      'GET',
      `/portal/work/${encodeURIComponent(id)}`,
    );
  
    return parse<{ data: WorkRecord }>(response);
  },

  async recover(payload: {
    email: string;
    token: string;
    newPassword: string;
  }) {
    return request<{ success: boolean; message: string }>(
      'POST',
      '/auth/recover',
      payload,
    );
  },

  async listSessions() {
    return request<{
      sessions: {
        id: string;
        current: boolean;
        ip: string;
        userAgent: string;
        createdAt: string;
        lastSeenAt: string;
        expiresAt: string;
      }[];
    }>('GET', '/auth/sessions');
  },

  async listActivity() {
    return request<{
      activity: {
        id: string;
        event: string;
        ip: string;
        userAgent: string;
        createdAt: string;
      }[];
    }>('GET', '/auth/activity');
  },

  async revokeOtherSessions() {
    return request<{ success: boolean; revokedCount: number }>(
      'POST',
      '/auth/sessions/revoke-others',
      {},
    );
  },

  async revokeSession(id: string) {
    return request<{ success: boolean }>(
      'POST',
      `/auth/sessions/${encodeURIComponent(id)}/revoke`,
      {},
    );
  },

  async regenerateRecoveryCodes(code: string) {
    return request<{ recoveryCodes: string[] }>(
      'POST',
      '/auth/mfa/recovery-codes/regenerate',
      { code },
    );
  },
};

export { adminAuth };
export default adminAuth;
