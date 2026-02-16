import { useState, useEffect } from 'react';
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
import { getApiErrorMessage } from '@/utils/errorUtils';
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
  description: z.string().optional(),
  isActive: z.boolean(),
  requiredPositions: z
    .array(
      z.object({
        positionId: z.number().min(0),
        requiredCount: z.number().min(1, 'Required count must be at least 1'),
        idealCount: z.number().optional(),
      })
    )
    .optional(),
  requiredLanguageIds: z.array(z.number()).optional(),
  /** Per-language required count: languageId -> count (0 = not required) */
  requiredLanguageCounts: z
    .array(
      z.object({
        languageId: z.number(),
        requiredCount: z.number().min(0),
      })
    )
    .optional(),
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

  // When editing, requiredLanguages from API are names (string[]) – we resolve to counts when languages load
  const [requiredLanguageCounts, setRequiredLanguageCounts] = useState<Array<{ languageId: number; requiredCount: number }>>(
    []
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

  const getDefaultValues = (template: ShiftTemplateResponseDto | undefined): ShiftTemplateFormData => {
    if (template) {
      return {
        locationId: template.locationId,
        startTime: template.startTime,
        endTime: template.endTime,
        description: template.description || '',
        isActive: template.isActive ?? true,
        requiredPositions:
          template.requiredPositions?.map((p) => ({
            positionId: p.positionId,
            requiredCount: p.requiredCount,
            idealCount: p.idealCount,
          })) ?? [],
        requiredLanguageIds: [],
        requiredLanguageCounts: [],
      };
    }
    return {
      locationId: 0,
      startTime: '09:00',
      endTime: '17:00',
      description: '',
      isActive: true,
      requiredPositions: [],
      requiredLanguageIds: [],
      requiredLanguageCounts: [],
    };
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    control,
    watch,
    reset,
  } = useForm<ShiftTemplateFormData>({
    resolver: zodResolver(shiftTemplateSchema),
    defaultValues: getDefaultValues(shiftTemplate),
  });

  // When opening for edit (or switching to create), reset form so position dropdowns show the saved values
  useEffect(() => {
    reset(getDefaultValues(shiftTemplate));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reset when template identity (edit vs create, or which template) changes
  }, [shiftTemplate?.id]);

  const watchedPositions = watch('requiredPositions') ?? [];

  // When editing, init language counts from template: prefer requiredLanguageRequirements, else requiredLanguages (names) with count 1
  useEffect(() => {
    if (!shiftTemplate || !languages?.length) return;
    if (
      shiftTemplate.requiredLanguageRequirements &&
      shiftTemplate.requiredLanguageRequirements.length > 0
    ) {
      const counts = shiftTemplate.requiredLanguageRequirements.map((r) => ({
        languageId: r.languageId,
        requiredCount: r.requiredCount,
      }));
      setRequiredLanguageCounts(counts);
      return;
    }
    if (shiftTemplate.requiredLanguages?.length) {
      const counts = languages
        .filter((l) => shiftTemplate.requiredLanguages!.includes(l.name))
        .map((l) => ({ languageId: l.id, requiredCount: 1 }));
      if (counts.length) setRequiredLanguageCounts(counts);
    }
  }, [shiftTemplate?.id, shiftTemplate?.requiredLanguages, shiftTemplate?.requiredLanguageRequirements, languages]);

  // For position dropdown: exclude positions already selected in other rows; when editing, include current row's position so it shows even before positions load
  const getPositionOptionsForIndex = (index: number) => {
    const currentId = watchedPositions[index]?.positionId;
    const selectedElsewhere = watchedPositions
      .map((row, i) => (i !== index && row?.positionId ? row.positionId : null))
      .filter((id): id is number => id != null);

    const fromTemplate =
      shiftTemplate?.requiredPositions?.find((p) => p.positionId === currentId);
    const baseList = positions?.length
      ? positions.filter(
          (p) => p.id === currentId || !selectedElsewhere.includes(p.id)
        )
      : fromTemplate
        ? [{ id: fromTemplate.positionId, name: fromTemplate.positionName ?? `Position ${fromTemplate.positionId}` }]
        : [];

    if (currentId && fromTemplate && !baseList.some((p) => p.id === currentId)) {
      return [
        { id: fromTemplate.positionId, name: fromTemplate.positionName ?? `Position ${fromTemplate.positionId}` },
        ...baseList,
      ];
    }
    return baseList;
  };

  const setLanguageCount = (languageId: number, requiredCount: number) => {
    setRequiredLanguageCounts((prev) => {
      const rest = prev.filter((r) => r.languageId !== languageId);
      if (requiredCount <= 0) return rest;
      return [...rest, { languageId, requiredCount }];
    });
  };

  const getLanguageCount = (languageId: number) =>
    requiredLanguageCounts.find((r) => r.languageId === languageId)?.requiredCount ?? 0;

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
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create shift template'));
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
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update shift template'));
    },
  });

  const onSubmit = (data: ShiftTemplateFormData) => {
    const languageIdsWithCount = requiredLanguageCounts.filter((r) => r.requiredCount > 0);
    const validPositions = (data.requiredPositions || []).filter((p) => p.positionId > 0);
    if (validPositions.length === 0) {
      toast.error('Add at least one position requirement.');
      return;
    }
    const payload: ShiftTemplateRequestDto = {
      locationId: data.locationId,
      startTime: data.startTime,
      endTime: data.endTime,
      description: data.description || undefined,
      requiredPositions: validPositions,
      requiredLanguageRequirements:
        languageIdsWithCount.length > 0
          ? languageIdsWithCount.map((r) => ({ languageId: r.languageId, requiredCount: r.requiredCount }))
          : undefined,
      isActive: data.isActive,
    };

    if (shiftTemplate?.id) {
      updateMutation.mutate({ id: shiftTemplate.id, data: payload });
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

      <p className="text-sm text-gray-500">
        Required and ideal headcount are calculated from the position requirements below.
      </p>

      <Input
        label="Description"
        {...register('description')}
        error={errors.description?.message}
        placeholder="Optional description for this shift template"
      />

      {/* Active: default true when creating; when editing, can be unchecked to deactivate */}
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          {...register('isActive')}
          className="rounded border-gray-300 text-accent focus:ring-accent"
        />
        <span className="text-sm font-medium text-gray-700">Active</span>
      </label>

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
                  options={[
                    { value: 0, label: 'Select position...' },
                    ...getPositionOptionsForIndex(index).map((p) => ({
                      value: p.id,
                      label: p.name,
                    })),
                  ]}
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

      {/* Required Languages: how many employees speaking this language are required */}
      {languages && languages.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Required languages (employees needed per language)
          </label>
          <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-300 rounded-md p-2">
            {languages.map((language) => (
              <div
                key={language.id}
                className="flex items-center gap-3"
              >
                <span className="text-sm w-32 shrink-0">
                  {language.name} ({language.code})
                </span>
                <Input
                  type="number"
                  min={0}
                  value={getLanguageCount(language.id)}
                  onChange={(e) => {
                    const v = e.target.valueAsNumber;
                    setLanguageCount(language.id, Number.isNaN(v) ? 0 : Math.max(0, v));
                  }}
                  placeholder="0"
                />
                <span className="text-xs text-gray-500">required</span>
              </div>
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
