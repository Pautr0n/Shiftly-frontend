import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2 } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Modal } from '../../../components/ui/Modal';
import { LocationForm } from '../components/LocationForm';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import type { LocationResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';

export function LocationListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationResponseDto | null>(null);
  const [search, setSearch] = useState('');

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Locations</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Location
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by name or address..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading locations...</p>
        </div>
      ) : (
        <>
          <Table
            data={filteredLocations}
            columns={columns}
            emptyMessage="No locations found"
          />

          {filteredLocations.length > 0 && (
            <p className="text-sm text-gray-500">
              Showing {filteredLocations.length} location{filteredLocations.length !== 1 ? 's' : ''}
            </p>
          )}
        </>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingLocation ? 'Edit Location' : 'Create Location'}
        size="lg"
      >
        <LocationForm
          location={editingLocation || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
