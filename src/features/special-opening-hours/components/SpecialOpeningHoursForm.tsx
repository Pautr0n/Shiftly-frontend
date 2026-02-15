import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { specialOpeningHoursService } from '../../../services/specialOpeningHours.service';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type {
  SpecialOpeningHoursResponseDto,
  SpecialOpeningHoursRequestDto,
} from '../../../types/api.types';

const specialOpeningHoursSchema = z.object({
  locationId: z.number().min(1, 'Location is required'),
  date: z.string().min(1, 'Date is required'),
  openingTime: z.string().min(1, 'Opening time is required'),
  closingTime: z.string().min(1, 'Closing time is required'),
  reason: z.string().min(1, 'Reason is required'),
  colorCode: z.string().optional(),
  appliesToCompany: z.boolean(),
});

type SpecialOpeningHoursFormData = z.infer<typeof specialOpeningHoursSchema>;

interface SpecialOpeningHoursFormProps {
  specialOpeningHours?: SpecialOpeningHoursResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

export function SpecialOpeningHoursForm({
  specialOpeningHours,
  onSuccess,
  onCancel,
}: SpecialOpeningHoursFormProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

  // Fetch locations
  const { data: locations } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SpecialOpeningHoursFormData>({
    resolver: zodResolver(specialOpeningHoursSchema),
    defaultValues: specialOpeningHours
      ? {
          locationId: specialOpeningHours.locationId,
          date: specialOpeningHours.date.split('T')[0], // Extract date part from ISO string
          openingTime: specialOpeningHours.openingTime,
          closingTime: specialOpeningHours.closingTime,
          reason: specialOpeningHours.reason,
          colorCode: specialOpeningHours.colorCode || '',
          appliesToCompany: specialOpeningHours.appliesToCompany,
        }
      : {
          locationId: 0,
          date: new Date().toISOString().split('T')[0],
          openingTime: '09:00',
          closingTime: '17:00',
          reason: '',
          colorCode: '',
          appliesToCompany: false,
        },
  });

  const createMutation = useMutation({
    mutationFn: (data: SpecialOpeningHoursRequestDto) =>
      specialOpeningHoursService.createSpecialOpeningHours(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['special-opening-hours'] });
      toast.success('Special opening hours created successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(
        getApiErrorMessage(error, 'Failed to create special opening hours')
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: Partial<SpecialOpeningHoursRequestDto>;
    }) => specialOpeningHoursService.updateSpecialOpeningHours(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['special-opening-hours'] });
      toast.success('Special opening hours updated successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(
        getApiErrorMessage(error, 'Failed to update special opening hours')
      );
    },
  });

  const onSubmit = (data: SpecialOpeningHoursFormData) => {
    const payload: SpecialOpeningHoursRequestDto = {
      locationId: data.locationId,
      date: data.date,
      openingTime: data.openingTime,
      closingTime: data.closingTime,
      reason: data.reason,
      colorCode: data.colorCode || undefined,
      appliesToCompany: data.appliesToCompany,
    };

    if (specialOpeningHours?.id) {
      updateMutation.mutate({ id: specialOpeningHours.id, data: payload });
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

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Select
        label="Location *"
        options={
          locations?.map((l) => ({ value: l.id, label: l.name })) || []
        }
        {...register('locationId', { valueAsNumber: true })}
        error={errors.locationId?.message}
      />

      <Input
        label="Date *"
        type="date"
        {...register('date')}
        error={errors.date?.message}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Opening Time *"
          type="time"
          {...register('openingTime')}
          error={errors.openingTime?.message}
        />

        <Input
          label="Closing Time *"
          type="time"
          {...register('closingTime')}
          error={errors.closingTime?.message}
        />
      </div>

      <Input
        label="Reason *"
        placeholder="e.g., Extended hours for holiday, Special event"
        {...register('reason')}
        error={errors.reason?.message}
      />

      <Input
        label="Color Code"
        type="color"
        {...register('colorCode')}
        error={errors.colorCode?.message}
        className="h-12"
      />

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="appliesToCompany"
          {...register('appliesToCompany')}
          className="w-4 h-4 text-accent border-gray-300 rounded focus:ring-accent"
        />
        <label htmlFor="appliesToCompany" className="text-sm text-gray-700">
          Apply to all locations in company
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {specialOpeningHours ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
