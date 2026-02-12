import { api } from './api';
import type {
  UserResponseDto,
  UserRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const userService = {
  // Get paginated list of users
  getUsers: async (params?: {
    companyId?: number;
    role?: string;
    username?: string;
    email?: string;
    isActive?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<UserResponseDto>> => {
    const response = await api.get<PaginatedResponse<UserResponseDto>>(
      '/users',
      { params }
    );
    return response.data;
  },

  // Get user by ID
  getUserById: async (id: number): Promise<UserResponseDto> => {
    const response = await api.get<UserResponseDto>(`/users/${id}`);
    return response.data;
  },

  // Create user
  createUser: async (data: UserRequestDto): Promise<UserResponseDto> => {
    const response = await api.post<UserResponseDto>('/users', data);
    return response.data;
  },

  // Update user
  updateUser: async (
    id: number,
    data: Partial<UserRequestDto>
  ): Promise<UserResponseDto> => {
    const response = await api.put<UserResponseDto>(`/users/${id}`, data);
    return response.data;
  },

  // Activate user
  activateUser: async (id: number): Promise<UserResponseDto> => {
    const response = await api.patch<UserResponseDto>(`/users/${id}/activate`);
    return response.data;
  },

  // Deactivate user
  deactivateUser: async (id: number): Promise<UserResponseDto> => {
    const response = await api.patch<UserResponseDto>(`/users/${id}/deactivate`);
    return response.data;
  },

  // Delete user
  deleteUser: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  // Reset user password (admin function)
  resetPassword: async (id: number, newPassword: string): Promise<void> => {
    await api.patch(`/users/${id}/reset-password`, { newPassword });
  },
};
