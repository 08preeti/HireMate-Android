
import api from './api';
import { saveAuthToken, removeAuthToken } from './tokenStorage';

// --------------------------------------------------
// Types
// --------------------------------------------------

export interface Worker {
  _id: string;
  name?: string;
  phone: string;
  skills?: string;
  location?: string;
  gender?: string;
  verified?: boolean;
  verificationStatus?: string;
}

export interface Employer {
  _id: string;
  companyName: string;
  email: string;
  status?: string;
  photo?: string;
  verified?: boolean;
  verificationStatus?: string;
}

export interface WorkerAuthResponse {
  success: boolean;
  worker: Worker;
  token: string;
}

export interface EmployerAuthResponse {
  success?: boolean;
  message?: string;
  employer: Employer;
  token: string;
}

export interface SendOtpResponse {
  success: boolean;
  message: string;
  otp?: string;
}

// --------------------------------------------------
// Worker Authentication
// --------------------------------------------------

export const workerAuth = {
  async sendOtp(phone: string): Promise<SendOtpResponse> {
    return api.post<SendOtpResponse>(
      '/workers/send-otp',
      { phone },
    );
  },

  async verifyOtp(data: {
    phone: string;
    otp: string;
    name?: string;
    skills?: string;
    location?: string;
    gender?: string;
  }): Promise<WorkerAuthResponse> {
    const response = await api.post<WorkerAuthResponse>(
      '/workers/verify-otp',
      data,
    );

    if (response.token) {
      await saveAuthToken(response.token);
    }

    return response;
  },

  async register(data: {
    name: string;
    contact: string;
    otp: string;
    skills?: string;
    location?: string;
    gender?: string;
  }): Promise<WorkerAuthResponse> {
    const response = await api.post<WorkerAuthResponse>(
      '/workers/register',
      data,
    );

    if (response.token) {
      await saveAuthToken(response.token);
    }

    return response;
  },

  async logout(): Promise<void> {
    await removeAuthToken();
  },
};

// --------------------------------------------------
// Employer Authentication
// --------------------------------------------------

export const employerAuth = {
  async login(data: {
    email: string;
    password: string;
  }): Promise<EmployerAuthResponse> {
    const response = await api.post<EmployerAuthResponse>(
      '/employer/login',
      data,
    );

    if (response.token) {
      await saveAuthToken(response.token);
    }

    return response;
  },

  async register(data: {
    companyName: string;
    email: string;
    password: string;
  }): Promise<EmployerAuthResponse> {
    const response = await api.post<EmployerAuthResponse>(
      '/employer/register',
      data,
    );

    if (response.token) {
      await saveAuthToken(response.token);
    }

    return response;
  },

  async logout(): Promise<void> {
    await removeAuthToken();
  },
};
