import axiosClient from './axiosClient';
import type { LoginRequest, RegisterRequest, AuthResponse, AuthUser, UpdateProfileRequest } from '../types';

export const authApi = {
  login: (data: LoginRequest) =>
    axiosClient.post<AuthResponse>('/auth/login', data).then((r) => r.data),

  register: (data: RegisterRequest) =>
    axiosClient.post<AuthResponse>('/auth/register', data).then((r) => r.data),

  getProfile: () =>
    axiosClient.get<AuthUser>('/auth/profile').then((r) => r.data),

  updateProfile: (data: UpdateProfileRequest) =>
    axiosClient.put<AuthUser>('/auth/profile', data).then((r) => r.data),
};
