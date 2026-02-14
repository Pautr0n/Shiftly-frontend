import { api } from './api';
import type {
  EmployeeResponseDto,
  EmployeeRequestDto,
  EmployeePreferencesResponseDto,
  EmployeePreferencesRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const employeeService = {
  // Get paginated list of employees
  getEmployees: async (params?: {
    companyId?: number;
    locationId?: number;
    name?: string;
    position?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<EmployeeResponseDto>> => {
    const response = await api.get<PaginatedResponse<EmployeeResponseDto>>(
      '/employees',
      { params }
    );
    return response.data;
  },

  // Get employee by ID
  getEmployeeById: async (id: number): Promise<EmployeeResponseDto> => {
    const response = await api.get<EmployeeResponseDto>(`/employees/${id}`);
    return response.data;
  },

  // Create employee
  createEmployee: async (
    data: EmployeeRequestDto
  ): Promise<EmployeeResponseDto> => {
    const response = await api.post<EmployeeResponseDto>('/employees', data);
    return response.data;
  },

  // Update employee
  updateEmployee: async (
    id: number,
    data: Partial<EmployeeRequestDto>
  ): Promise<EmployeeResponseDto> => {
    const response = await api.put<EmployeeResponseDto>(
      `/employees/${id}`,
      data
    );
    return response.data;
  },

  // Delete employee
  deleteEmployee: async (
    id: number,
    hardDelete = false
  ): Promise<void> => {
    await api.delete(`/employees/${id}`, {
      params: { hardDelete },
    });
  },

  getPreferences: async (id: number): Promise<EmployeePreferencesResponseDto> => {
    const response = await api.get<EmployeePreferencesResponseDto>(`/employees/${id}/preferences`);
    return response.data;
  },

  updatePreferences: async (id: number, data: EmployeePreferencesRequestDto) => {
    const response = await api.put(`/employees/${id}/preferences`, data);
    return response.data;
  },
};
