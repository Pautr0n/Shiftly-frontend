import { api } from './api';
import type { PositionDto } from '../types/api.types';

export const positionService = {
  // Get positions by company
  getPositionsByCompany: async (
    companyId: number
  ): Promise<PositionDto[]> => {
    const response = await api.get<PositionDto[]>(
      `/positions/company/${companyId}`
    );
    return response.data;
  },

  // Get position by ID
  getPositionById: async (id: number): Promise<PositionDto> => {
    const response = await api.get<PositionDto>(`/positions/${id}`);
    return response.data;
  },

  // Create position
  createPosition: async (
    name: string,
    companyId: number
  ): Promise<PositionDto> => {
    const response = await api.post<PositionDto>('/positions', null, {
      params: { name, companyId },
    });
    return response.data;
  },

  // Update position
  updatePosition: async (
    id: number,
    name: string
  ): Promise<PositionDto> => {
    const response = await api.put<PositionDto>(`/positions/${id}`, null, {
      params: { name },
    });
    return response.data;
  },

  // Delete position
  deletePosition: async (id: number): Promise<void> => {
    await api.delete(`/positions/${id}`);
  },
};
