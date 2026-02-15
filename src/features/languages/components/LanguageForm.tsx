import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { languageService } from '../../../services/language.service';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type { LanguageResponseDto, LanguageRequestDto } from '../../../types/api.types';

const languageSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters').max(5, 'Code must be at most 5 characters'),
  name: z.string().min(1, 'Name is required'),
});

type LanguageFormData = z.infer<typeof languageSchema>;

interface LanguageFormProps {
  language?: LanguageResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

export function LanguageForm({ language, onSuccess, onCancel }: LanguageFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LanguageFormData>({
    resolver: zodResolver(languageSchema),
    defaultValues: language
      ? {
          code: language.code,
          name: language.name,
        }
      : {
          code: '',
          name: '',
        },
  });

  const createMutation = useMutation({
    mutationFn: (data: LanguageRequestDto) => languageService.createLanguage(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Language created successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create language'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<LanguageRequestDto> }) =>
      languageService.updateLanguage(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Language updated successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update language'));
    },
  });

  const onSubmit = (data: LanguageFormData) => {
    const payload: LanguageRequestDto = {
      code: data.code.toUpperCase(),
      name: data.name,
    };

    if (language?.id) {
      updateMutation.mutate({ id: language.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Code *"
        placeholder="e.g., EN, ES, FR"
        {...register('code')}
        error={errors.code?.message}
        maxLength={5}
      />

      <Input
        label="Name *"
        placeholder="e.g., English, Spanish, French"
        {...register('name')}
        error={errors.name?.message}
      />

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {language ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
