import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { companyService } from '../../../services/company.service';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type { CompanyResponseDto, CompanyRequestDto } from '../../../types/api.types';

const companySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  legalName: z.string().optional(),
  taxId: z.string().min(1, 'Tax ID is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  country: z.string().optional(),
});

type CompanyFormData = z.infer<typeof companySchema>;

interface CompanyFormProps {
  company?: CompanyResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

export function CompanyForm({ company, onSuccess, onCancel }: CompanyFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: company
      ? {
          name: company.name,
          legalName: company.legalName || '',
          taxId: company.taxId,
          email: company.email,
          phone: company.phone || '',
          country: company.country || '',
        }
      : {
          name: '',
          legalName: '',
          taxId: '',
          email: '',
          phone: '',
          country: '',
        },
  });

  const createMutation = useMutation({
    mutationFn: (data: CompanyRequestDto) => companyService.createCompany(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast.success('Company created successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create company'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CompanyRequestDto> }) =>
      companyService.updateCompany(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast.success('Company updated successfully');
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update company'));
    },
  });

  const onSubmit = (data: CompanyFormData) => {
    const payload: CompanyRequestDto = {
      name: data.name,
      legalName: data.legalName || undefined,
      taxId: data.taxId,
      email: data.email,
      phone: data.phone || undefined,
      country: data.country || undefined,
    };

    if (company?.id) {
      updateMutation.mutate({ id: company.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Name *"
        {...register('name')}
        error={errors.name?.message}
      />

      <Input
        label="Legal Name"
        {...register('legalName')}
        error={errors.legalName?.message}
      />

      <Input
        label="Tax ID *"
        {...register('taxId')}
        error={errors.taxId?.message}
      />

      <Input
        label="Email *"
        type="email"
        {...register('email')}
        error={errors.email?.message}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Phone"
          {...register('phone')}
          error={errors.phone?.message}
        />

        <Input
          label="Country"
          {...register('country')}
          error={errors.country?.message}
        />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {company ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
