import api from './api';
import type {
  LatLng,
  PlaceSuggestion,
  RouteInfo,
  TrackingResponse,
} from '../types';

export const locationService = {
  sendLiveLocation(
    token: string,
    applicationId: string,
    fix: { lat: number; lng: number; accuracy: number; recordedAt: number },
  ): Promise<{ success: boolean; updatedAt: string }> {
    return api.put(`/location/applications/${encodeURIComponent(applicationId)}`, fix, token);
  },

  getRouteToJob(
    token: string,
    applicationId: string,
    from: LatLng,
  ): Promise<RouteInfo> {
    return api.get(
      `/location/applications/${encodeURIComponent(applicationId)}/route?lat=${from.lat}&lng=${from.lng}`,
      token,
    );
  },

  getJobRoutePreview(
    token: string,
    jobId: string,
    from: LatLng,
  ): Promise<RouteInfo> {
    return api.get(
      `/location/jobs/${encodeURIComponent(jobId)}/route?lat=${from.lat}&lng=${from.lng}`,
      token,
    );
  },

  getTracking(token: string, applicationId: string): Promise<TrackingResponse> {
    return api.get(`/location/applications/${encodeURIComponent(applicationId)}`, token);
  },

  getTrackedRoute(token: string, applicationId: string): Promise<RouteInfo> {
    return api.get(
      `/location/applications/${encodeURIComponent(applicationId)}/track/route`,
      token,
    );
  },

  searchPlaces(
    token: string,
    q: string,
    near?: LatLng | null,
  ): Promise<{ results: PlaceSuggestion[] }> {
    const nearQs = near ? `&lat=${near.lat}&lng=${near.lng}` : '';
    return api.get(`/location/search?q=${encodeURIComponent(q)}${nearQs}`, token);
  },

  reversePlace(
    token: string,
    lat: number,
    lng: number,
  ): Promise<{ label?: string; city?: string; state?: string; postalCode?: string }> {
    return api.get(`/location/reverse?lat=${lat}&lng=${lng}`, token);
  },
};
