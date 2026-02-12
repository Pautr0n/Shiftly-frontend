import { api } from './api';
import type {
  LanguageResponseDto,
  LanguageRequestDto,
} from '../types/api.types';

export const languageService = {
  // Get all languages
  getAllLanguages: async (): Promise<LanguageResponseDto[]> => {
    const response = await api.get<LanguageResponseDto[]>('/languages');
    return response.data;
  },

  // Get language by ID
  getLanguageById: async (id: number): Promise<LanguageResponseDto> => {
    const response = await api.get<LanguageResponseDto>(`/languages/${id}`);
    return response.data;
  },

  // Create language
  createLanguage: async (
    data: LanguageRequestDto
  ): Promise<LanguageResponseDto> => {
    const response = await api.post<LanguageResponseDto>('/languages', data);
    return response.data;
  },

  // Update language
  updateLanguage: async (
    id: number,
    data: Partial<LanguageRequestDto>
  ): Promise<LanguageResponseDto> => {
    const response = await api.put<LanguageResponseDto>(
      `/languages/${id}`,
      data
    );
    return response.data;
  },

  // Delete language
  deleteLanguage: async (id: number): Promise<void> => {
    await api.delete(`/languages/${id}`);
  },
};
