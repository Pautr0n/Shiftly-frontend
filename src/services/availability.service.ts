import { api } from './api';
import type {
  AvailabilityResponseDto,
  AvailabilityRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const availabilityService = {
  // Get paginated list of availability entries
  getAvailability: async (params?: {
    employeeId?: number;
    type?: string;
    locationId?: number;
    start?: string;
    end?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<AvailabilityResponseDto>> => {
    const response = await api.get<PaginatedResponse<AvailabilityResponseDto>>(
      '/availability',
      { params }
    );
    return response.data;
  },

  // Get availability by ID
  getAvailabilityById: async (id: number): Promise<AvailabilityResponseDto> => {
    const response = await api.get<AvailabilityResponseDto>(`/availability/${id}`);
    return response.data;
  },

  // Create availability
  createAvailability: async (
    data: AvailabilityRequestDto
  ): Promise<AvailabilityResponseDto> => {
    const response = await api.post<AvailabilityResponseDto>('/availability', data);
    return response.data;
  },

  // Update availability
  updateAvailability: async (
    id: number,
    data: Partial<AvailabilityRequestDto>
  ): Promise<AvailabilityResponseDto> => {
    const response = await api.put<AvailabilityResponseDto>(
      `/availability/${id}`,
      data
    );
    return response.data;
  },

  // Delete availability
  deleteAvailability: async (id: number, hardDelete = false): Promise<void> => {
    await api.delete(`/availability/${id}`, { params: { hardDelete } });
  },

  // Get availability by employee
  getAvailabilityByEmployee: async (
    employeeId: number
  ): Promise<AvailabilityResponseDto[]> => {
    const response = await api.get<AvailabilityResponseDto[]>(
      `/availability/by-employee/${employeeId}`
    );
    return response.data;
  },

  // Get availability by date range
  getAvailabilityByRange: async (
    start: string,
    end: string
  ): Promise<AvailabilityResponseDto[]> => {
    const response = await api.get<AvailabilityResponseDto[]>(
      '/availability/range',
      { params: { start, end } }
    );
    return response.data;
  },
};
