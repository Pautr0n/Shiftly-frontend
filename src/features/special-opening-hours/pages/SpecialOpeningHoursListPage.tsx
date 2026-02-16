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
import { SpecialOpeningHoursForm } from '../components/SpecialOpeningHoursForm';
import { specialOpeningHoursService } from '../../../services/specialOpeningHours.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { SpecialOpeningHoursResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';
import { formatDate, formatTime } from '@/utils/date.utils';

export function SpecialOpeningHoursListPage() {
  const { session } = useSession();
  const canEdit = useCanEdit();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSpecialHours, setEditingSpecialHours] =
    useState<SpecialOpeningHoursResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['special-opening-hours', page, size, search, companyId],
    queryFn: () =>
      specialOpeningHoursService.getSpecialOpeningHours({
        page,
        size,
        companyId: companyId ?? undefined,
      }),
    enabled: !!companyId,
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

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await specialOpeningHoursService.deleteSpecialOpeningHours(deleteConfirmId);
      toast.success('Special opening hours deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete special opening hours'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingSpecialHours(null);
    refetch();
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
          {formatTime(hours.openTime)} - {formatTime(hours.closeTime)}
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
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (hours: SpecialOpeningHoursResponseDto) => (
              <div className="flex items-center gap-2">
                <ActionButton
                  variant="edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(hours);
                  }}
                />
                <ActionButton
                  variant="delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(hours.id);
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
        title="Select company for Special Opening Hours"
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
        <h1 className="text-2xl font-bold text-gray-900">Special Opening Hours</h1>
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
            Create Special Hours
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading special opening hours..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={filteredSpecialHours}
            columns={columns}
            emptyMessage="No special opening hours found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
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
        closeOnBackdropClick={false}
      >
        <SpecialOpeningHoursForm
          specialOpeningHours={editingSpecialHours || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete special opening hours"
        message="Are you sure you want to delete this special opening hours?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
