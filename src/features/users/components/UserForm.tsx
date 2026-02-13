import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { Select } from '../../../components/ui/Select';
import { userService } from '../../../services/user.service';
import { companyService } from '../../../services/company.service';
import { useSession } from '../../auth/hooks/useSession';
import toast from 'react-hot-toast';
import type { UserResponseDto, UserRequestDto, Role } from '../../../types/api.types';

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).+$/;
const passwordMessage =
  'Password must be 8–20 characters and include lowercase, uppercase, number and special character';

const createUserSchema = z.object({
  username: z
    .string()
    .min(4, 'Username must be at least 4 characters')
    .max(15, 'Username must be at most 15 characters'),
  email: z.string().min(1, 'Email is required').email('Invalid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(20, 'Password must be at most 20 characters')
    .regex(passwordRegex, passwordMessage),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  phone: z.string().optional(),
  role: z.enum(['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE']),
  companyId: z.number().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

const updateUserSchema = z.object({
  username: z
    .string()
    .min(4, 'Username must be at least 4 characters')
    .max(15, 'Username must be at most 15 characters'),
  email: z.string().min(1, 'Email is required').email('Invalid email'),
  password: z.union([
    z.literal(''),
    z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(20, 'Password must be at most 20 characters')
      .regex(passwordRegex, passwordMessage),
  ]),
  confirmPassword: z.string().optional(),
  phone: z.string().optional(),
  role: z.enum(['SUPERADMIN', 'COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE']),
  companyId: z.number().optional(),
}).superRefine((data, ctx) => {
  // If password is provided, confirmPassword must be provided and match
  if (data.password && data.password.length > 0) {
    if (!data.confirmPassword || data.confirmPassword.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please confirm your password',
        path: ['confirmPassword'],
      });
    } else if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Passwords don't match",
        path: ['confirmPassword'],
      });
    }
  }
});

type CreateUserFormData = z.infer<typeof createUserSchema>;
type UpdateUserFormData = z.infer<typeof updateUserSchema>;
type UserFormData = CreateUserFormData | UpdateUserFormData;

interface UserFormProps {
  user?: UserResponseDto;
  onSuccess: () => void;
  onCancel: () => void;
}

export function UserForm({ user, onSuccess, onCancel }: UserFormProps) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const userCompanyId = session?.companyId;

  // Fetch companies for SUPERADMIN
  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: () => companyService.getCompanies({ isActive: true, size: 1000 }),
    enabled: session?.role === 'SUPERADMIN',
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<UserFormData>({
    resolver: zodResolver(user ? updateUserSchema : createUserSchema),
    defaultValues: user
      ? {
          username: user.username,
          email: user.email,
          password: '', // Don't pre-fill password
          confirmPassword: '',
          phone: user.phone || '',
          role: user.role,
          companyId: user.companyId || undefined,
        }
      : {
          username: '',
          email: '',
          password: '',
          confirmPassword: '',
          phone: '',
          role: 'EMPLOYEE',
          companyId: userCompanyId || undefined,
        },
  });

  const selectedRole = watch('role');

  // Roles that require a company
  const rolesRequiringCompany: Role[] = ['COMPANYADMIN', 'SHIFTMANAGER', 'READONLYMANAGER', 'EMPLOYEE'];
  const requiresCompany = rolesRequiringCompany.includes(selectedRole as Role);

  const getErrorMessage = (error: any): string => {
    const data = error?.response?.data;
    if (data?.message) return data.message;
    if (Array.isArray(data?.message)) return data.message.join('. ');
    if (typeof data === 'string') return data;
    return 'Failed to create user';
  };

  const createMutation = useMutation({
    mutationFn: (data: UserRequestDto) => userService.createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['assignableUsers'] });
      toast.success('User created successfully');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<UserRequestDto> }) =>
      userService.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['assignableUsers'] });
      toast.success('User updated successfully');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error));
    },
  });

  const onSubmit = (data: UserFormData) => {
    const payload: UserRequestDto = {
      username: data.username,
      email: data.email,
      password: data.password || '',
      phone: data.phone || undefined,
      role: data.role,
      companyId: requiresCompany ? (data.companyId || userCompanyId || undefined) : undefined,
    };

    // For updates, only include password if it was provided
    if (user?.id) {
      const updatePayload: Partial<UserRequestDto> = {
        username: payload.username,
        email: payload.email,
        phone: payload.phone,
        role: payload.role,
        companyId: payload.companyId,
      };
      if (data.password) {
        updatePayload.password = payload.password;
      }
      updateMutation.mutate({ id: user.id, data: updatePayload });
    } else {
      if (!data.password || data.password.trim() === '') {
        toast.error('Password is required for new users');
        return;
      }
      createMutation.mutate(payload);
    }
  };

  const roleOptions: { value: Role; label: string }[] = [
    { value: 'EMPLOYEE', label: 'Employee' },
    { value: 'READONLYMANAGER', label: 'Read-Only Manager' },
    { value: 'SHIFTMANAGER', label: 'Shift Manager' },
    { value: 'COMPANYADMIN', label: 'Company Admin' },
  ];

  // SUPERADMIN can create SUPERADMIN users
  if (session?.role === 'SUPERADMIN') {
    roleOptions.unshift({ value: 'SUPERADMIN', label: 'Super Admin' });
  }

  const companyOptions =
    session?.role === 'SUPERADMIN' && companies
      ? companies.content.map((c) => ({ value: c.id, label: c.name }))
      : userCompanyId
      ? [{ value: userCompanyId, label: 'Your Company' }]
      : [];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Username *"
          {...register('username')}
          error={errors.username?.message}
        />

        <Input
          label="Email *"
          type="email"
          {...register('email')}
          error={errors.email?.message}
        />
      </div>

      <PasswordInput
        label={user ? 'New Password (leave empty to keep current)' : 'Password *'}
        {...register('password')}
        error={errors.password?.message}
      />
      {!user && (
        <p className="text-sm text-gray-500 -mt-2">
          8–20 characters; include lowercase, uppercase, number and special character.
        </p>
      )}

      <PasswordInput
        label={user ? 'Confirm New Password' : 'Confirm Password *'}
        {...register('confirmPassword')}
        error={errors.confirmPassword?.message}
      />

      <Input
        label="Phone"
        {...register('phone')}
        error={errors.phone?.message}
      />

      <Select
        label="Role *"
        options={roleOptions.map((r) => ({ value: r.value, label: r.label }))}
        {...register('role')}
        error={errors.role?.message}
      />

      {requiresCompany && (
        <Select
          label="Company *"
          options={companyOptions}
          {...register('companyId', { valueAsNumber: true })}
          error={errors.companyId?.message}
          disabled={!companies && session?.role !== 'SUPERADMIN'}
        />
      )}

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {user ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
