import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { LanguageForm } from '../components/LanguageForm';
import { languageService } from '../../../services/language.service';
import { useSession } from '../../auth/hooks/useSession';
import { useCanEdit } from '../../auth/hooks/useCanEdit';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { LanguageResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';

export function LanguageListPage() {
  const { session } = useSession();
  const canEdit = useCanEdit();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLanguage, setEditingLanguage] = useState<LanguageResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState('');

  const { data: languages, isLoading, refetch } = useQuery({
    queryKey: ['languages'],
    queryFn: () => languageService.getAllLanguages(),
  });

  // Filter languages by search term
  const filteredLanguages = languages?.filter(
    (language) =>
      language.code.toLowerCase().includes(search.toLowerCase()) ||
      language.name.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleCreate = () => {
    setEditingLanguage(null);
    setIsModalOpen(true);
  };

  const handleEdit = (language: LanguageResponseDto) => {
    setEditingLanguage(language);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await languageService.deleteLanguage(deleteConfirmId);
      toast.success('Language deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete language'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingLanguage(null);
    refetch();
  };

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (language: LanguageResponseDto) => (
        <Badge variant="info" className="font-mono">
          {language.code}
        </Badge>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (language: LanguageResponseDto) => (
        <div className="font-medium">{language.name}</div>
      ),
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (language: LanguageResponseDto) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(language);
                  }}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <FiEdit className="h-4 w-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(language.id);
                  }}
                  className="text-red-600 hover:text-red-800"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  if (showCompanyPicker) {
    return (
      <CompanyPicker
        title="Select company for Languages"
        onSelectCompany={setCompanyId}
      />
    );
  }

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Languages</h1>
        {session?.role === 'SUPERADMIN' && companyId && (
          <Button variant="secondary" size="sm" onClick={clearCompanyId}>
            <FiArrowLeft className="mr-2 h-4 w-4" />
            Change company
          </Button>
        )}
      </div>

      <div className={`flex items-center ${LAYOUT_SPACING.toolbarGap} ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        <div className="flex-1 min-w-0 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by code or name..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {canEdit && (
          <Button onClick={handleCreate}>
            <FiPlus className="mr-2 h-4 w-4" />
            Create Language
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading languages..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={filteredLanguages}
            columns={columns}
            emptyMessage="No languages found"
          />

          {filteredLanguages.length > 0 && (
            <p className="text-sm text-gray-500">
              Showing {filteredLanguages.length} language{filteredLanguages.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingLanguage ? 'Edit Language' : 'Create Language'}
        size="md"
        closeOnBackdropClick={false}
      >
        <LanguageForm
          language={editingLanguage || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete language"
        message="Are you sure you want to delete this language?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
