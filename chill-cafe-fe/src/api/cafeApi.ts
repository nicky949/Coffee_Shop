import axios from 'axios';
import type { AvatarId, CafeMusicState, SeatOccupant, SessionStats, TodoItem, UserProfile } from '../types';

export const TOKEN_STORAGE_KEY = 'chill_cafe_token';
export const USER_STORAGE_KEY = 'chill_cafe_user';

const API_BASE_URL = 'http://localhost:8080/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string }
      | string
      | undefined;

    if (typeof data === 'string' && data.trim()) {
      return data;
    }
    if (data && typeof data === 'object') {
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }
      if (typeof data.error === 'string' && data.error.trim()) {
        return data.error;
      }
    }
    if (!error.response) {
      return 'Không thể kết nối tới máy chủ (http://localhost:8080). Hãy kiểm tra Backend đã chạy chưa.';
    }
  }
  return fallback;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface SignUpPayload {
  username: string;
  password: string;
  displayName: string;
  avatarId: AvatarId;
}

export async function loginAccount(payload: LoginPayload): Promise<UserProfile> {
  const res = await apiClient.post<UserProfile>('/account/login', payload);
  return res.data;
}

export async function signUpAccount(payload: SignUpPayload): Promise<UserProfile> {
  const res = await apiClient.post<UserProfile>('/account/signup', payload);
  return res.data;
}

export async function getTodos(): Promise<TodoItem[]> {
  const res = await apiClient.get<TodoItem[]>('/todos');
  return res.data;
}

export async function createTodo(taskName: string): Promise<TodoItem> {
  const res = await apiClient.post<TodoItem>('/todos', {
    taskName,
    isCompleted: false,
  });
  return res.data;
}

export async function updateTodo(
  id: number,
  payload: { taskName: string; isCompleted: boolean },
): Promise<TodoItem> {
  const res = await apiClient.patch<TodoItem>(`/todos/${id}`, payload);
  return res.data;
}

export async function deleteTodo(id: number): Promise<void> {
  await apiClient.delete(`/todos/${id}`);
}

export async function createStudySession(durationMinutes: number): Promise<void> {
  await apiClient.post('/sessions', { durationMinutes });
}

export async function getSessionStats(): Promise<SessionStats> {
  const res = await apiClient.get<SessionStats>('/sessions/stats');
  return res.data;
}

export async function getCafeSeats(): Promise<Record<string, SeatOccupant>> {
  const res = await apiClient.get<Record<string, SeatOccupant>>('/cafe/seats');
  return res.data;
}

export async function getCafeMusicState(): Promise<CafeMusicState> {
  const res = await apiClient.get<CafeMusicState>('/cafe/music');
  return res.data;
}
