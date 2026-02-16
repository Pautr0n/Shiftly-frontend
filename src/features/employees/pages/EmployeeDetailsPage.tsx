import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FiArrowLeft, FiEdit, FiSave, FiX } from 'react-icons/fi';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Select } from '../../../components/ui/Select';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { employeeService } from '../../../services/employee.service';
import { shiftTemplateService } from '../../../services/shiftTemplate.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type { EmployeePreferencesRequestDto } from '../../../types/api.types';

const preferencesSchema = z.object({
  preferredDayOff: z.string().optional(),
  preferredShiftTemplateIds: z.array(z.number()),
  shiftsPerWeek: z.number().min(1).max(7).nullable().optional(),
});

type PreferencesFormData = z.infer<typeof preferencesSchema>;

export function EmployeeDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session } = useSession();
  const canEdit = useCanEdit();
  const queryClient = useQueryClient();
  const [isEditingPreferences, setIsEditingPreferences] = useState(false);
  const companyId = session?.companyId;

  const { data: employee, isLoading } = useQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeService.getEmployeeById(Number(id!)),
    enabled: !!id,
  });

  const { data: preferences } = useQuery({
    queryKey: ['employee-preferences', id],
    queryFn: () => employeeService.getPreferences(Number(id!)),
    enabled: !!id,
  });

  // Fetch shift templates for preferences
  const { data: shiftTemplatesData } = useQuery({
    queryKey: ['shift-templates', companyId],
    queryFn: () =>
      shiftTemplateService.getShiftTemplates({
        page: 0,
        size: 1000,
      }),
    enabled: !!companyId && isEditingPreferences,
  });

  const {
    register: registerPreferences,
    handleSubmit: handlePreferencesSubmit,
    formState: { errors: preferencesErrors, isSubmitting: isPreferencesSubmitting },
    reset: resetPreferencesForm,
    watch: watchPreferences,
  } = useForm<PreferencesFormData>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      preferredDayOff: preferences?.preferredDayOff ?? '',
      preferredShiftTemplateIds: preferences?.preferredShiftTemplateIds ?? [],
      shiftsPerWeek: preferences?.shiftsPerWeek ?? null,
    },
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: (data: EmployeePreferencesRequestDto) =>
      employeeService.updatePreferences(Number(id!), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-preferences', id] });
      queryClient.invalidateQueries({ queryKey: ['employee', id] });
      toast.success('Preferences updated successfully');
      setIsEditingPreferences(false);
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update preferences'));
    },
  });

  const onPreferencesSubmit = (data: PreferencesFormData) => {
    updatePreferencesMutation.mutate({
      preferredDayOff: data.preferredDayOff || undefined,
      preferredShiftTemplateIds: data.preferredShiftTemplateIds,
      shiftsPerWeek: data.shiftsPerWeek ?? undefined,
    });
  };

  const handleStartEditPreferences = () => {
    resetPreferencesForm({
      preferredDayOff: preferences?.preferredDayOff || '',
      preferredShiftTemplateIds: preferences?.preferredShiftTemplateIds || [],
      shiftsPerWeek: preferences?.shiftsPerWeek ?? null,
    });
    setIsEditingPreferences(true);
  };

  const handleCancelEditPreferences = () => {
    setIsEditingPreferences(false);
    resetPreferencesForm();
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

  if (isLoading) {
    return <LoadingSpinner message="Loading employee..." />;
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Employee not found</p>
        <Button onClick={() => navigate('/employees')} className="mt-4">
          Back to Employees
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile header block: padding creates gap so it can't collapse */}
      <div className="pt-6">
        <div className="flex items-center justify-between gap-6 items-end">
          <Avatar
            src={employee.profilePictureUrl}
            name={`${employee.name} ${employee.surname}`}
            size="xl"
            className="shrink-0"
          />
          <div className="flex-1 min-w-0 flex flex-col justify-end">
            <h1 className="text-2xl font-bold text-gray-900">
              {employee.name} {employee.surname}
            </h1>
          </div>
          <Button variant="ghost" onClick={() => navigate('/employees')} className="shrink-0">
            <FiArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
        {/* Spacer: padding ensures visible gap above Profile card */}
        <div className="pt-6" aria-hidden />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Profile">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Email</label>
              <p className="text-gray-900">{employee.email || '-'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Phone</label>
              <p className="text-gray-900">{employee.phone || '-'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Position</label>
              <Badge variant="info">{employee.position}</Badge>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Linked user</label>
              <p className="text-gray-900">{employee.linkedUsername ?? 'No user linked'}</p>
            </div>
            {employee.preferredDayOff && (
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Preferred Day Off
                </label>
                <p className="text-gray-900">{employee.preferredDayOff}</p>
              </div>
            )}
            {employee.shiftsPerWeek != null && (
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Shifts per week
                </label>
                <p className="text-gray-900">{employee.shiftsPerWeek}</p>
              </div>
            )}
          </div>
        </Card>

        <Card title="Preferences">
          <div className="space-y-4">
            {!isEditingPreferences ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-500">Scheduling Preferences</h3>
                  {canEdit && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleStartEditPreferences}
                    >
                      <FiEdit className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Preferred Day Off
                  </label>
                  <p className="text-gray-900">
                    {preferences?.preferredDayOff || 'Not set'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Shifts per week
                  </label>
                  <p className="text-gray-900">
                    {preferences?.shiftsPerWeek != null ? preferences.shiftsPerWeek : 'Not set'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Preferred Shift Templates
                  </label>
                  <div className="mt-2">
                    {preferences?.preferredShiftTemplateIds &&
                    preferences.preferredShiftTemplateIds.length > 0 ? (
                      <div className="text-sm text-gray-600">
                        {preferences.preferredShiftTemplateIds.length} template(s) selected
                      </div>
                    ) : (
                      <span className="text-gray-400">None selected</span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <form onSubmit={handlePreferencesSubmit(onPreferencesSubmit)} className="space-y-4">
                <Select
                  label="Preferred Day Off"
                  options={dayOptions}
                  {...registerPreferences('preferredDayOff')}
                  error={preferencesErrors.preferredDayOff?.message}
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
                    {...registerPreferences('shiftsPerWeek', {
                      valueAsNumber: true,
                      setValueAs: (v) => (v === '' || isNaN(Number(v)) ? null : Number(v)),
                    })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preferred Shift Templates
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-300 rounded-md p-3">
                    {shiftTemplatesData?.content.map((template) => {
                      const currentIds = watchPreferences('preferredShiftTemplateIds');
                      const isChecked = currentIds.includes(template.id);
                      return (
                        <label
                          key={template.id}
                          className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const newIds = e.target.checked
                                ? [...currentIds, template.id]
                                : currentIds.filter((id) => id !== template.id);
                              registerPreferences('preferredShiftTemplateIds').onChange({
                                target: { value: newIds },
                              });
                            }}
                            className="w-4 h-4 text-accent border-gray-300 rounded focus:ring-accent"
                          />
                          <span className="text-sm text-gray-700">
                            {template.locationName} - {template.startTime} to {template.endTime}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCancelEditPreferences}
                  >
                    <FiX className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={isPreferencesSubmitting}>
                    <FiSave className="mr-2 h-4 w-4" />
                    Save
                  </Button>
                </div>
              </form>
            )}
          </div>
        </Card>

        <Card title="Assignments">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Companies</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.companies.length > 0 ? (
                  employee.companies.map((company, idx) => (
                    <Badge key={idx} variant="default">
                      {company}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Locations</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.locations.length > 0 ? (
                  employee.locations.map((location, idx) => (
                    <Badge key={idx} variant="default">
                      {location}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Languages</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.languages.length > 0 ? (
                  employee.languages.map((language, idx) => (
                    <Badge key={idx} variant="success">
                      {language}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
