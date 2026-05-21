import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { authApi } from '../api/authApi';
import { saveAuth, clearAuth, getStoredUser, isAuthenticated } from '../utils/auth';
import type { LoginRequest, RegisterRequest, UpdateProfileRequest } from '../types';

export function useAuth() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = getStoredUser();

  const loginMutation = useMutation({
    mutationFn: (data: LoginRequest) => authApi.login(data),
    onSuccess: (res) => {
      saveAuth(res.token, res.user);
      queryClient.clear();
      toast.success('Đăng nhập thành công!');
      if (res.user.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/menu');
      }
    },
    onError: () => {
      toast.error('Email hoặc mật khẩu không đúng');
    },
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterRequest) => authApi.register(data),
    onSuccess: () => {
      toast.success('Đăng ký thành công! Vui lòng đăng nhập.');
      navigate('/login');
    },
    onError: (error: unknown) => {
      let msg: unknown = 'Đăng ký thất bại';
      if (isAxiosError(error) && error.response?.data) {
        msg = error.response.data.message || error.response.data;
      }
      toast.error(typeof msg === 'string' ? msg : 'Đăng ký thất bại');
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: UpdateProfileRequest) => authApi.updateProfile(data),
    onSuccess: (updatedUser) => {
      const token = localStorage.getItem('fc_token');
      if (token) saveAuth(token, updatedUser);
      toast.success('Cập nhật thông tin thành công!');
    },
    onError: () => {
      toast.error('Cập nhật thất bại');
    },
  });

  const logout = () => {
    clearAuth();
    queryClient.clear();
    navigate('/login');
    toast.success('Đã đăng xuất');
  };

  return {
    user,
    isLoggedIn: isAuthenticated(),
    login: loginMutation.mutate,
    loginLoading: loginMutation.isPending,
    register: registerMutation.mutate,
    registerLoading: registerMutation.isPending,
    updateProfile: updateProfileMutation.mutate,
    updateProfileLoading: updateProfileMutation.isPending,
    logout,
  };
}
