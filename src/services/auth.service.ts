import { api } from './api';
import type { ChangePasswordRequestDto } from '../types/api.types';

export const authService = {
  // Change password
  changePassword: async (data: ChangePasswordRequestDto): Promise<void> => {
    await api.patch('/auth/change-password', data);
  },
};
