import api from './api';

export interface AssistantResponse {
  reply: string;
  action?: {
    type: string;
    requiresConfirmation?: boolean;
    confirmationText?: string;
    data?: Record<string, unknown>;
    payload?: Record<string, unknown>;
  };
  executedTool?: string;
  suggestedQueries?: string[];
  error?: string;
}

export interface AssistantGreeting {
  greeting: string;
  suggestedQueries?: string[];
}

export interface DailyBriefing {
  summary: string;
  highlights?: string[];
}

export interface WeatherData {
  temperature?: number;
  condition?: string;
  city?: string;
  humidity?: number;
  summary?: string;
}

export const assistantService = {
  sendMessage(
    token: string,
    payload: {
      message: string;
      context?: {
        currentRoute?: string;
        latitude?: number;
        longitude?: number;
        preferredLanguage?: string;
        [key: string]: unknown;
      };
    },
  ): Promise<AssistantResponse> {
    return api.post<AssistantResponse>('/assistant/message', payload, token);
  },

  fetchGreeting(
    token: string,
    coords?: { latitude?: number; longitude?: number },
  ): Promise<AssistantGreeting> {
    const params = new URLSearchParams();
    if (coords?.latitude != null) params.set('latitude', String(coords.latitude));
    if (coords?.longitude != null) params.set('longitude', String(coords.longitude));
    params.set('timezoneOffset', String(new Date().getTimezoneOffset()));
    return api.get<AssistantGreeting>(`/assistant/greeting?${params.toString()}`, token);
  },

  fetchDailyBriefing(
    token: string,
    coords?: { latitude?: number; longitude?: number },
  ): Promise<DailyBriefing> {
    const params = new URLSearchParams();
    if (coords?.latitude != null) params.set('latitude', String(coords.latitude));
    if (coords?.longitude != null) params.set('longitude', String(coords.longitude));
    const qs = params.toString();
    return api.get<DailyBriefing>(`/assistant/briefing${qs ? `?${qs}` : ''}`, token);
  },

  fetchWeather(
    token: string,
    coords?: { latitude?: number; longitude?: number; cityName?: string },
  ): Promise<WeatherData> {
    const params = new URLSearchParams();
    if (coords?.latitude != null) params.set('latitude', String(coords.latitude));
    if (coords?.longitude != null) params.set('longitude', String(coords.longitude));
    if (coords?.cityName) params.set('cityName', coords.cityName);
    const qs = params.toString();
    return api.get<WeatherData>(`/assistant/weather${qs ? `?${qs}` : ''}`, token);
  },

  executeAction(
    token: string,
    action: string,
    payload: Record<string, unknown>,
  ): Promise<{ success: boolean; result: unknown }> {
    return api.post<{ success: boolean; result: unknown }>(
      '/assistant/execute-action',
      { action, payload },
      token,
    );
  },

  getPreferences(token: string): Promise<{
    voiceSettings?: Record<string, unknown>;
    preferredLanguage?: string;
    preferredName?: string;
  }> {
    return api.get('/assistant/preferences', token);
  },

  updatePreferences(
    token: string,
    body: { preferredLanguage?: string; preferredName?: string },
  ): Promise<unknown> {
    return api.patch('/assistant/preferences', body, token);
  },

  clearHistory(token: string): Promise<{ success?: boolean }> {
    return api.post('/assistant/clear-history', {}, token);
  },
};
