import { api } from './api';
import type {
  ShiftInstanceResponseDto,
  ShiftInstanceRequestDto,
  ShiftAssignmentResponseDto,
  ShiftAssignmentRequestDto,
  GenerateMonthRequestDto,
  ScheduleDayRequestDto,
  PaginatedResponse,
} from '../types/api.types';

export const shiftService = {
  // Get paginated list of shift instances
  getShiftInstances: async (params?: {
    locationId?: number;
    startDate?: string;
    endDate?: string;
    employeeId?: number;
    isComplete?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PaginatedResponse<ShiftInstanceResponseDto>> => {
    const response = await api.get<PaginatedResponse<ShiftInstanceResponseDto>>(
      '/shifts',
      { params }
    );
    return response.data;
  },

  // Get shift instance by ID
  getShiftInstanceById: async (id: number): Promise<ShiftInstanceResponseDto> => {
    const response = await api.get<ShiftInstanceResponseDto>(`/shifts/${id}`);
    return response.data;
  },

  // Create shift instance
  createShiftInstance: async (
    data: ShiftInstanceRequestDto
  ): Promise<ShiftInstanceResponseDto> => {
    const response = await api.post<ShiftInstanceResponseDto>('/shifts', data);
    return response.data;
  },

  // Update shift instance
  updateShiftInstance: async (
    id: number,
    data: Partial<ShiftInstanceRequestDto>
  ): Promise<ShiftInstanceResponseDto> => {
    const response = await api.put<ShiftInstanceResponseDto>(`/shifts/${id}`, data);
    return response.data;
  },

  // Delete shift instance
  deleteShiftInstance: async (id: number): Promise<void> => {
    await api.delete(`/shifts/${id}`);
  },

  // Generate shifts for a month
  generateMonthShifts: async (
    data: GenerateMonthRequestDto
  ): Promise<ShiftInstanceResponseDto[]> => {
    const response = await api.post<ShiftInstanceResponseDto[]>(
      '/shifts/generate-month',
      data
    );
    return response.data;
  },

  // Schedule a day
  scheduleDay: async (data: ScheduleDayRequestDto): Promise<ShiftInstanceResponseDto[]> => {
    const response = await api.post<ShiftInstanceResponseDto[]>(
      '/shifts/schedule-day',
      data
    );
    return response.data;
  },

  // Get shift assignments for a shift instance
  getShiftAssignments: async (
    shiftInstanceId: number
  ): Promise<ShiftAssignmentResponseDto[]> => {
    const response = await api.get<ShiftAssignmentResponseDto[]>(
      `/shifts/${shiftInstanceId}/assignments`
    );
    return response.data;
  },

  // Assign employee to shift
  assignEmployee: async (
    data: ShiftAssignmentRequestDto
  ): Promise<ShiftAssignmentResponseDto> => {
    const response = await api.post<ShiftAssignmentResponseDto>(
      '/shift-assignments',
      data
    );
    return response.data;
  },

  // Remove assignment
  removeAssignment: async (assignmentId: number): Promise<void> => {
    await api.delete(`/shift-assignments/${assignmentId}`);
  },

  // Confirm assignment
  confirmAssignment: async (assignmentId: number): Promise<ShiftAssignmentResponseDto> => {
    const response = await api.patch<ShiftAssignmentResponseDto>(
      `/shift-assignments/${assignmentId}/confirm`
    );
    return response.data;
  },
};
