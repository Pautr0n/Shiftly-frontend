import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2 } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { BlackoutDayForm } from '../components/BlackoutDayForm';
import { blackoutDayService } from '../../../services/blackoutDay.service';
import { useSession } from '../../auth/hooks/useSession';
import type { BlackoutDayResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';

export function BlackoutDayListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlackoutDay, setEditingBlackoutDay] =
    useState<BlackoutDayResponseDto | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['blackout-days', page, size, search, companyId],
    queryFn: () =>
      blackoutDayService.getBlackoutDays({
        page,
        size,
      }),
  });

  // Filter by search term
  const filteredBlackoutDays =
    data?.content.filter(
      (day) =>
        day.locationName.toLowerCase().includes(search.toLowerCase()) ||
        day.reason.toLowerCase().includes(search.toLowerCase()) ||
        day.date.includes(search)
    ) || [];

  const handleCreate = () => {
    setEditingBlackoutDay(null);
    setIsModalOpen(true);
  };

  const handleEdit = (blackoutDay: BlackoutDayResponseDto) => {
    setEditingBlackoutDay(blackoutDay);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this blackout day?')) return;

    try {
      await blackoutDayService.deleteBlackoutDay(id);
      toast.success('Blackout day deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete blackout day');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingBlackoutDay(null);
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
      key: 'date',
      header: 'Date',
      render: (day: BlackoutDayResponseDto) => (
        <div className="font-medium">{formatDate(day.date)}</div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (day: BlackoutDayResponseDto) => (
        <div>{day.locationName}</div>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (day: BlackoutDayResponseDto) => (
        <div className="text-sm">{day.reason}</div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (day: BlackoutDayResponseDto) => (
        <Badge variant={day.appliesToCompany ? 'warning' : 'info'}>
          {day.appliesToCompany ? 'Company-wide' : 'Location only'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (day: BlackoutDayResponseDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(day);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(day.id);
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
        <h1 className="text-2xl font-bold text-gray-900">Blackout Days</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Blackout Day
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
          <p className="mt-2 text-gray-500">Loading blackout days...</p>
        </div>
      ) : (
        <>
          <Table
            data={filteredBlackoutDays}
            columns={columns}
            emptyMessage="No blackout days found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} blackout days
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
        title={editingBlackoutDay ? 'Edit Blackout Day' : 'Create Blackout Day'}
        size="md"
      >
        <BlackoutDayForm
          blackoutDay={editingBlackoutDay || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
