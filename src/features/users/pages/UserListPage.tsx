import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FiPlus, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { ActionButton } from '../../../components/ui/ActionButton';
import { UserForm } from '../components/UserForm';
import { userService } from '../../../services/user.service';
import { companyService } from '../../../services/company.service';
import { useSession } from '../../auth/hooks/useSession';
import type { UserResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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
  const [filterCompanyId, setFilterCompanyId] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponseDto | null>(null);
  const [resettingPasswordUser, setResettingPasswordUser] = useState<UserResponseDto | null>(null);

  const { data: companies } = useQuery({
    queryKey: ['companies', 'active'],
    queryFn: () => companyService.getCompanies({ isActive: true, size: 500 }),
    enabled: session?.role === 'SUPERADMIN',
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
    reset: resetPasswordForm,
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const effectiveCompanyFilter =
    session?.role === 'SUPERADMIN' ? filterCompanyId : companyId || undefined;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['users', page, size, search, effectiveCompanyFilter],
    queryFn: () =>
      userService.getUsers({
        page,
        size,
        companyId: effectiveCompanyFilter,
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

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await userService.deleteUser(deleteConfirmId);
      toast.success('User deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete user'));
    } finally {
      setIsDeleting(false);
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
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to update user status'));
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
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to reset password'));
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
        <div className="flex items-center gap-3">
          <Avatar
            src={user.profilePictureUrl}
            name={user.username}
            size="sm"
          />
          <div>
            <div className="font-medium">{user.username}</div>
            <div className="text-sm text-gray-500">{user.email}</div>
          </div>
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
            <ActionButton
              variant="reset"
              onClick={(e) => {
                e.stopPropagation();
                handleResetPassword(user);
              }}
            />
          )}
          <ActionButton
            variant="edit"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(user);
            }}
          />
          <ActionButton
            variant="delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteClick(user.id);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <h1 className="text-2xl font-bold text-gray-900">Users</h1>

      <div className={`flex flex-wrap items-center gap-2 ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        {session?.role === 'SUPERADMIN' && (
          <select
            value={filterCompanyId ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              setFilterCompanyId(v === '' ? undefined : Number(v));
              setPage(0);
            }}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">All companies</option>
            {companies?.content?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by username..."
          className="flex-1 min-w-0"
        />
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading users..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={data?.content || []}
            columns={columns}
            emptyMessage="No users found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingUser ? 'Edit User' : 'Create User'}
        size="lg"
        closeOnBackdropClick={false}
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
        closeOnBackdropClick={false}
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

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete user"
        message="Are you sure you want to delete this user? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
