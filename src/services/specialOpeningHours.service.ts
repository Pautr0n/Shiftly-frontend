import { api } from './api';
import type {
  SpecialOpeningHoursResponseDto,
  SpecialOpeningHoursRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const specialOpeningHoursService = {
  // Get paginated list of special opening hours
  getSpecialOpeningHours: async (params?: {
    locationId?: number;
    companyId?: number;
    startDate?: string;
    endDate?: string;
    appliesToCompany?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<SpecialOpeningHoursResponseDto>> => {
    const response = await api.get<PaginatedResponse<SpecialOpeningHoursResponseDto>>(
      '/opening-hours',
      { params }
    );
    return response.data;
  },

  // Get special opening hours by ID
  getSpecialOpeningHoursById: async (
    id: number
  ): Promise<SpecialOpeningHoursResponseDto> => {
    const response = await api.get<SpecialOpeningHoursResponseDto>(
      `/opening-hours/${id}`
    );
    return response.data;
  },

  // Create special opening hours
  createSpecialOpeningHours: async (
    data: SpecialOpeningHoursRequestDto
  ): Promise<SpecialOpeningHoursResponseDto> => {
    const response = await api.post<SpecialOpeningHoursResponseDto>(
      '/opening-hours',
      data
    );
    return response.data;
  },

  // Update special opening hours
  updateSpecialOpeningHours: async (
    id: number,
    data: Partial<SpecialOpeningHoursRequestDto>
  ): Promise<SpecialOpeningHoursResponseDto> => {
    const response = await api.put<SpecialOpeningHoursResponseDto>(
      `/opening-hours/${id}`,
      data
    );
    return response.data;
  },

  // Delete special opening hours
  deleteSpecialOpeningHours: async (id: number): Promise<void> => {
    await api.delete(`/opening-hours/${id}`);
  },

  // Get special opening hours by location
  getSpecialOpeningHoursByLocation: async (
    locationId: number
  ): Promise<SpecialOpeningHoursResponseDto[]> => {
    const response = await api.get<SpecialOpeningHoursResponseDto[]>(
      `/opening-hours/by-location/${locationId}`
    );
    return response.data;
  },

  // Get special opening hours by location and month
  getSpecialOpeningHoursByLocationAndMonth: async (
    locationId: number,
    month: string // Format: yyyy-MM
  ): Promise<SpecialOpeningHoursResponseDto[]> => {
    const response = await api.get<SpecialOpeningHoursResponseDto[]>(
      `/opening-hours/month`,
      { params: { locationId, month } }
    );
    return response.data;
  },
};
