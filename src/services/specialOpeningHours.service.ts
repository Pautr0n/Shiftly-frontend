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
    startDate?: string;
    endDate?: string;
    appliesToCompany?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<SpecialOpeningHoursResponseDto>> => {
    const response = await api.get<PaginatedResponse<SpecialOpeningHoursResponseDto>>(
      '/special-opening-hours',
      { params }
    );
    return response.data;
  },

  // Get special opening hours by ID
  getSpecialOpeningHoursById: async (
    id: number
  ): Promise<SpecialOpeningHoursResponseDto> => {
    const response = await api.get<SpecialOpeningHoursResponseDto>(
      `/special-opening-hours/${id}`
    );
    return response.data;
  },

  // Create special opening hours
  createSpecialOpeningHours: async (
    data: SpecialOpeningHoursRequestDto
  ): Promise<SpecialOpeningHoursResponseDto> => {
    const response = await api.post<SpecialOpeningHoursResponseDto>(
      '/special-opening-hours',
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
      `/special-opening-hours/${id}`,
      data
    );
    return response.data;
  },

  // Delete special opening hours
  deleteSpecialOpeningHours: async (id: number): Promise<void> => {
    await api.delete(`/special-opening-hours/${id}`);
  },
};
