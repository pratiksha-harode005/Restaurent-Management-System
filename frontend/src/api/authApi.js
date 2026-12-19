import apiClient from './axiosClient';

export const authApi = {
  login: async (credentials) => {
    return apiClient.post('/auth/login/', credentials);
  },
  register: async (userData) => {
    return apiClient.post('/auth/register/', userData);
  },
  logout: async () => {
    return apiClient.post('/auth/logout/');
  },
  getCurrentUser: async () => {
    return apiClient.get('/auth/user/');
  },
  sendPasswordResetOtp: async (email) => {
    return apiClient.post('/auth/forgot-password/send-otp/', { email });
  },
  verifyPasswordResetOtp: async (email, otp) => {
    return apiClient.post('/auth/forgot-password/verify-otp/', { email, otp });
  },
  resetPasswordWithOtp: async (email, otp, newPassword) => {
    return apiClient.post('/auth/forgot-password/reset-password/', { email, otp, newPassword });
  }
};

export default authApi;
