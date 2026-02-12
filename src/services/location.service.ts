import { api } from './api';
import type { LocationResponseDto, LocationRequestDto } from '../types/api.types';

export const locationService = {
  // Get locations by company
  getLocationsByCompany: async (
    companyId: number
  ): Promise<LocationResponseDto[]> => {
    const response = await api.get<LocationResponseDto[]>(
      `/locations/company/${companyId}`
    );
    return response.data;
  },

  // Get location by ID
  getLocationById: async (id: number): Promise<LocationResponseDto> => {
    const response = await api.get<LocationResponseDto>(`/locations/${id}`);
    return response.data;
  },

  // Create location
  createLocation: async (
    data: LocationRequestDto
  ): Promise<LocationResponseDto> => {
    const response = await api.post<LocationResponseDto>('/locations', data);
    return response.data;
  },

  // Update location
  updateLocation: async (
    id: number,
    data: Partial<LocationRequestDto>
  ): Promise<LocationResponseDto> => {
    const response = await api.put<LocationResponseDto>(
      `/locations/${id}`,
      data
    );
    return response.data;
  },

  // Delete location
  deleteLocation: async (id: number): Promise<void> => {
    await api.delete(`/locations/${id}`);
  },
};
