import { useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { locationService } from '../../../services/location.service';
import { companyService } from '../../../services/company.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type { LocationResponseDto, LocationRequestDto } from '../../../types/api.types';

const DAYS_OF_WEEK = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;

const locationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().min(1, 'Address is required'),
  companyId: z.number().min(1, 'Company is required'),
  openDaysOfWeek: z.array(z.enum(DAYS_OF_WEEK)).optional(),
  firstDayOfWeek: z.enum(DAYS_OF_WEEK).optional().or(z.literal('')),
});

type LocationFormData = z.infer<typeof locationSchema>;

interface LocationFormProps {
  location?: LocationResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
  formId?: string;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export function LocationForm({ location, onSuccess, onCancel: _onCancel, formId = 'location-form', onSubmittingChange }: LocationFormProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const userCompanyId = session?.companyId;

  // For SUPERADMIN, fetch all companies; for others, use their company
  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: () => companyService.getCompanies({ isActive: true, size: 1000 }),
    enabled: session?.role === 'SUPERADMIN',
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: location
      ? {
          name: location.name,
          address: location.address,
          companyId: location.companyId,
          openDaysOfWeek: (location.openDaysOfWeek ?? []) as LocationFormData['openDaysOfWeek'],
          firstDayOfWeek: (location.firstDayOfWeek || '') as LocationFormData['firstDayOfWeek'],
        }
      : {
          name: '',
          address: '',
          companyId: userCompanyId || 0,
          openDaysOfWeek: [] as LocationFormData['openDaysOfWeek'],
          firstDayOfWeek: '' as LocationFormData['firstDayOfWeek'],
        },
  });

  const selectedOpenDays = watch('openDaysOfWeek') ?? [];

  const createMutation = useMutation({
    mutationFn: (data: LocationRequestDto) => locationService.createLocation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      toast.success('Location created successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create location'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<LocationRequestDto> }) =>
      locationService.updateLocation(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      toast.success('Location updated successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update location'));
    },
  });

  const onSubmit = (data: LocationFormData) => {
    const payload: LocationRequestDto = {
      name: data.name,
      address: data.address,
      companyId: data.companyId,
      openDaysOfWeek: data.openDaysOfWeek?.length ? data.openDaysOfWeek : undefined,
      firstDayOfWeek: data.firstDayOfWeek || undefined,
    };

    if (location?.id) {
      updateMutation.mutate({ id: location.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  // For non-SUPERADMIN users, they can only create locations for their company
  const companyOptions =
    session?.role === 'SUPERADMIN' && companies
      ? companies.content.map((c) => ({ value: c.id, label: c.name }))
      : userCompanyId
      ? [{ value: userCompanyId, label: 'Your Company' }]
      : [];

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit as SubmitHandler<LocationFormData>)} className="flex flex-col gap-5">
      {session?.role === 'SUPERADMIN' && (
        <Select
          label="Company *"
          options={companyOptions}
          {...register('companyId', { valueAsNumber: true })}
          error={errors.companyId?.message}
          disabled={!companies}
        />
      )}

      <Input
        label="Name *"
        {...register('name')}
        error={errors.name?.message}
      />

      <Input
        label="Address *"
        {...register('address')}
        error={errors.address?.message}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Days open
        </label>
        <div className="flex flex-wrap gap-3">
          {DAYS_OF_WEEK.map((day) => (
            <label key={day} className="flex items-center">
              <input
                type="checkbox"
                checked={selectedOpenDays.includes(day)}
                onChange={(e) => {
                  const current = [...selectedOpenDays];
                  if (e.target.checked) {
                    setValue('openDaysOfWeek', [...current, day].sort());
                  } else {
                    setValue(
                      'openDaysOfWeek',
                      current.filter((d) => d !== day)
                    );
                  }
                }}
                className="mr-2 rounded border-gray-300 text-accent focus:ring-accent"
              />
              <span className="text-sm capitalize">{day.toLowerCase().slice(0, 3)}</span>
            </label>
          ))}
        </div>
      </div>

      <Select
        label="First day of week"
        options={[
          { value: '', label: 'Default' },
          ...DAYS_OF_WEEK.map((d) => ({
            value: d,
            label: d.charAt(0) + d.slice(1).toLowerCase(),
          })),
        ]}
        {...register('firstDayOfWeek')}
      />
    </form>
  );
}
