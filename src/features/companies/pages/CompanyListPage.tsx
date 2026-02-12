import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { CompanyForm } from '../components/CompanyForm';
import { companyService } from '../../../services/company.service';
import type { CompanyResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';

export function CompanyListPage() {
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyResponseDto | null>(null);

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

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this company?')) return;

    try {
      await companyService.deleteCompany(id);
      toast.success('Company deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete company');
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
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update company status');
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
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(company);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(company.id);
            }}
            className="text-red-600 hover:text-red-800"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Companies</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Company
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by name..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading companies...</p>
        </div>
      ) : (
        <>
          <Table
            data={data?.content || []}
            columns={columns}
            emptyMessage="No companies found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} companies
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
        title={editingCompany ? 'Edit Company' : 'Create Company'}
        size="lg"
      >
        <CompanyForm
          company={editingCompany || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
