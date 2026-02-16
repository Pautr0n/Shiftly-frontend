import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiPlus, FiArrowLeft, FiCalendar } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { ActionButton } from '../../../components/ui/ActionButton';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { shiftService } from '../../../services/shift.service';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { ShiftInstanceResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';
import { ShiftAssignmentModal } from '../components/ShiftAssignmentModal';
import { ShiftFormModal } from '../components/ShiftFormModal';
import { ScheduleRangeModal } from '../components/ScheduleRangeModal';
import { formatDate, formatTime } from '@/utils/date.utils';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

function shiftAssignedCount(shift: ShiftInstanceResponseDto): number {
  return shift.assignedEmployeesCount ?? shift.assignedEmployees ?? 0;
}

function requirementsTooltipTitle(shift: ShiftInstanceResponseDto): string {
  const pos = shift.positionRequirementStatus ?? [];
  const lang = shift.languageRequirementStatus ?? [];
  const posLines =
    pos.length === 0
      ? ['Positions: —']
      : [
          'Positions:',
          ...pos.map(
            (p) =>
              `  ${p.positionName}: ${p.assignedCount}/${p.requiredCount}${p.idealCount != null ? ` (ideal ${p.idealCount})` : ''}`
          ),
        ];
  const langLines =
    lang.length === 0
      ? ['Languages: —']
      : [
          'Languages:',
          ...lang.map((l) => `  ${l.languageName}: ${l.assignedCount}/${l.requiredCount}`),
        ];
  return [...posLines, '', ...langLines].join('\n');
}

function requirementsSummary(shift: ShiftInstanceResponseDto): string {
  const pos = shift.positionRequirementStatus ?? [];
  const lang = shift.languageRequirementStatus ?? [];
  const posStr =
    pos.length === 0
      ? '—'
      : `${pos.reduce((s, p) => s + p.assignedCount, 0)}/${pos.reduce((s, p) => s + p.requiredCount, 0)} pos`;
  const langStr =
    lang.length === 0
      ? '—'
      : `${lang.reduce((s, l) => s + l.assignedCount, 0)}/${lang.reduce((s, l) => s + l.requiredCount, 0)} lang`;
  return [posStr, langStr].filter(Boolean).join(', ');
}

export function ShiftListPage() {
  const { session } = useSession();
  const canEdit = useCanEdit();
  const queryClient = useQueryClient();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState<number | undefined>(undefined);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<ShiftInstanceResponseDto | null>(null);
  const [selectedShift, setSelectedShift] = useState<ShiftInstanceResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isScheduleRangeModalOpen, setIsScheduleRangeModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Fetch locations
  const { data: locations } = useQuery({
    queryKey: ['locations', companyId],
    queryFn: () => locationService.getLocationsByCompany(companyId!),
    enabled: !!companyId,
  });

  // Fetch shifts
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['shifts', page, size, locationFilter, startDate, endDate, companyId],
    queryFn: () =>
      shiftService.getShiftInstances({
        page,
        size,
        locationId: locationFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    enabled: !!companyId,
  });

  const handleCreate = () => {
    setEditingShift(null);
    setIsShiftModalOpen(true);
  };

  const handleEdit = (shift: ShiftInstanceResponseDto) => {
    setEditingShift(shift);
    setIsShiftModalOpen(true);
  };

  const handleAssign = (shift: ShiftInstanceResponseDto) => {
    setSelectedShift(shift);
    setIsAssignmentModalOpen(true);
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await shiftService.deleteShiftInstance(deleteConfirmId);
      toast.success('Shift deleted successfully');
      setDeleteConfirmId(null);
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete shift'));
    } finally {
      setIsDeleting(false);
    }
  };

  const currentPageIds = (data?.content ?? []).map((s) => s.id);
  const allSelectedOnPage =
    currentPageIds.length > 0 &&
    currentPageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allSelectedOnPage) {
      setSelectedIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...currentPageIds])]);
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedIds.length === 0) return;
    setIsBulkDeleting(true);
    try {
      await shiftService.deleteShiftInstancesBulk(selectedIds);
      toast.success(`${selectedIds.length} shift(s) deleted successfully`);
      setSelectedIds([]);
      setBulkDeleteConfirm(false);
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete shifts'));
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleShiftModalClose = () => {
    setIsShiftModalOpen(false);
    setEditingShift(null);
    refetch();
  };

  const handleAssignmentModalClose = () => {
    setIsAssignmentModalOpen(false);
    setSelectedShift(null);
    refetch();
  };

  const columns = [
    ...(canEdit
      ? [
          {
            key: 'select',
            header: '',
            render: (shift: ShiftInstanceResponseDto) => (
              <input
                type="checkbox"
                checked={selectedIds.includes(shift.id)}
                onChange={() => toggleSelectOne(shift.id)}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Select shift ${shift.id}`}
                className="h-4 w-4 rounded border-gray-300"
              />
            ),
          },
        ]
      : []),
    {
      key: 'date',
      header: 'Date',
      render: (shift: ShiftInstanceResponseDto) => (
        <div>
          <div className="font-medium">{formatDate(shift.date)}</div>
          <div className="text-sm text-gray-500">
            {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (shift: ShiftInstanceResponseDto) => (
        <div>{shift.locationName}</div>
      ),
    },
    {
      key: 'employees',
      header: 'Employees',
      render: (shift: ShiftInstanceResponseDto) => (
        <div className="text-sm">
          <div>
            Assigned: {shiftAssignedCount(shift)} / Required: {shift.requiredEmployees}
          </div>
          {shift.idealEmployees != null && (
            <div className="text-gray-500">Ideal: {shift.idealEmployees}</div>
          )}
        </div>
      ),
    },
    {
      key: 'requirements',
      header: 'Requirements',
      render: (shift: ShiftInstanceResponseDto) => {
        const summary = requirementsSummary(shift);
        const title = requirementsTooltipTitle(shift);
        return (
          <span
            className="text-sm text-gray-600 cursor-help"
            title={title}
          >
            {summary}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (shift: ShiftInstanceResponseDto) => {
        const assigned = shiftAssignedCount(shift);
        const isFullyStaffed = assigned >= shift.requiredEmployees;
        const isOverStaffed = shift.idealEmployees != null
          ? assigned > shift.idealEmployees
          : false;
        const isUnderStaffed = assigned < shift.requiredEmployees;

        let variant: 'success' | 'warning' | 'danger' | 'info' = 'info';
        let label = 'Incomplete';

        if (isFullyStaffed && !isOverStaffed) {
          variant = 'success';
          label = 'Complete';
        } else if (isOverStaffed) {
          variant = 'warning';
          label = 'Over-staffed';
        } else if (isUnderStaffed) {
          variant = 'danger';
          label = 'Under-staffed';
        }

        return <Badge variant={variant}>{label}</Badge>;
      },
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (shift: ShiftInstanceResponseDto) => (
              <div className="flex items-center gap-2">
                <ActionButton
                  variant="assign"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAssign(shift);
                  }}
                />
                <ActionButton
                  variant="edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(shift);
                  }}
                />
                <ActionButton
                  variant="delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(shift.id);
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
        title="Select company for Shifts"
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
      {/* Page Title and Action */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-gray-900">Shifts</h1>
          {session?.role === 'SUPERADMIN' && companyId && (
            <Button variant="secondary" size="sm" onClick={clearCompanyId}>
              <FiArrowLeft className="mr-2 h-4 w-4" />
              Change company
            </Button>
          )}
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setIsScheduleRangeModalOpen(true)}
            >
              <FiCalendar className="mr-2 h-4 w-4" />
              Schedule range
            </Button>
            <Button onClick={handleCreate}>
              <FiPlus className="mr-2 h-4 w-4" />
              Create Shift
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className={`grid grid-cols-1 md:grid-cols-4 gap-4 p-6 bg-gray-50 rounded-lg ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search..."
          alignWithLabels={true}
        />

        <div className="flex flex-col gap-2">
          <label className="block text-sm font-medium text-[#6B7280]">
            Location
          </label>
          <select
            value={locationFilter || 0}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              const value = Number(e.target.value);
              setLocationFilter(value === 0 ? undefined : value);
            }}
            className="flex w-full rounded-lg border border-[#D1D5DB] bg-white px-4 py-3 text-base"
          >
            <option value={0}>All Locations</option>
            {locations?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Start Date"
          type="date"
          value={startDate}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setStartDate(e.target.value)
          }
        />

        <Input
          label="End Date"
          type="date"
          value={endDate}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setEndDate(e.target.value)
          }
        />
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading shifts..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          {canEdit && (data?.content?.length ?? 0) > 0 && (
            <div className="flex flex-wrap items-center gap-4 mb-3">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allSelectedOnPage}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-gray-300"
                />
                Select all (current page)
              </label>
              {selectedIds.length > 0 && (
                <>
                  <span className="text-sm text-gray-600">
                    {selectedIds.length} selected
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedIds([])}
                  >
                    Clear selection
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setBulkDeleteConfirm(true)}
                  >
                    Delete selected
                  </Button>
                </>
              )}
            </div>
          )}
          <Table
            data={data?.content || []}
            columns={columns}
            emptyMessage="No shifts found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <ShiftFormModal
        isOpen={isShiftModalOpen}
        onClose={handleShiftModalClose}
        shift={editingShift || undefined}
      />

      <ScheduleRangeModal
        isOpen={isScheduleRangeModalOpen}
        onClose={() => setIsScheduleRangeModalOpen(false)}
      />

      {/* Assignment Modal */}
      {selectedShift && (
        <ShiftAssignmentModal
          isOpen={isAssignmentModalOpen}
          onClose={handleAssignmentModalClose}
          shift={selectedShift}
        />
      )}

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete shift"
        message="Are you sure you want to delete this shift?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />

      <ConfirmDialog
        isOpen={bulkDeleteConfirm}
        onClose={() => setBulkDeleteConfirm(false)}
        onConfirm={handleBulkDeleteConfirm}
        title="Delete selected shifts"
        message={`Are you sure you want to delete ${selectedIds.length} shift(s)?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isBulkDeleting}
      />
    </div>
  );
}
