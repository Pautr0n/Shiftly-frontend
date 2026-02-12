import { api } from './api';
import type {
  ShiftTemplateResponseDto,
  ShiftTemplateRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const shiftTemplateService = {
  // Get paginated list of shift templates
  getShiftTemplates: async (params?: {
    locationId?: number;
    isActive?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<ShiftTemplateResponseDto>> => {
    const response = await api.get<PaginatedResponse<ShiftTemplateResponseDto>>(
      '/shift-templates',
      { params }
    );
    return response.data;
  },

  // Get shift template by ID
  getShiftTemplateById: async (id: number): Promise<ShiftTemplateResponseDto> => {
    const response = await api.get<ShiftTemplateResponseDto>(`/shift-templates/${id}`);
    return response.data;
  },

  // Create shift template
  createShiftTemplate: async (
    data: ShiftTemplateRequestDto
  ): Promise<ShiftTemplateResponseDto> => {
    const response = await api.post<ShiftTemplateResponseDto>('/shift-templates', data);
    return response.data;
  },

  // Update shift template
  updateShiftTemplate: async (
    id: number,
    data: Partial<ShiftTemplateRequestDto>
  ): Promise<ShiftTemplateResponseDto> => {
    const response = await api.put<ShiftTemplateResponseDto>(
      `/shift-templates/${id}`,
      data
    );
    return response.data;
  },

  // Activate shift template
  activateShiftTemplate: async (id: number): Promise<ShiftTemplateResponseDto> => {
    const response = await api.patch<ShiftTemplateResponseDto>(
      `/shift-templates/${id}/activate`
    );
    return response.data;
  },

  // Deactivate shift template
  deactivateShiftTemplate: async (id: number): Promise<ShiftTemplateResponseDto> => {
    const response = await api.patch<ShiftTemplateResponseDto>(
      `/shift-templates/${id}/deactivate`
    );
    return response.data;
  },

  // Delete shift template
  deleteShiftTemplate: async (id: number): Promise<void> => {
    await api.delete(`/shift-templates/${id}`);
  },
};
