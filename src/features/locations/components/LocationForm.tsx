import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { locationService } from '../../../services/location.service';
import { companyService } from '../../../services/company.service';
import { useSession } from '../../auth/hooks/useSession';
import toast from 'react-hot-toast';
import type { LocationResponseDto, LocationRequestDto } from '../../../types/api.types';

const locationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().min(1, 'Address is required'),
  companyId: z.number().min(1, 'Company is required'),
});

type LocationFormData = z.infer<typeof locationSchema>;

interface LocationFormProps {
  location?: LocationResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
  formId?: string;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export function LocationForm({ location, onSuccess, onCancel, formId = 'location-form', onSubmittingChange }: LocationFormProps) {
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
    formState: { errors, isSubmitting },
  } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: location
      ? {
          name: location.name,
          address: location.address,
          companyId: location.companyId,
        }
      : {
          name: '',
          address: '',
          companyId: userCompanyId || 0,
        },
  });

  const createMutation = useMutation({
    mutationFn: (data: LocationRequestDto) => locationService.createLocation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      toast.success('Location created successfully');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create location');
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
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update location');
    },
  });

  const onSubmit = (data: LocationFormData) => {
    const payload: LocationRequestDto = {
      name: data.name,
      address: data.address,
      companyId: data.companyId,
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
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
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
    </form>
  );
}
