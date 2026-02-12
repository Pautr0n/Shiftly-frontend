import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { shiftTemplateService } from '../../../services/shiftTemplate.service';
import { locationService } from '../../../services/location.service';
import { positionService } from '../../../services/position.service';
import { languageService } from '../../../services/language.service';
import { useSession } from '../../auth/hooks/useSession';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import type {
  ShiftTemplateResponseDto,
  ShiftTemplateRequestDto,
} from '../../../types/api.types';

const shiftTemplateSchema = z.object({
  locationId: z.number().min(1, 'Location is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  requiredEmployees: z.number().min(1, 'Required employees must be at least 1'),
  idealEmployees: z.number().optional(),
  description: z.string().optional(),
  requiredPositions: z
    .array(
      z.object({
        positionId: z.number().min(1, 'Position is required'),
        requiredCount: z.number().min(1, 'Required count must be at least 1'),
        idealCount: z.number().optional(),
      })
    )
    .optional(),
  requiredLanguageIds: z.array(z.number()).optional(),
});

type ShiftTemplateFormData = z.infer<typeof shiftTemplateSchema>;

interface ShiftTemplateFormProps {
  shiftTemplate?: ShiftTemplateResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ShiftTemplateForm({
  shiftTemplate,
  onSuccess,
  onCancel,
}: ShiftTemplateFormProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

  const [selectedLanguageIds, setSelectedLanguageIds] = useState<number[]>(
    shiftTemplate?.requiredLanguages.map((l) => l.id) || []
  );

  // Fetch locations
  const { data: locations } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId,
  });

  // Fetch positions
  const { data: positions } = useQuery({
    queryKey: ['positions', companyId],
    queryFn: () => positionService.getPositionsByCompany(companyId!),
    enabled: !!companyId,
  });

  // Fetch languages
  const { data: languages } = useQuery({
    queryKey: ['languages'],
    queryFn: () => languageService.getAllLanguages(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    control,
  } = useForm<ShiftTemplateFormData>({
    resolver: zodResolver(shiftTemplateSchema),
    defaultValues: shiftTemplate
      ? {
          locationId: shiftTemplate.locationId,
          startTime: shiftTemplate.startTime,
          endTime: shiftTemplate.endTime,
          requiredEmployees: shiftTemplate.requiredEmployees,
          idealEmployees: shiftTemplate.idealEmployees,
          description: shiftTemplate.description || '',
          requiredPositions:
            shiftTemplate.requiredPositions.map((p) => ({
              positionId: p.positionId,
              requiredCount: p.requiredCount,
              idealCount: p.idealCount,
            })) || [],
        }
      : {
          locationId: 0,
          startTime: '09:00',
          endTime: '17:00',
          requiredEmployees: 1,
          idealEmployees: undefined,
          description: '',
          requiredPositions: [],
        },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'requiredPositions',
  });

  const createMutation = useMutation({
    mutationFn: (data: ShiftTemplateRequestDto) =>
      shiftTemplateService.createShiftTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shift-templates'] });
      toast.success('Shift template created successfully');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create shift template');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: Partial<ShiftTemplateRequestDto>;
    }) => shiftTemplateService.updateShiftTemplate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shift-templates'] });
      toast.success('Shift template updated successfully');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update shift template');
    },
  });

  const onSubmit = (data: ShiftTemplateFormData) => {
    const payload: ShiftTemplateRequestDto = {
      locationId: data.locationId,
      startTime: data.startTime,
      endTime: data.endTime,
      requiredEmployees: data.requiredEmployees,
      idealEmployees: data.idealEmployees,
      description: data.description || undefined,
      requiredPositions: data.requiredPositions || [],
      requiredLanguageIds: selectedLanguageIds,
    };

    if (shiftTemplate?.id) {
      updateMutation.mutate({ id: shiftTemplate.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleLanguageToggle = (languageId: number) => {
    setSelectedLanguageIds((prev) =>
      prev.includes(languageId)
        ? prev.filter((id) => id !== languageId)
        : [...prev, languageId]
    );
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

      <Input
        label="Description"
        {...register('description')}
        error={errors.description?.message}
        placeholder="Optional description for this shift template"
      />

      {/* Required Positions */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">
            Required Positions
          </label>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => append({ positionId: 0, requiredCount: 1 })}
          >
            <FiPlus className="mr-1 h-4 w-4" />
            Add Position
          </Button>
        </div>

        {fields.length === 0 && (
          <p className="text-sm text-gray-500 mb-2">
            No positions required. Click "Add Position" to add one.
          </p>
        )}

        <div className="space-y-3">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="flex items-start gap-2 p-3 border border-gray-300 rounded-md"
            >
              <div className="flex-1 grid grid-cols-3 gap-2">
                <Select
                  label="Position"
                  options={
                    positions?.map((p) => ({ value: p.id, label: p.name })) || []
                  }
                  {...register(`requiredPositions.${index}.positionId`, {
                    valueAsNumber: true,
                  })}
                  error={
                    errors.requiredPositions?.[index]?.positionId?.message
                  }
                />

                <Input
                  label="Required"
                  type="number"
                  min="1"
                  {...register(`requiredPositions.${index}.requiredCount`, {
                    valueAsNumber: true,
                  })}
                  error={
                    errors.requiredPositions?.[index]?.requiredCount?.message
                  }
                />

                <Input
                  label="Ideal"
                  type="number"
                  min="1"
                  {...register(`requiredPositions.${index}.idealCount`, {
                    valueAsNumber: true,
                  })}
                  error={
                    errors.requiredPositions?.[index]?.idealCount?.message
                  }
                />
              </div>

              <button
                type="button"
                onClick={() => remove(index)}
                className="mt-6 text-red-600 hover:text-red-800"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Required Languages */}
      {languages && languages.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Required Languages
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-2">
            {languages.map((language) => (
              <label key={language.id} className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedLanguageIds.includes(language.id)}
                  onChange={() => handleLanguageToggle(language.id)}
                  className="mr-2"
                />
                <span className="text-sm">
                  {language.name} ({language.code})
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {shiftTemplate ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
