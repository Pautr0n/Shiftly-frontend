import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiCheckCircle, FiXCircle, FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { ActionButton } from '../../../components/ui/ActionButton';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { ShiftTemplateForm } from '../components/ShiftTemplateForm';
import { shiftTemplateService } from '../../../services/shiftTemplate.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { ShiftTemplateResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';
import { formatTime } from '@/utils/date.utils';

export function ShiftTemplateListPage() {
  const { session } = useSession();
  const canEdit = useCanEdit();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ShiftTemplateResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['shift-templates', page, size, search, companyId],
    queryFn: () =>
      shiftTemplateService.getShiftTemplates({
        page,
        size,
      }),
    enabled: !!companyId,
  });

  // Filter by search term
  const filteredTemplates =
    data?.content.filter(
      (template) =>
        template.locationName.toLowerCase().includes(search.toLowerCase()) ||
        template.description?.toLowerCase().includes(search.toLowerCase())
    ) || [];

  const handleCreate = () => {
    setEditingTemplate(null);
    setIsModalOpen(true);
  };

  const handleEdit = (template: ShiftTemplateResponseDto) => {
    setEditingTemplate(template);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await shiftTemplateService.deleteShiftTemplate(deleteConfirmId);
      toast.success('Shift template deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete shift template'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActive = async (template: ShiftTemplateResponseDto) => {
    try {
      if (template.isActive) {
        await shiftTemplateService.deactivateShiftTemplate(template.id);
        toast.success('Shift template deactivated successfully');
      } else {
        await shiftTemplateService.activateShiftTemplate(template.id);
        toast.success('Shift template activated successfully');
      }
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to update shift template status'));
    }
  };

  if (showCompanyPicker) {
    return (
      <CompanyPicker
        title="Select company for Shift Templates"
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

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingTemplate(null);
    refetch();
  };


  const columns = [
    {
      key: 'location',
      header: 'Location',
      render: (template: ShiftTemplateResponseDto) => (
        <div className="font-medium">{template.locationName}</div>
      ),
    },
    {
      key: 'time',
      header: 'Time',
      render: (template: ShiftTemplateResponseDto) => (
        <div className="text-sm">
          {formatTime(template.startTime)} - {formatTime(template.endTime)}
        </div>
      ),
    },
    {
      key: 'employees',
      header: 'Employees',
      render: (template: ShiftTemplateResponseDto) => (
        <div className="text-sm">
          Required: {template.requiredEmployees ?? template.totalRequiredEmployees ?? 0}
          {template.idealEmployees && ` / Ideal: ${template.idealEmployees}`}
        </div>
      ),
    },
    {
      key: 'positions',
      header: 'Positions',
      render: (template: ShiftTemplateResponseDto) => (
        <div className="flex flex-wrap gap-1">
          {template.requiredPositions.map((pos, idx) => (
            <Badge key={idx} variant="info">
              {pos.positionName} ({pos.requiredCount})
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'languages',
      header: 'Languages',
      render: (template: ShiftTemplateResponseDto) => (
        <div className="flex flex-wrap gap-1">
          {template.requiredLanguageRequirements?.length
            ? template.requiredLanguageRequirements.map((r, idx) => (
                <Badge key={idx} variant="default">
                  {r.languageName} ({r.requiredCount})
                </Badge>
              ))
            : (template.requiredLanguages ?? []).map((lang, idx) => (
                <Badge key={idx} variant="default">
                  {lang}
                </Badge>
              ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (template: ShiftTemplateResponseDto) => (
        <Badge variant={template.isActive ? 'success' : 'danger'}>
          {template.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (template: ShiftTemplateResponseDto) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleActive(template);
                  }}
                  className={`${
                    template.isActive
                      ? 'text-orange-600 hover:text-orange-800'
                      : 'text-green-600 hover:text-green-800'
                  }`}
                  title={template.isActive ? 'Deactivate' : 'Activate'}
                >
                  {template.isActive ? (
                    <FiXCircle className="h-4 w-4" />
                  ) : (
                    <FiCheckCircle className="h-4 w-4" />
                  )}
                </button>
                <ActionButton
                  variant="edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(template);
                  }}
                />
                <ActionButton
                  variant="delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(template.id);
                  }}
                />
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Shift Templates</h1>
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
          placeholder="Search by location or description..."
          className="flex-1 min-w-0"
        />
        {canEdit && (
          <Button onClick={handleCreate}>
            <FiPlus className="mr-2 h-4 w-4" />
            Create Template
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading shift templates..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={filteredTemplates}
            columns={columns}
            emptyMessage="No shift templates found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingTemplate ? 'Edit Shift Template' : 'Create Shift Template'}
        size="xl"
        closeOnBackdropClick={false}
      >
        <ShiftTemplateForm
          shiftTemplate={editingTemplate || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete shift template"
        message="Are you sure you want to delete this shift template?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
