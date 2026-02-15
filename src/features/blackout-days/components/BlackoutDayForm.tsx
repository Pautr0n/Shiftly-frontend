import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { blackoutDayService } from '../../../services/blackoutDay.service';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type {
  BlackoutDayResponseDto,
  BlackoutDayRequestDto,
} from '../../../types/api.types';

const blackoutDaySchema = z.object({
  locationId: z.number().min(1, 'Location is required'),
  date: z.string().min(1, 'Date is required'),
  reason: z.string().min(1, 'Reason is required'),
  appliesToCompany: z.boolean(),
});

type BlackoutDayFormData = z.infer<typeof blackoutDaySchema>;

interface BlackoutDayFormProps {
  blackoutDay?: BlackoutDayResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

export function BlackoutDayForm({
  blackoutDay,
  onSuccess,
  onCancel,
}: BlackoutDayFormProps) {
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
  } = useForm<BlackoutDayFormData>({
    resolver: zodResolver(blackoutDaySchema),
    defaultValues: blackoutDay
      ? {
          locationId: blackoutDay.locationId,
          date: blackoutDay.date.split('T')[0], // Extract date part from ISO string
          reason: blackoutDay.reason,
          appliesToCompany: blackoutDay.appliesToCompany,
        }
      : {
          locationId: 0,
          date: new Date().toISOString().split('T')[0],
          reason: '',
          appliesToCompany: false,
        },
  });

  const createMutation = useMutation({
    mutationFn: (data: BlackoutDayRequestDto) =>
      blackoutDayService.createBlackoutDay(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blackout-days'] });
      toast.success('Blackout day created successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create blackout day'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: Partial<BlackoutDayRequestDto>;
    }) => blackoutDayService.updateBlackoutDay(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blackout-days'] });
      toast.success('Blackout day updated successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update blackout day'));
    },
  });

  const onSubmit = (data: BlackoutDayFormData) => {
    const payload: BlackoutDayRequestDto = {
      locationId: data.locationId,
      date: data.date,
      reason: data.reason,
      appliesToCompany: data.appliesToCompany,
    };

    if (blackoutDay?.id) {
      updateMutation.mutate({ id: blackoutDay.id, data: payload });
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

      <Input
        label="Reason *"
        placeholder="e.g., Holiday, Maintenance, Special Event"
        {...register('reason')}
        error={errors.reason?.message}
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
          {blackoutDay ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
