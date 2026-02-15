import { api } from './api';
import type {
  UserResponseDto,
  UserRequestDto,
  PaginatedResponse,
  AssignableUserDto,
} from '../types/api.types';

export const userService = {
  // Get users that can be assigned to an employee (same company). For dropdown when creating/editing employee.
  getAssignableUsers: async (
    companyIds: number[]
  ): Promise<AssignableUserDto[]> => {
    if (!companyIds.length) return [];
    const params = new URLSearchParams();
    companyIds.forEach((id) => params.append('companyIds', String(id)));
    const response = await api.get<AssignableUserDto[]>(
      `/users/assignable?${params.toString()}`
    );
    return response.data;
  },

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

  // Update current user's profile picture
  updateMyProfilePicture: async (profilePictureUrl: string): Promise<UserResponseDto> => {
    const response = await api.patch<UserResponseDto>('/users/me/profile-picture', {
      profilePictureUrl,
    });
    return response.data;
  },
};
