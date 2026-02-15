import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { ActionButton } from '../../../components/ui/ActionButton';
import { CompanyForm } from '../components/CompanyForm';
import { companyService } from '../../../services/company.service';
import type { CompanyResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import toast from 'react-hot-toast';

export function CompanyListPage() {
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyResponseDto | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['companies', page, size, search],
    queryFn: () =>
      companyService.getCompanies({
        page,
        size,
        name: search || undefined,
      }),
  });

  const handleCreate = () => {
    setEditingCompany(null);
    setIsModalOpen(true);
  };

  const handleEdit = (company: CompanyResponseDto) => {
    setEditingCompany(company);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await companyService.deleteCompany(deleteConfirmId);
      toast.success('Company deleted successfully');
      setDeleteConfirmId(null);
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete company'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActive = async (company: CompanyResponseDto) => {
    try {
      if (company.isActive) {
        await companyService.deactivateCompany(company.id);
        toast.success('Company deactivated successfully');
      } else {
        await companyService.activateCompany(company.id);
        toast.success('Company activated successfully');
      }
      refetch();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to update company status'));
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingCompany(null);
    refetch();
  };

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (company: CompanyResponseDto) => (
        <div>
          <div className="font-medium">{company.name}</div>
          {company.legalName && (
            <div className="text-sm text-gray-500">{company.legalName}</div>
          )}
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (company: CompanyResponseDto) => (
        <div className="text-sm">{company.email}</div>
      ),
    },
    {
      key: 'taxId',
      header: 'Tax ID',
      render: (company: CompanyResponseDto) => (
        <div className="text-sm font-mono">{company.taxId}</div>
      ),
    },
    {
      key: 'country',
      header: 'Country',
      render: (company: CompanyResponseDto) => (
        <div className="text-sm">{company.country || '-'}</div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (company: CompanyResponseDto) => (
        <Badge variant={company.isActive ? 'success' : 'danger'}>
          {company.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (company: CompanyResponseDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleActive(company);
            }}
            className={`${
              company.isActive
                ? 'text-orange-600 hover:text-orange-800'
                : 'text-green-600 hover:text-green-800'
            }`}
            title={company.isActive ? 'Deactivate' : 'Activate'}
          >
            {company.isActive ? (
              <FiXCircle className="h-4 w-4" />
            ) : (
              <FiCheckCircle className="h-4 w-4" />
            )}
          </button>
          <ActionButton
            variant="edit"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(company);
            }}
          />
          <ActionButton
            variant="delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteClick(company.id);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <h1 className="text-2xl font-bold text-gray-900">Companies</h1>

      <div className={`flex items-center ${LAYOUT_SPACING.toolbarGap} ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name..."
          className="flex-1 min-w-0"
        />
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Company
        </Button>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading companies..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={data?.content || []}
            columns={columns}
            emptyMessage="No companies found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingCompany ? 'Edit Company' : 'Create Company'}
        size="lg"
        closeOnBackdropClick={false}
      >
        <CompanyForm
          company={editingCompany || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete company"
        message="Are you sure you want to delete this company? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
