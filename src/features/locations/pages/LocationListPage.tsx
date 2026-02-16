import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiEdit, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Table } from '../../../components/ui/Table';
import { SearchInput } from '../../../components/ui/SearchInput';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { LocationForm } from '../components/LocationForm';
import { locationService } from '@/services/location.service';
import { useEffectiveSession } from '@/features/auth/hooks/useEffectiveSession';
import { useCanEdit } from '@/features/auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '@/features/auth/hooks/useEffectiveCompanyId';
import type { LocationResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';

export function LocationListPage() {
  const [searchParams] = useSearchParams();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const { session: effectiveSession } = useEffectiveSession();
  const canEdit = useCanEdit();
  const companyId = effectiveCompanyId;
  const isSuperAdmin = String(effectiveSession?.role ?? '').toUpperCase() === 'SUPERADMIN';
  const urlCompanyId = searchParams.get('companyId');
  const hasNoCompanyInUrl = !urlCompanyId || urlCompanyId.trim() === '';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);

  const { data: locations, isLoading, refetch } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId,
  });

  // Filter locations by search term
  const filteredLocations = locations?.filter(
    (location) =>
      location.name.toLowerCase().includes(search.toLowerCase()) ||
      location.address.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleCreate = () => {
    setEditingLocation(null);
    setIsModalOpen(true);
  };

  const handleEdit = (location: LocationResponseDto) => {
    setEditingLocation(location);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await locationService.deleteLocation(deleteConfirmId);
      toast.success('Location deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete location'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingLocation(null);
    refetch();
  };

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (location: LocationResponseDto) => (
        <div className="font-medium">{location.name}</div>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      render: (location: LocationResponseDto) => (
        <div className="text-sm text-gray-600">{location.address}</div>
      ),
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (location: LocationResponseDto) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(location);
                  }}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <FiEdit className="h-4 w-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(location.id);
                  }}
                  className="text-red-600 hover:text-red-800"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  // Show company picker when SUPERADMIN and no company selected (primary check + fallback for session timing)
  if ((showCompanyPicker || (isSuperAdmin && hasNoCompanyInUrl && !companyId)) && isSuperAdmin) {
    return (
      <CompanyPicker
        title="Select company for Locations"
        onSelectCompany={setCompanyId}
      />
    );
  }

  if (!companyId) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No company assigned. Please contact an administrator.</p>
      </div>
    );
  }

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Locations</h1>
        {effectiveSession?.role === 'SUPERADMIN' && companyId && (
          <Button variant="secondary" size="sm" onClick={clearCompanyId}>
            <FiArrowLeft className="mr-2 h-4 w-4" />
            Change company
          </Button>
        )}
      </div>

      <div className={`flex items-center ${LAYOUT_SPACING.toolbarGap} ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or address..."
          className="flex-1 min-w-0"
        />
        {canEdit && (
          <Button onClick={handleCreate}>
            <FiPlus className="mr-2 h-4 w-4" />
            Create Location
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading locations..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={filteredLocations}
            columns={columns}
            emptyMessage="No locations found"
          />

          {filteredLocations.length > 0 && (
            <p className="text-sm text-gray-500 mt-4">
              Showing {filteredLocations.length} location{filteredLocations.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingLocation ? 'Edit Location' : 'Create Location'}
        size="lg"
        closeOnBackdropClick={false}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={handleModalClose} disabled={isFormSubmitting}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              form="location-form"
              isLoading={isFormSubmitting}
            >
              {editingLocation ? 'Update' : 'Create'}
            </Button>
          </>
        }
      >
        <LocationForm
          location={editingLocation || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
          onSubmittingChange={setIsFormSubmitting}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete location"
        message="Are you sure you want to delete this location? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
