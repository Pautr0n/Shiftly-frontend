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
import { BlackoutDayForm } from '../components/BlackoutDayForm';
import { blackoutDayService } from '../../../services/blackoutDay.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { BlackoutDayResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';
import { formatDate } from '@/utils/date.utils';

export function BlackoutDayListPage() {
  const { session } = useSession();
  const canEdit = useCanEdit();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlackoutDay, setEditingBlackoutDay] =
    useState<BlackoutDayResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['blackout-days', page, size, search, companyId],
    queryFn: () =>
      blackoutDayService.getBlackoutDays({
        page,
        size,
        companyId: companyId ?? undefined,
      }),
    enabled: !!companyId,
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

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await blackoutDayService.deleteBlackoutDay(deleteConfirmId);
      toast.success('Blackout day deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete blackout day'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingBlackoutDay(null);
    refetch();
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
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (day: BlackoutDayResponseDto) => (
              <div className="flex items-center gap-2">
                <ActionButton
                  variant="edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(day);
                  }}
                />
                <ActionButton
                  variant="delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(day.id);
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
        title="Select company for Blackout Days"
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
        <h1 className="text-2xl font-bold text-gray-900">Blackout Days</h1>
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
          placeholder="Search by date, location, or reason..."
          className="flex-1 min-w-0"
        />
        {canEdit && (
          <Button onClick={handleCreate}>
            <FiPlus className="mr-2 h-4 w-4" />
            Create Blackout Day
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading blackout days..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={filteredBlackoutDays}
            columns={columns}
            emptyMessage="No blackout days found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingBlackoutDay ? 'Edit Blackout Day' : 'Create Blackout Day'}
        size="md"
        closeOnBackdropClick={false}
      >
        <BlackoutDayForm
          blackoutDay={editingBlackoutDay || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete blackout day"
        message="Are you sure you want to delete this blackout day?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
