import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiArrowLeft } from 'react-icons/fi';
import { useSession } from '../../auth/hooks/useSession';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Avatar } from '../../../components/ui/Avatar';
import { authService } from '../../../services/auth.service';
import { userService } from '../../../services/user.service';
import { mediaService } from '../../../services/media.service';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';

const profileSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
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

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function SettingsPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: currentUser } = useQuery({
    queryKey: ['user', session?.userId],
    queryFn: () => userService.getUserById(session!.userId!),
    enabled: !!session?.userId,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: session?.username || '',
      email: '', // Email not in session, would need to fetch from user endpoint
      phone: '', // Phone not in session, would need to fetch from user endpoint
    },
  });

  const onSubmit = async (_data: ProfileFormData) => {
    setIsLoading(true);
    try {
      // TODO: Implement user profile update API call
      // await userService.updateProfile(data);
      toast.success('Profile updated successfully');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    } finally {
      setIsLoading(false);
    }
  };

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
    reset: resetPasswordForm,
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  });

  const handleChangePassword = () => {
    setIsPasswordModalOpen(true);
  };

  const handlePasswordModalClose = () => {
    setIsPasswordModalOpen(false);
    resetPasswordForm();
  };

  const onPasswordSubmit = async (data: ChangePasswordFormData) => {
    try {
      await authService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      toast.success('Password changed successfully');
      handlePasswordModalClose();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to change password'));
    }
  };

  const handleProfilePictureChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Please select a JPEG, PNG or WebP image');
      return;
    }
    setIsUploadingPicture(true);
    try {
      const { uploadUrl, finalUrl } = await mediaService.getUploadUrl({
        scope: 'user',
        contentType: file.type as 'image/jpeg' | 'image/png' | 'image/webp',
      });
      await mediaService.uploadToPresignedUrl(uploadUrl, file, file.type);
      await userService.updateMyProfilePicture(finalUrl);
      queryClient.invalidateQueries({ queryKey: ['user', session?.userId] });
      toast.success('Profile picture updated');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to upload profile picture'));
    } finally {
      setIsUploadingPicture(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile header block: padding creates gap so it can't collapse */}
      <div className="pt-6">
        <div className="flex items-center justify-between gap-6 items-end">
          <Avatar
            src={currentUser?.profilePictureUrl}
            name={session?.username}
            size="xl"
            className="shrink-0"
          />
          <div className="flex-1 min-w-0 flex flex-col justify-end">
            <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
            <p className="text-gray-500 mt-1">Manage your account settings and preferences</p>
          </div>
          <Button variant="ghost" onClick={() => navigate(-1)} className="shrink-0">
            <FiArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
        {/* Spacer: padding ensures visible gap above Profile Information */}
        <div className="pt-6" aria-hidden />
      </div>

      {/* Profile Settings */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h2>
        <div className="flex items-center gap-4 mb-4">
          <Avatar
            src={currentUser?.profilePictureUrl}
            name={session?.username}
            size="md"
          />
          <div>
            <p className="text-sm font-medium text-gray-700">Profile picture</p>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              className="hidden"
              onChange={handleProfilePictureChange}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPicture}
              isLoading={isUploadingPicture}
            >
              Upload photo
            </Button>
          </div>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Username"
            {...register('username')}
            error={errors.username?.message}
            disabled
          />

          <Input
            label="Email"
            type="email"
            {...register('email')}
            error={errors.email?.message}
            placeholder="Email address"
          />

          <Input
            label="Phone"
            {...register('phone')}
            error={errors.phone?.message}
            placeholder="Phone number"
          />

          <div className="flex justify-end gap-2 pt-4">
            <Button type="submit" isLoading={isLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </div>

      {/* Account Settings */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Settings</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">Change Password</p>
              <p className="text-sm text-gray-500">
                Update your password to keep your account secure
              </p>
            </div>
            <Button variant="secondary" onClick={handleChangePassword}>
              Change Password
            </Button>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900">Role</p>
                <p className="text-sm text-gray-500">Your current role in the system</p>
              </div>
              <Badge variant="info">{session?.role}</Badge>
            </div>
          </div>

          {session?.companyId && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Company ID</p>
                  <p className="text-sm text-gray-500">Your associated company</p>
                </div>
                <span className="text-sm text-gray-600">{session.companyId}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={handlePasswordModalClose}
        title="Change Password"
        size="md"
      >
        <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            {...registerPassword('currentPassword')}
            error={passwordErrors.currentPassword?.message}
          />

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
              Change Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
