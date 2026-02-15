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
import toast from 'react-hot-toast';
import type {
  ShiftInstanceResponseDto,
  ShiftInstanceRequestDto,
} from '../../../types/api.types';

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

type ShiftFormData = z.infer<typeof shiftSchema>;

interface ShiftFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: ShiftInstanceResponseDto;
}

export function ShiftFormModal({ isOpen, onClose, shift }: ShiftFormModalProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

  // Fetch locations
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
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={shift ? 'Edit Shift' : 'Create Shift'}
      closeOnBackdropClick={false}
      size="lg"
    >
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
    </Modal>
  );
}
