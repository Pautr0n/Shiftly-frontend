import { useState } from 'react';
import axios from 'axios';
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
import { shiftTemplateService } from '../../../services/shiftTemplate.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { formatDate } from '@/utils/date.utils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';
import type {
  ShiftInstanceResponseDto,
  ShiftInstanceRequestDto,
  GenerateRangeRequestDto,
} from '../../../types/api.types';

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

const shiftSchema = z.object({
  locationId: z.number().min(1, 'Location is required'),
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  requiredEmployees: z.number().min(1, 'Required employees must be at least 1'),
  idealEmployees: z.number().optional(),
  notes: z.string().optional(),
  shiftTemplateId: z.number().optional(),
});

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

type ShiftFormData = z.infer<typeof shiftSchema>;
type RangeFormData = z.infer<typeof rangeSchema>;

interface ShiftFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: ShiftInstanceResponseDto;
}

type CreateMode = 'single' | 'range';

export function ShiftFormModal({ isOpen, onClose, shift }: ShiftFormModalProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;
  const [createMode, setCreateMode] = useState<CreateMode>('single');
  const [replaceConfirm, setReplaceConfirm] = useState<{
    payload: RangeFormData;
    existingDates: string[];
  } | null>(null);

  const { data: locations } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId,
  });

  // Fetch shift templates
  const { data: templates } = useQuery({
    queryKey: ['shift-templates', companyId],
    queryFn: () =>
      shiftTemplateService.getShiftTemplates({
        isActive: true,
        size: 1000,
      }),
    enabled: !!companyId,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    reset,
  } = useForm<ShiftFormData>({
    resolver: zodResolver(shiftSchema),
    defaultValues: shift
      ? {
          locationId: shift.locationId,
          date: shift.date.split('T')[0],
          startTime: shift.startTime,
          endTime: shift.endTime,
          requiredEmployees: shift.requiredEmployees,
          idealEmployees: shift.idealEmployees,
          notes: shift.notes || '',
          shiftTemplateId: shift.shiftTemplateId || undefined,
        }
      : {
          locationId: 0,
          date: new Date().toISOString().split('T')[0],
          startTime: '09:00',
          endTime: '17:00',
          requiredEmployees: 1,
          idealEmployees: undefined,
          notes: '',
          shiftTemplateId: undefined,
        },
  });

  const selectedTemplateId = watch('shiftTemplateId');

  // When a template is selected, populate fields
  const selectedTemplate = templates?.content.find(
    (t) => t.id === selectedTemplateId
  );

  const createMutation = useMutation({
    mutationFn: (data: ShiftInstanceRequestDto) =>
      shiftService.createShiftInstance(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Shift created successfully');
      onClose();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create shift'));
    },
  });

  const rangeForm = useForm<RangeFormData>({
    resolver: zodResolver(rangeSchema),
    defaultValues: {
      locationId: 0,
      startDate: '',
      endDate: '',
    },
  });

  const generateRangeMutation = useMutation({
    mutationFn: (data: GenerateRangeRequestDto) =>
      shiftService.generateAndScheduleRange(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      setReplaceConfirm(null);
      toast.success(
        data.count === 0
          ? 'No shifts created (all days blacked out or closed)'
          : `Created and scheduled ${data.count} shift${data.count === 1 ? '' : 's'}`
      );
      handleClose();
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const existingDates = (error.response?.data as { existingDates?: string[] })?.existingDates ?? [];
        const payload = rangeForm.getValues();
        setReplaceConfirm({ payload, existingDates });
        return;
      }
      toast.error(getApiErrorMessage(error, 'Failed to create and schedule shifts'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: Partial<ShiftInstanceRequestDto>;
    }) => shiftService.updateShiftInstance(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Shift updated successfully');
      onClose();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update shift'));
    },
  });

  const onSubmit = (data: ShiftFormData) => {
    const payload: ShiftInstanceRequestDto = {
      locationId: data.locationId,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      requiredEmployees: data.requiredEmployees,
      idealEmployees: data.idealEmployees,
      notes: data.notes || undefined,
      shiftTemplateId: data.shiftTemplateId || undefined,
    };

    if (shift?.id) {
      updateMutation.mutate({ id: shift.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  // Reset form when modal closes
  const handleClose = () => {
    reset();
    setCreateMode('single');
    rangeForm.reset({ locationId: 0, startDate: '', endDate: '' });
    onClose();
  };

  const onRangeSubmit = (data: RangeFormData) => {
    generateRangeMutation.mutate({
      locationId: data.locationId,
      startDate: data.startDate,
      endDate: data.endDate,
      replaceExisting: false,
    });
  };

  const onConfirmReplace = () => {
    if (!replaceConfirm) return;
    generateRangeMutation.mutate({
      locationId: replaceConfirm.payload.locationId,
      startDate: replaceConfirm.payload.startDate,
      endDate: replaceConfirm.payload.endDate,
      replaceExisting: true,
    });
  };

  const showTabs = !shift;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={shift ? 'Edit Shift' : 'Create Shift'}
      closeOnBackdropClick={false}
      size="lg"
    >
      {showTabs && (
        <div className="flex gap-2 mb-4 border-b border-gray-200 pb-2">
          <button
            type="button"
            onClick={() => setCreateMode('single')}
            className={`px-3 py-1.5 rounded text-sm font-medium ${
              createMode === 'single'
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Single date
          </button>
          <button
            type="button"
            onClick={() => setCreateMode('range')}
            className={`px-3 py-1.5 rounded text-sm font-medium ${
              createMode === 'range'
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Date range
          </button>
        </div>
      )}

      {createMode === 'range' && showTabs ? (
        <form
          onSubmit={rangeForm.handleSubmit(onRangeSubmit)}
          className="space-y-4"
        >
          <Select
            label="Location *"
            options={[
              { value: 0, label: 'Select location' },
              ...(locations?.map((l) => ({ value: l.id, label: l.name })) ||
                []),
            ]}
            {...rangeForm.register('locationId', { valueAsNumber: true })}
            error={rangeForm.formState.errors.locationId?.message}
          />
          <Input
            label="Start date (Monday) *"
            type="date"
            {...rangeForm.register('startDate')}
            error={rangeForm.formState.errors.startDate?.message}
          />
          <Input
            label="End date (Sunday) *"
            type="date"
            {...rangeForm.register('endDate')}
            error={rangeForm.formState.errors.endDate?.message}
          />
          <p className="text-sm text-gray-500">
            Full weeks only (Monday–Sunday). Max 8 weeks. Shifts are created and
            employees assigned in one step.
          </p>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={generateRangeMutation.isPending}
            >
              Create and schedule shifts
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Select
          label="Shift Template (Optional)"
          options={[
            { value: 0, label: 'None - Manual Entry' },
            ...(templates?.content.map((t) => ({
              value: t.id,
              label: `${t.locationName} - ${t.startTime} to ${t.endTime}`,
            })) || []),
          ]}
          {...register('shiftTemplateId', {
            valueAsNumber: true,
            onChange: (e) => {
              const templateId = Number(e.target.value);
              if (templateId && selectedTemplate) {
                // Auto-fill from template
                reset({
                  ...watch(),
                  locationId: selectedTemplate.locationId,
                  startTime: selectedTemplate.startTime,
                  endTime: selectedTemplate.endTime,
                  requiredEmployees: selectedTemplate.requiredEmployees,
                  idealEmployees: selectedTemplate.idealEmployees,
                  shiftTemplateId: templateId,
                });
              }
            },
          })}
        />

        <Select
          label="Location *"
          options={locations?.map((l) => ({ value: l.id, label: l.name })) || []}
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
            label="Start Time *"
            type="time"
            {...register('startTime')}
            error={errors.startTime?.message}
          />

          <Input
            label="End Time *"
            type="time"
            {...register('endTime')}
            error={errors.endTime?.message}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Required Employees *"
            type="number"
            min="1"
            {...register('requiredEmployees', { valueAsNumber: true })}
            error={errors.requiredEmployees?.message}
          />

          <Input
            label="Ideal Employees"
            type="number"
            min="1"
            {...register('idealEmployees', { valueAsNumber: true })}
            error={errors.idealEmployees?.message}
          />
        </div>

        {/* Requirements breakdown (when editing) */}
        {shift && ((shift.positionRequirementStatus?.length ?? 0) > 0 || (shift.languageRequirementStatus?.length ?? 0) > 0) && (
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-sm font-medium text-gray-800 mb-2">Current requirements</h3>
            <div className="space-y-3 text-sm">
              {shift.positionRequirementStatus && shift.positionRequirementStatus.length > 0 && (
                <div>
                  <div className="font-medium text-gray-700 mb-1">Positions</div>
                  <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                    {shift.positionRequirementStatus.map((p) => (
                      <li key={p.positionId}>
                        {p.positionName}: {p.assignedCount}/{p.requiredCount}
                        {p.idealCount != null ? ` (ideal ${p.idealCount})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {shift.languageRequirementStatus && shift.languageRequirementStatus.length > 0 && (
                <div>
                  <div className="font-medium text-gray-700 mb-1">Languages</div>
                  <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                    {shift.languageRequirementStatus.map((l) => (
                      <li key={l.languageId}>
                        {l.languageName}: {l.assignedCount}/{l.requiredCount}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        <Input
          label="Notes"
          {...register('notes')}
          error={errors.notes?.message}
          placeholder="Optional notes for this shift"
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {shift ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
      )}

      <ConfirmDialog
        isOpen={replaceConfirm !== null}
        onClose={() => setReplaceConfirm(null)}
        onConfirm={onConfirmReplace}
        title="Replace existing shifts?"
        message={
          replaceConfirm ? (
            <>
              <p className="mb-2">
                The following dates already have shifts. They will be replaced
                by the new ones:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-700 mb-2">
                {replaceConfirm.existingDates.slice(0, 10).map((d) => (
                  <li key={d}>{formatDate(d)}</li>
                ))}
                {replaceConfirm.existingDates.length > 10 && (
                  <li>… and {replaceConfirm.existingDates.length - 10} more</li>
                )}
              </ul>
              <p>Do you want to continue?</p>
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Continue"
        cancelLabel="Cancel"
        variant="default"
        isLoading={generateRangeMutation.isPending}
      />
    </Modal>
  );
}
