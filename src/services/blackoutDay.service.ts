import { api } from './api';
import type {
  BlackoutDayResponseDto,
  BlackoutDayRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const blackoutDayService = {
  // Get paginated list of blackout days
  getBlackoutDays: async (params?: {
    locationId?: number;
    companyId?: number;
    startDate?: string;
    endDate?: string;
    appliesToCompany?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<BlackoutDayResponseDto>> => {
    const response = await api.get<PaginatedResponse<BlackoutDayResponseDto>>(
      '/blackout-days',
      { params }
    );
    return response.data;
  },

  // Get blackout day by ID
  getBlackoutDayById: async (id: number): Promise<BlackoutDayResponseDto> => {
    const response = await api.get<BlackoutDayResponseDto>(`/blackout-days/${id}`);
    return response.data;
  },

  // Create blackout day
  createBlackoutDay: async (
    data: BlackoutDayRequestDto
  ): Promise<BlackoutDayResponseDto> => {
    const response = await api.post<BlackoutDayResponseDto>('/blackout-days', data);
    return response.data;
  },

  // Update blackout day
  updateBlackoutDay: async (
    id: number,
    data: Partial<BlackoutDayRequestDto>
  ): Promise<BlackoutDayResponseDto> => {
    const response = await api.put<BlackoutDayResponseDto>(
      `/blackout-days/${id}`,
      data
    );
    return response.data;
  },

  // Delete blackout day
  deleteBlackoutDay: async (id: number): Promise<void> => {
    await api.delete(`/blackout-days/${id}`);
  },

  // Get blackout days by location
  getBlackoutDaysByLocation: async (
    locationId: number
  ): Promise<BlackoutDayResponseDto[]> => {
    const response = await api.get<BlackoutDayResponseDto[]>(
      `/blackout-days/by-location/${locationId}`
    );
    return response.data;
  },

  // Get blackout days by location and month
  getBlackoutDaysByLocationAndMonth: async (
    locationId: number,
    month: string // Format: yyyy-MM
  ): Promise<BlackoutDayResponseDto[]> => {
    const response = await api.get<BlackoutDayResponseDto[]>(
      `/blackout-days/month`,
      { params: { locationId, month } }
    );
    return response.data;
  },
};
