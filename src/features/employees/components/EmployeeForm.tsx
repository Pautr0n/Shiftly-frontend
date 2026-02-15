import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { employeeService } from '../../../services/employee.service';
import { mediaService } from '../../../services/media.service';
import { userService } from '../../../services/user.service';
import { positionService } from '../../../services/position.service';
import { companyService } from '../../../services/company.service';
import { locationService } from '../../../services/location.service';
import { languageService } from '../../../services/language.service';
import { shiftTemplateService } from '../../../services/shiftTemplate.service';
import { useSession } from '../../auth/hooks/useSession';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type { EmployeeResponseDto, EmployeeRequestDto } from '../../../types/api.types';

const employeeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  surname: z.string().min(1, 'Surname is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  positionId: z.number().min(1, 'Position is required'),
  companyIds: z.array(z.number()).min(1, 'At least one company is required'),
  locationIds: z.array(z.number()).optional(),
  languageIds: z.array(z.number()).optional(),
  preferredDayOff: z.string().optional(),
  shiftsPerWeek: z.number().min(1).max(7).nullable().optional(),
  preferredShiftTemplateIds: z.array(z.number()).optional(),
  userId: z.number().nullable().optional(),
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

interface EmployeeFormProps {
  employee?: EmployeeResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function EmployeeForm({ employee, onSuccess, onCancel }: EmployeeFormProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;
  const [pendingProfileFile, setPendingProfileFile] = useState<File | null>(null);
  const profileFileInputRef = useRef<HTMLInputElement>(null);
  const pendingProfileFileRef = useRef<File | null>(null);

  const { data: positions } = useQuery({
    queryKey: ['positions', companyId],
    queryFn: () => positionService.getPositionsByCompany(companyId!),
    enabled: !!companyId,
  });

  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: () => companyService.getCompanies({ isActive: true, size: 1000 }),
    enabled: session?.role === 'SUPERADMIN',
  });

  const { data: locations } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId,
  });

  const { data: languages } = useQuery({
    queryKey: ['languages'],
    queryFn: () => languageService.getAllLanguages(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
    defaultValues: employee
      ? {
          name: employee.name,
          surname: employee.surname,
          email: employee.email || '',
          phone: employee.phone || '',
          positionId: employee.positionId ?? 0,
          companyIds: employee.companyIds ?? [],
          locationIds: [],
          languageIds: [],
          preferredDayOff: employee.preferredDayOff || '',
          shiftsPerWeek: employee.shiftsPerWeek ?? null,
          preferredShiftTemplateIds: employee.preferredShiftTemplateIds ?? [],
          userId: employee.userId ?? null,
        }
      : {
          name: '',
          surname: '',
          email: '',
          phone: '',
          positionId: 0,
          companyIds: companyId ? [companyId] : [],
          locationIds: [],
          languageIds: [],
          preferredDayOff: '',
          shiftsPerWeek: null,
          preferredShiftTemplateIds: [],
          userId: null,
        },
  });

  const selectedCompanyIds = watch('companyIds');
  const companyIdsForAssignable = selectedCompanyIds?.length ? selectedCompanyIds : (employee?.companyIds ?? []);
  const { data: assignableUsers = [] } = useQuery({
    queryKey: ['assignableUsers', companyIdsForAssignable],
    queryFn: () => userService.getAssignableUsers(companyIdsForAssignable),
    enabled: companyIdsForAssignable.length > 0,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const selectedLocationIds = watch('locationIds') || [];
  const selectedLanguageIds = watch('languageIds') || [];

  const initialLocationIdsSet = useRef(false);
  const initialLanguageIdsSet = useRef(false);

  // When editing, resolve location/language names from API to IDs so checkboxes show as checked (once per employee)
  useEffect(() => {
    if (!employee || !locations?.length) return;
    if (initialLocationIdsSet.current) return;
    initialLocationIdsSet.current = true;
    const ids = locations
      .filter((loc) => employee.locations?.includes(loc.name))
      .map((loc) => loc.id as number);
    setValue('locationIds', ids);
  }, [employee, locations, setValue]);

  useEffect(() => {
    if (!employee || !languages?.length) return;
    if (initialLanguageIdsSet.current) return;
    initialLanguageIdsSet.current = true;
    const ids = languages
      .filter((lang) => employee.languages?.includes(lang.name))
      .map((lang) => lang.id as number);
    setValue('languageIds', ids);
  }, [employee, languages, setValue]);

  // Reset refs when switching to a different employee or to create mode so we sync IDs again
  useEffect(() => {
    initialLocationIdsSet.current = false;
    initialLanguageIdsSet.current = false;
  }, [employee?.id]);

  const shiftTemplatesCompanyId = companyId ?? selectedCompanyIds?.[0];
  const { data: shiftTemplatesData } = useQuery({
    queryKey: ['shift-templates', shiftTemplatesCompanyId],
    queryFn: () =>
      shiftTemplateService.getShiftTemplates({ page: 0, size: 1000 }),
    enabled: !!shiftTemplatesCompanyId,
  });
  const selectedPreferredShiftTemplateIds = watch('preferredShiftTemplateIds') || [];

  const createMutation = useMutation({
    mutationFn: (data: EmployeeRequestDto) => employeeService.createEmployee(data),
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create employee'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<EmployeeRequestDto> }) =>
      employeeService.updateEmployee(id, data),
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update employee'));
    },
  });

  const onSubmit = async (data: EmployeeFormData) => {
    const payload: EmployeeRequestDto = {
      name: data.name,
      surname: data.surname,
      email: data.email || undefined,
      phone: data.phone || undefined,
      positionId: data.positionId,
      companyIds: data.companyIds,
      locationIds: data.locationIds || [],
      languageIds: data.languageIds || [],
      preferredDayOff: data.preferredDayOff || undefined,
      shiftsPerWeek: data.shiftsPerWeek ?? undefined,
      preferredShiftTemplateIds: data.preferredShiftTemplateIds?.length ? data.preferredShiftTemplateIds : undefined,
      userId: data.userId ?? undefined,
    };

    pendingProfileFileRef.current = pendingProfileFile;

    const doSuccess = async (employeeId: number, updatePayload: EmployeeRequestDto) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['employee', employeeId] });
      const file = pendingProfileFileRef.current;
      if (file && ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        try {
          const { uploadUrl, finalUrl } = await mediaService.getUploadUrl({
            scope: 'employee',
            entityId: employeeId,
            contentType: file.type as 'image/jpeg' | 'image/png' | 'image/webp',
          });
          await mediaService.uploadToPresignedUrl(uploadUrl, file, file.type);
          await employeeService.updateEmployee(employeeId, {
            ...updatePayload,
            profilePictureUrl: finalUrl,
          });
          queryClient.invalidateQueries({ queryKey: ['employees'] });
          queryClient.invalidateQueries({ queryKey: ['employee', employeeId] });
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Profile picture upload failed'));
        }
      }
      toast.success(employee ? 'Employee updated successfully' : 'Employee created successfully');
      onSuccess();
    };

    if (employee?.id) {
      updateMutation.mutate(
        { id: employee.id, data: payload },
        {
          onSuccess: () => doSuccess(employee.id!, payload),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: (created) => doSuccess(created.id, payload),
      });
    }
  };

  const dayOptions = [
    { value: '', label: 'None' },
    { value: 'MONDAY', label: 'Monday' },
    { value: 'TUESDAY', label: 'Tuesday' },
    { value: 'WEDNESDAY', label: 'Wednesday' },
    { value: 'THURSDAY', label: 'Thursday' },
    { value: 'FRIDAY', label: 'Friday' },
    { value: 'SATURDAY', label: 'Saturday' },
    { value: 'SUNDAY', label: 'Sunday' },
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar
          src={pendingProfileFile ? undefined : employee?.profilePictureUrl}
          name={watch('name') && watch('surname') ? `${watch('name')} ${watch('surname')}` : 'Employee'}
          size="lg"
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Profile picture</label>
          <input
            ref={profileFileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPendingProfileFile(f ?? null);
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => profileFileInputRef.current?.click()}
          >
            {pendingProfileFile ? 'Change photo' : 'Upload photo'}
          </Button>
          {pendingProfileFile && (
            <p className="mt-1 text-xs text-gray-500">{pendingProfileFile.name}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Name"
          {...register('name')}
          error={errors.name?.message}
        />
        <Input
          label="Surname"
          {...register('surname')}
          error={errors.surname?.message}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Email"
          type="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <Input
          label="Phone"
          {...register('phone')}
          error={errors.phone?.message}
        />
      </div>

      <Select
        label="Position"
        options={
          positions?.map((p) => ({ value: p.id, label: p.name })) || []
        }
        {...register('positionId', { valueAsNumber: true })}
        error={errors.positionId?.message}
      />

      {session?.role === 'SUPERADMIN' && companies && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Companies *
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-2">
            {companies.content.map((company) => (
              <label key={company.id} className="flex items-center">
                <input
                  type="checkbox"
                  value={company.id}
                  checked={selectedCompanyIds?.includes(company.id)}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    const current = selectedCompanyIds || [];
                    if (e.target.checked) {
                      setValue('companyIds', [...current, value]);
                    } else {
                      setValue(
                        'companyIds',
                        current.filter((id) => id !== value)
                      );
                    }
                  }}
                  className="mr-2"
                />
                <span>{company.name}</span>
              </label>
            ))}
          </div>
          {errors.companyIds && (
            <p className="mt-1 text-sm text-red-600">{errors.companyIds.message}</p>
          )}
        </div>
      )}

      {locations && locations.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Locations
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-2">
            {locations.map((location) => (
              <label key={location.id} className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedLocationIds.includes(location.id)}
                  onChange={(e) => {
                    const current = selectedLocationIds;
                    if (e.target.checked) {
                      setValue('locationIds', [...current, location.id]);
                    } else {
                      setValue(
                        'locationIds',
                        current.filter((id) => id !== location.id)
                      );
                    }
                  }}
                  className="mr-2"
                />
                <span>{location.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {languages && languages.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Languages
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-2">
            {languages.map((language) => (
              <label key={language.id} className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedLanguageIds.includes(language.id)}
                  onChange={(e) => {
                    const current = selectedLanguageIds;
                    if (e.target.checked) {
                      setValue('languageIds', [...current, language.id]);
                    } else {
                      setValue(
                        'languageIds',
                        current.filter((id) => id !== language.id)
                      );
                    }
                  }}
                  className="mr-2"
                />
                <span>{language.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <Select
        label="Preferred Day Off"
        options={dayOptions}
        {...register('preferredDayOff')}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Shifts per week
        </label>
        <input
          type="number"
          min={1}
          max={7}
          className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-accent focus:ring-accent sm:text-sm"
          {...register('shiftsPerWeek', {
            valueAsNumber: true,
            setValueAs: (v) => (v === '' || isNaN(Number(v)) ? null : Number(v)),
          })}
        />
        <p className="mt-1 text-xs text-gray-500">Optional. 1–7. Leave empty for default.</p>
      </div>

      {shiftTemplatesData?.content && shiftTemplatesData.content.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Preferred shift templates
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-2">
            {shiftTemplatesData.content.map((template) => (
              <label key={template.id} className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedPreferredShiftTemplateIds.includes(template.id)}
                  onChange={(e) => {
                    const current = selectedPreferredShiftTemplateIds;
                    if (e.target.checked) {
                      setValue('preferredShiftTemplateIds', [...current, template.id]);
                    } else {
                      setValue(
                        'preferredShiftTemplateIds',
                        current.filter((id) => id !== template.id)
                      );
                    }
                  }}
                  className="mr-2"
                />
                <span className="text-sm">{template.locationName} – {template.startTime}–{template.endTime}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {companyIdsForAssignable.length > 0 && (
        <Select
          label="Assign user"
          value={watch('userId') != null ? String(watch('userId')) : ''}
          onChange={(e) => setValue('userId', e.target.value === '' ? null : Number(e.target.value))}
          options={[
            { value: '', label: 'None' },
            ...assignableUsers.map((u) => ({ value: String(u.id), label: u.username })),
          ]}
        />
      )}

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {employee ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
