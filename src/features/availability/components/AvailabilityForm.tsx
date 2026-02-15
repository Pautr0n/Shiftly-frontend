import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { availabilityService } from '../../../services/availability.service';
import { employeeService } from '../../../services/employee.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type {
  AvailabilityResponseDto,
  AvailabilityRequestDto,
  AvailabilityType,
} from '../../../types/api.types';

const availabilitySchema = z.object({
  employeeId: z.number().min(1, 'Employee is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  type: z.enum([
    'AVAILABLE',
    'VACATION',
    'SICK_LEAVE',
    'PERSONAL_LEAVE',
    'UNJUSTIFIED_ABSENCE',
    'UNAVAILABLE',
  ]),
});

type AvailabilityFormData = z.infer<typeof availabilitySchema>;

interface AvailabilityFormProps {
  availability?: AvailabilityResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

const availabilityTypes: { value: AvailabilityType; label: string }[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'VACATION', label: 'Vacation' },
  { value: 'SICK_LEAVE', label: 'Sick Leave' },
  { value: 'PERSONAL_LEAVE', label: 'Personal Leave' },
  { value: 'UNJUSTIFIED_ABSENCE', label: 'Unjustified Absence' },
  { value: 'UNAVAILABLE', label: 'Unavailable' },
];

export function AvailabilityForm({
  availability,
  onSuccess,
  onCancel,
}: AvailabilityFormProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

  // Fetch employees
  const { data: employeesData } = useQuery({
    queryKey: ['employees', companyId],
    queryFn: () =>
      employeeService.getEmployees({
        companyId: companyId || undefined,
        page: 0,
        size: 1000,
      }),
    enabled: !!companyId,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AvailabilityFormData>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: availability
      ? {
          employeeId: availability.employeeId,
          startDate: availability.startDate.split('T')[0],
          endDate: availability.endDate.split('T')[0],
          type: availability.type,
        }
      : {
          employeeId: 0,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
          type: 'AVAILABLE',
        },
  });

  const createMutation = useMutation({
    mutationFn: (data: AvailabilityRequestDto) =>
      availabilityService.createAvailability(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      toast.success('Availability created successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create availability'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: Partial<AvailabilityRequestDto>;
    }) => availabilityService.updateAvailability(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      toast.success('Availability updated successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update availability'));
    },
  });

  const onSubmit = (data: AvailabilityFormData) => {
    const payload: AvailabilityRequestDto = {
      employeeId: data.employeeId,
      startDate: data.startDate,
      endDate: data.endDate,
      type: data.type,
    };

    if (availability?.id) {
      updateMutation.mutate({ id: availability.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  if (!companyId) {
    return (
      <div className="text-center py-8 text-gray-500">
        No company assigned. Please contact an administrator.
      </div>
    );
  }

  const employees = employeesData?.content || [];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Select
        label="Employee *"
        options={employees.map((e) => ({
          value: e.id,
          label: `${e.name} ${e.surname}`,
        }))}
        {...register('employeeId', { valueAsNumber: true })}
        error={errors.employeeId?.message}
      />

      <Input
        label="Start Date *"
        type="date"
        {...register('startDate')}
        error={errors.startDate?.message}
      />

      <Input
        label="End Date *"
        type="date"
        {...register('endDate')}
        error={errors.endDate?.message}
      />

      <Select
        label="Type *"
        options={availabilityTypes.map((t) => ({
          value: t.value,
          label: t.label,
        }))}
        {...register('type')}
        error={errors.type?.message}
      />

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {availability ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
