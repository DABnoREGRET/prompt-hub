import type { HealthResponse } from '../types/api';
import type { AuthResponse, MeResponse } from '../types/auth';
import { apiRequest } from './client';

export function registerApi(payload: {
  username: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginApi(payload: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<AuthResponse> {
  const body =
    payload.rememberMe === false
      ? { email: payload.email, password: payload.password, rememberMe: false }
      : { email: payload.email, password: payload.password };

  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function logoutApi(): Promise<{ loggedOut: boolean }> {
  return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
    method: 'POST',
  });
}

export function meApi(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/auth/me');
}

export function refreshSessionApi(): Promise<AuthResponse & { persistent: boolean }> {
  return apiRequest<AuthResponse & { persistent: boolean }>('/auth/refresh', {
    method: 'POST',
  });
}

export function updateProfileApi(payload: {
  username: string;
  email: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function changePasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<AuthResponse & { updated: boolean }> {
  return apiRequest<AuthResponse & { updated: boolean }>('/auth/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function healthApi(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/health');
}
