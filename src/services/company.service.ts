import { api } from './api';
import type {
  CompanyResponseDto,
  CompanyRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const companyService = {
  // Get paginated list of companies
  getCompanies: async (params?: {
    name?: string;
    country?: string;
    email?: string;
    taxId?: string;
    isActive?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<CompanyResponseDto>> => {
    const response = await api.get<PaginatedResponse<CompanyResponseDto>>(
      '/companies',
      { params }
    );
    return response.data;
  },

  // Get company by ID
  getCompanyById: async (id: number): Promise<CompanyResponseDto> => {
    const response = await api.get<CompanyResponseDto>(`/companies/${id}`);
    return response.data;
  },

  // Create company
  createCompany: async (
    data: CompanyRequestDto
  ): Promise<CompanyResponseDto> => {
    const response = await api.post<CompanyResponseDto>('/companies', data);
    return response.data;
  },

  // Update company
  updateCompany: async (
    id: number,
    data: Partial<CompanyRequestDto>
  ): Promise<CompanyResponseDto> => {
    const response = await api.put<CompanyResponseDto>(
      `/companies/${id}`,
      data
    );
    return response.data;
  },

  // Activate company
  activateCompany: async (id: number): Promise<CompanyResponseDto> => {
    const response = await api.patch<CompanyResponseDto>(
      `/companies/${id}/activate`
    );
    return response.data;
  },

  // Deactivate company
  deactivateCompany: async (id: number): Promise<CompanyResponseDto> => {
    const response = await api.patch<CompanyResponseDto>(
      `/companies/${id}/deactivate`
    );
    return response.data;
  },

  // Delete company
  deleteCompany: async (id: number): Promise<void> => {
    await api.delete(`/companies/${id}`);
  },

  // Get company employees
  getCompanyEmployees: async (id: number): Promise<any[]> => {
    const response = await api.get<any[]>(`/companies/${id}/employees`);
    return response.data;
  },

  // Get company locations
  getCompanyLocations: async (id: number): Promise<any[]> => {
    const response = await api.get<any[]>(`/companies/${id}/locations`);
    return response.data;
  },
};
