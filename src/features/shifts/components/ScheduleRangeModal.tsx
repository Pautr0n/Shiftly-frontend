import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Modal } from '../../../components/ui/Modal';
import { shiftService } from '../../../services/shift.service';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';

const MONDAY = 1;
const SUNDAY = 0;
const MAX_RANGE_DAYS = 56;

function isMonday(isoDate: string): boolean {
  const d = new Date(isoDate + 'T12:00:00');
  return d.getDay() === MONDAY;
}

function isSunday(isoDate: string): boolean {
  const d = new Date(isoDate + 'T12:00:00');
  return d.getDay() === SUNDAY;
}

function daysBetween(start: string, end: string): number {
  const a = new Date(start + 'T12:00:00').getTime();
  const b = new Date(end + 'T12:00:00').getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000)) + 1;
}

const rangeSchema = z
  .object({
    locationId: z.number().min(1, 'Location is required'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
  })
  .refine((data) => isMonday(data.startDate), {
    message: 'Start date must be a Monday',
    path: ['startDate'],
  })
  .refine((data) => isSunday(data.endDate), {
    message: 'End date must be a Sunday',
    path: ['endDate'],
  })
  .refine(
    (data) => {
      const days = daysBetween(data.startDate, data.endDate);
      return days >= 1 && days <= MAX_RANGE_DAYS;
    },
    { message: 'Range must not exceed 8 weeks', path: ['endDate'] }
  )
  .refine(
    (data) => data.endDate >= data.startDate,
    { message: 'End date must be on or after start date', path: ['endDate'] }
  );

type RangeFormData = z.infer<typeof rangeSchema>;

interface ScheduleRangeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ScheduleRangeModal({ isOpen, onClose }: ScheduleRangeModalProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

  const { data: locations } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId && isOpen,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RangeFormData>({
    resolver: zodResolver(rangeSchema),
    defaultValues: { locationId: 0, startDate: '', endDate: '' },
  });

  const scheduleMutation = useMutation({
    mutationFn: (data: RangeFormData) =>
      shiftService.scheduleRange({
        locationId: data.locationId,
        startDate: data.startDate,
        endDate: data.endDate,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Schedule range completed');
      handleClose();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to schedule range'));
    },
  });

  const handleClose = () => {
    reset({ locationId: 0, startDate: '', endDate: '' });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Schedule range"
      closeOnBackdropClick={false}
      size="md"
    >
      <form
        onSubmit={handleSubmit((data) => scheduleMutation.mutate(data))}
        className="space-y-4"
      >
        <Select
          label="Location *"
          options={[
            { value: 0, label: 'Select location' },
            ...(locations?.map((l) => ({ value: l.id, label: l.name })) || []),
          ]}
          {...register('locationId', { valueAsNumber: true })}
          error={errors.locationId?.message}
        />
        <Input
          label="Start date (Monday) *"
          type="date"
          {...register('startDate')}
          error={errors.startDate?.message}
        />
        <Input
          label="End date (Sunday) *"
          type="date"
          {...register('endDate')}
          error={errors.endDate?.message}
        />
        <p className="text-sm text-gray-500">
          Full weeks only (Monday–Sunday). Max 8 weeks. Days with no shifts or no
          candidates are skipped.
        </p>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={scheduleMutation.isPending}>
            Schedule range
          </Button>
        </div>
      </form>
    </Modal>
  );
}
