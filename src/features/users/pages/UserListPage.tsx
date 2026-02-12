import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiCheckCircle, FiXCircle, FiKey } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { UserForm } from '../components/UserForm';
import { userService } from '../../../services/user.service';
import { useSession } from '../../auth/hooks/useSession';
import type { UserResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(20, 'Password must be at most 20 characters')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain a special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export function UserListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponseDto | null>(null);
  const [resettingPasswordUser, setResettingPasswordUser] = useState<UserResponseDto | null>(null);

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
    reset: resetPasswordForm,
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['users', page, size, search, companyId],
    queryFn: () =>
      userService.getUsers({
        page,
        size,
        companyId: session?.role === 'SUPERADMIN' ? undefined : companyId || undefined,
        username: search || undefined,
      }),
  });

  const handleCreate = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const handleEdit = (user: UserResponseDto) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this user?')) return;

    try {
      await userService.deleteUser(id);
      toast.success('User deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete user');
    }
  };

  const handleToggleActive = async (user: UserResponseDto) => {
    try {
      if (user.isActive) {
        await userService.deactivateUser(user.id);
        toast.success('User deactivated successfully');
      } else {
        await userService.activateUser(user.id);
        toast.success('User activated successfully');
      }
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update user status');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    refetch();
  };

  const handleResetPassword = (user: UserResponseDto) => {
    setResettingPasswordUser(user);
    setIsPasswordModalOpen(true);
  };

  const handlePasswordModalClose = () => {
    setIsPasswordModalOpen(false);
    setResettingPasswordUser(null);
    resetPasswordForm();
  };

  const onPasswordResetSubmit = async (data: ResetPasswordFormData) => {
    if (!resettingPasswordUser) return;

    try {
      await userService.resetPassword(resettingPasswordUser.id, data.newPassword);
      toast.success('Password reset successfully');
      handlePasswordModalClose();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to reset password');
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'SUPERADMIN':
        return 'danger';
      case 'COMPANYADMIN':
        return 'warning';
      case 'SHIFTMANAGER':
        return 'info';
      default:
        return 'default';
    }
  };

  const columns = [
    {
      key: 'username',
      header: 'Username',
      render: (user: UserResponseDto) => (
        <div>
          <div className="font-medium">{user.username}</div>
          <div className="text-sm text-gray-500">{user.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (user: UserResponseDto) => (
        <Badge variant={getRoleBadgeVariant(user.role)}>
          {user.role}
        </Badge>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (user: UserResponseDto) => (
        <div className="text-sm">{user.phone || '-'}</div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (user: UserResponseDto) => (
        <Badge variant={user.isActive ? 'success' : 'danger'}>
          {user.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (user: UserResponseDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleActive(user);
            }}
            className={`${
              user.isActive
                ? 'text-orange-600 hover:text-orange-800'
                : 'text-green-600 hover:text-green-800'
            }`}
            title={user.isActive ? 'Deactivate' : 'Activate'}
          >
            {user.isActive ? (
              <FiXCircle className="h-4 w-4" />
            ) : (
              <FiCheckCircle className="h-4 w-4" />
            )}
          </button>
          {(session?.role === 'SUPERADMIN' || session?.role === 'COMPANYADMIN') && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleResetPassword(user);
              }}
              className="text-purple-600 hover:text-purple-800"
              title="Reset Password"
            >
              <FiKey className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(user);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(user.id);
            }}
            className="text-red-600 hover:text-red-800"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by username..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading users...</p>
        </div>
      ) : (
        <>
          <Table
            data={data?.content || []}
            columns={columns}
            emptyMessage="No users found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} users
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={data.first}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={data.last}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingUser ? 'Edit User' : 'Create User'}
        size="lg"
      >
        <UserForm
          user={editingUser || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={handlePasswordModalClose}
        title={`Reset Password for ${resettingPasswordUser?.username || ''}`}
        size="md"
      >
        <form onSubmit={handlePasswordSubmit(onPasswordResetSubmit)} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            {...registerPassword('newPassword')}
            error={passwordErrors.newPassword?.message}
            helperText="Must contain: lowercase, uppercase, number, and special character (8-20 characters)"
          />

          <Input
            label="Confirm New Password"
            type="password"
            {...registerPassword('confirmPassword')}
            error={passwordErrors.confirmPassword?.message}
          />

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={handlePasswordModalClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPasswordSubmitting}>
              Reset Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
