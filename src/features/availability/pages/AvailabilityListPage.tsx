import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { ActionButton } from '../../../components/ui/ActionButton';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { AvailabilityForm } from '../components/AvailabilityForm';
import { availabilityService } from '../../../services/availability.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { AvailabilityResponseDto, AvailabilityType } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';
import { formatDate } from '@/utils/date.utils';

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
  const canEdit = useCanEdit();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAvailability, setEditingAvailability] =
    useState<AvailabilityResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['availability', page, size, search, companyId],
    queryFn: () =>
      availabilityService.getAvailability({
        page,
        size,
      }),
    enabled: !!companyId,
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

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await availabilityService.deleteAvailability(deleteConfirmId);
      toast.success('Availability deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete availability'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingAvailability(null);
    refetch();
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
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (avail: AvailabilityResponseDto) => (
              <div className="flex items-center gap-2">
                <ActionButton
                  variant="edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(avail);
                  }}
                />
                <ActionButton
                  variant="delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(avail.id);
                  }}
                />
              </div>
            ),
          },
        ]
      : []),
  ];

  if (showCompanyPicker) {
    return (
      <CompanyPicker
        title="Select company for Availability"
        onSelectCompany={setCompanyId}
      />
    );
  }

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
    <div className={LAYOUT_SPACING.sectionGap}>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Employee Availability</h1>
        {session?.role === 'SUPERADMIN' && companyId && (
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
          placeholder="Search by employee, type, or date..."
          className="flex-1 min-w-0"
        />
        {canEdit && (
          <Button onClick={handleCreate}>
            <FiPlus className="mr-2 h-4 w-4" />
            Create Availability
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading availability..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={filteredAvailability}
            columns={columns}
            emptyMessage="No availability entries found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingAvailability ? 'Edit Availability' : 'Create Availability'}
        size="md"
        closeOnBackdropClick={false}
      >
        <AvailabilityForm
          availability={editingAvailability || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete availability"
        message="Are you sure you want to delete this availability entry?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
