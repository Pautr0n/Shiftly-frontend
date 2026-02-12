import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2 } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { AvailabilityForm } from '../components/AvailabilityForm';
import { availabilityService } from '../../../services/availability.service';
import { useSession } from '../../auth/hooks/useSession';
import type { AvailabilityResponseDto, AvailabilityType } from '../../../types/api.types';
import toast from 'react-hot-toast';

const typeColors: Record<AvailabilityType, 'success' | 'warning' | 'danger' | 'info'> = {
  AVAILABLE: 'success',
  VACATION: 'info',
  SICK_LEAVE: 'warning',
  PERSONAL_LEAVE: 'info',
  UNJUSTIFIED_ABSENCE: 'danger',
  UNAVAILABLE: 'danger',
};

export function AvailabilityListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAvailability, setEditingAvailability] =
    useState<AvailabilityResponseDto | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['availability', page, size, search, companyId],
    queryFn: () =>
      availabilityService.getAvailability({
        page,
        size,
      }),
  });

  // Filter by search term
  const filteredAvailability =
    data?.content.filter(
      (avail) =>
        avail.employeeName.toLowerCase().includes(search.toLowerCase()) ||
        avail.type.toLowerCase().includes(search.toLowerCase()) ||
        avail.startDate.includes(search) ||
        avail.endDate.includes(search)
    ) || [];

  const handleCreate = () => {
    setEditingAvailability(null);
    setIsModalOpen(true);
  };

  const handleEdit = (availability: AvailabilityResponseDto) => {
    setEditingAvailability(availability);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this availability entry?')) return;

    try {
      await availabilityService.deleteAvailability(id);
      toast.success('Availability deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete availability');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingAvailability(null);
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

  const columns = [
    {
      key: 'employee',
      header: 'Employee',
      render: (avail: AvailabilityResponseDto) => (
        <div className="font-medium">{avail.employeeName}</div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (avail: AvailabilityResponseDto) => (
        <Badge variant={typeColors[avail.type]}>
          {avail.type.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      render: (avail: AvailabilityResponseDto) => (
        <div>{formatDate(avail.startDate)}</div>
      ),
    },
    {
      key: 'endDate',
      header: 'End Date',
      render: (avail: AvailabilityResponseDto) => (
        <div>{formatDate(avail.endDate)}</div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (avail: AvailabilityResponseDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(avail);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(avail.id);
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
        <h1 className="text-2xl font-bold text-gray-900">Employee Availability</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Availability
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by employee, type, or date..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading availability...</p>
        </div>
      ) : (
        <>
          <Table
            data={filteredAvailability}
            columns={columns}
            emptyMessage="No availability entries found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} entries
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
        title={editingAvailability ? 'Edit Availability' : 'Create Availability'}
        size="md"
      >
        <AvailabilityForm
          availability={editingAvailability || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
