import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Table } from '../../../components/ui/Table';
import { SearchInput } from '../../../components/ui/SearchInput';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { LocationForm } from '../components/LocationForm';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import type { LocationResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '../../../utils/constants';
import toast from 'react-hot-toast';

export function LocationListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationResponseDto | null>(null);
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

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this location?')) return;

    try {
      await locationService.deleteLocation(id);
      toast.success('Location deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete location');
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
              handleDelete(location.id);
            }}
            className="text-red-600 hover:text-red-800"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  if (!companyId) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No company assigned. Please contact an administrator.</p>
      </div>
    );
  }

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <h1 className="text-2xl font-semibold text-gray-900">Locations</h1>

      <div className={`flex items-center ${LAYOUT_SPACING.toolbarGap} ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or address..."
          className="flex-1 min-w-0"
        />
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Location
        </Button>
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
    </div>
  );
}
