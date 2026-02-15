import { api } from './api';
import type {
  ShiftInstanceResponseDto,
  ShiftInstanceRequestDto,
  ShiftAssignmentResponseDto,
  ShiftAssignmentRequestDto,
  GenerateMonthRequestDto,
  GenerateRangeRequestDto,
  GenerateRangeResponseDto,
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
      '/shift-instances',
      { params }
    );
    return response.data;
  },

  // Get shift instance by ID
  getShiftInstanceById: async (id: number): Promise<ShiftInstanceResponseDto> => {
    const response = await api.get<ShiftInstanceResponseDto>(`/shift-instances/${id}`);
    return response.data;
  },

  // Create shift instance
  createShiftInstance: async (
    data: ShiftInstanceRequestDto
  ): Promise<ShiftInstanceResponseDto> => {
    const response = await api.post<ShiftInstanceResponseDto>('/shift-instances', data);
    return response.data;
  },

  // Update shift instance
  updateShiftInstance: async (
    id: number,
    data: Partial<ShiftInstanceRequestDto>
  ): Promise<ShiftInstanceResponseDto> => {
    const response = await api.put<ShiftInstanceResponseDto>(`/shift-instances/${id}`, data);
    return response.data;
  },

  // Delete shift instance
  deleteShiftInstance: async (id: number): Promise<void> => {
    await api.delete(`/shift-instances/${id}`);
  },

  deleteShiftInstancesBulk: async (ids: number[]): Promise<void> => {
    if (ids.length === 0) return;
    await api.delete('/shift-instances/bulk', { data: ids });
  },

  // Generate shifts for a month
  generateMonthShifts: async (
    data: GenerateMonthRequestDto
  ): Promise<ShiftInstanceResponseDto[]> => {
    const response = await api.post<ShiftInstanceResponseDto[]>(
      '/shift-instances/generate-month',
      data
    );
    return response.data;
  },

  generateRangeShifts: async (
    data: GenerateRangeRequestDto
  ): Promise<GenerateRangeResponseDto> => {
    const response = await api.post<GenerateRangeResponseDto>(
      '/shift-instances/generate-range',
      data
    );
    return response.data;
  },

  generateAndScheduleRange: async (
    data: GenerateRangeRequestDto
  ): Promise<GenerateRangeResponseDto> => {
    const response = await api.post<GenerateRangeResponseDto>(
      '/shift-instances/generate-and-schedule-range',
      data
    );
    return response.data;
  },

  // Schedule a day
  scheduleDay: async (data: ScheduleDayRequestDto): Promise<ShiftInstanceResponseDto[]> => {
    const response = await api.post<ShiftInstanceResponseDto[]>(
      '/shift-instances/schedule-day',
      data
    );
    return response.data;
  },

  scheduleRange: async (data: GenerateRangeRequestDto): Promise<void> => {
    await api.post('/shift-instances/schedule-range', data);
  },

  getShiftInstancesByLocationAndDate: async (
    locationId: number,
    date: string
  ): Promise<ShiftInstanceResponseDto[]> => {
    const response = await api.get<ShiftInstanceResponseDto[]>(
      `/shift-instances/by-location/${locationId}/date/${date}`
    );
    return response.data;
  },

  // Get shift instances by location and date range
  getShiftInstancesByLocationAndRange: async (
    locationId: number,
    startDate: string,
    endDate: string
  ): Promise<ShiftInstanceResponseDto[]> => {
    const response = await api.get<ShiftInstanceResponseDto[]>(
      `/shift-instances/by-location/${locationId}/range`,
      { params: { startDate, endDate } }
    );
    return response.data;
  },

  // Get shift assignments for a shift instance
  getShiftAssignments: async (
    shiftInstanceId: number
  ): Promise<ShiftAssignmentResponseDto[]> => {
    const response = await api.get<ShiftAssignmentResponseDto[]>(
      `/shift-assignments/shift-instance/${shiftInstanceId}`
    );
    return response.data;
  },

  // Get shift assignments by employee
  getShiftAssignmentsByEmployee: async (
    employeeId: number
  ): Promise<ShiftAssignmentResponseDto[]> => {
    const response = await api.get<ShiftAssignmentResponseDto[]>(
      `/shift-assignments/employee/${employeeId}`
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
