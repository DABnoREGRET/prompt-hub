import type { User } from '../types/auth';
import type { CategoryItem } from '../types/entry';
import { apiRequest } from './client';

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalEntries: number;
  publicEntries: number;
  privateEntries: number;
  snippetCount: number;
  promptCount: number;
  skillCount: number;
  totalCategories: number;
  totalTags: number;
  totalBookmarks: number;
  totalCuratedSkills: number;
}

export function fetchAdminStatsApi(): Promise<{ stats: AdminStats }> {
  return apiRequest<{ stats: AdminStats }>('/admin/stats');
}

export function fetchAdminUsersApi(): Promise<{ users: User[] }> {
  return apiRequest<{ users: User[] }>('/admin/users');
}

export function updateAdminUserStatusApi(
  userId: number,
  isActive: boolean,
): Promise<{ user: User }> {
  return apiRequest<{ user: User }>(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export function createCategoryApi(payload: {
  name: string;
  description?: string;
}): Promise<{ category: CategoryItem }> {
  return apiRequest<{ category: CategoryItem }>('/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteCategoryApi(id: number): Promise<void> {
  return apiRequest<void>(`/categories/${id}`, {
    method: 'DELETE',
  });
}
