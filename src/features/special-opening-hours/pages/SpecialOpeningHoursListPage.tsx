import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2 } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { SpecialOpeningHoursForm } from '../components/SpecialOpeningHoursForm';
import { specialOpeningHoursService } from '../../../services/specialOpeningHours.service';
import { useSession } from '../../auth/hooks/useSession';
import type { SpecialOpeningHoursResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';

export function SpecialOpeningHoursListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSpecialHours, setEditingSpecialHours] =
    useState<SpecialOpeningHoursResponseDto | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['special-opening-hours', page, size, search, companyId],
    queryFn: () =>
      specialOpeningHoursService.getSpecialOpeningHours({
        page,
        size,
      }),
  });

  // Filter by search term
  const filteredSpecialHours =
    data?.content.filter(
      (hours) =>
        hours.locationName.toLowerCase().includes(search.toLowerCase()) ||
        hours.reason.toLowerCase().includes(search.toLowerCase()) ||
        hours.date.includes(search)
    ) || [];

  const handleCreate = () => {
    setEditingSpecialHours(null);
    setIsModalOpen(true);
  };

  const handleEdit = (specialHours: SpecialOpeningHoursResponseDto) => {
    setEditingSpecialHours(specialHours);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this special opening hours?'))
      return;

    try {
      await specialOpeningHoursService.deleteSpecialOpeningHours(id);
      toast.success('Special opening hours deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete special opening hours');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingSpecialHours(null);
    refetch();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (time: string) => {
    return time;
  };

  const columns = [
    {
      key: 'date',
      header: 'Date',
      render: (hours: SpecialOpeningHoursResponseDto) => (
        <div className="font-medium">{formatDate(hours.date)}</div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (hours: SpecialOpeningHoursResponseDto) => (
        <div>{hours.locationName}</div>
      ),
    },
    {
      key: 'hours',
      header: 'Hours',
      render: (hours: SpecialOpeningHoursResponseDto) => (
        <div className="text-sm">
          {formatTime(hours.openingTime)} - {formatTime(hours.closingTime)}
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (hours: SpecialOpeningHoursResponseDto) => (
        <div className="text-sm">{hours.reason}</div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (hours: SpecialOpeningHoursResponseDto) => (
        <Badge variant={hours.appliesToCompany ? 'warning' : 'info'}>
          {hours.appliesToCompany ? 'Company-wide' : 'Location only'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (hours: SpecialOpeningHoursResponseDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(hours);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(hours.id);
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
        <p className="text-gray-500">
          No company assigned. Please contact an administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Special Opening Hours</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Special Hours
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by date, location, or reason..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading special opening hours...</p>
        </div>
      ) : (
        <>
          <Table
            data={filteredSpecialHours}
            columns={columns}
            emptyMessage="No special opening hours found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} special opening hours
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
        title={
          editingSpecialHours
            ? 'Edit Special Opening Hours'
            : 'Create Special Opening Hours'
        }
        size="md"
      >
        <SpecialOpeningHoursForm
          specialOpeningHours={editingSpecialHours || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
