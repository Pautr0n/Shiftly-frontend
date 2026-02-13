import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { ActionButton } from '../../../components/ui/ActionButton';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { EmployeeForm } from '../components/EmployeeForm';
import { employeeService } from '../../../services/employee.service';
import { useSession } from '../../auth/hooks/useSession';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import type { EmployeeResponseDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '../../../utils/constants';
import toast from 'react-hot-toast';

export function EmployeeListPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId ?? session?.companyId ?? undefined;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponseDto | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['employees', page, size, search, companyId],
    queryFn: () =>
      employeeService.getEmployees({
        page,
        size,
        name: search || undefined,
        companyId: companyId ?? undefined,
      }),
    enabled: !!companyId,
  });

  const handleCreate = () => {
    setEditingEmployee(null);
    setIsModalOpen(true);
  };

  const handleEdit = (employee: EmployeeResponseDto) => {
    setEditingEmployee(employee);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    try {
      await employeeService.deleteEmployee(id);
      toast.success('Employee deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete employee');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingEmployee(null);
    refetch();
  };

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (employee: EmployeeResponseDto) => (
        <div>
          <div className="font-medium">
            {employee.name} {employee.surname}
          </div>
          {employee.email && (
            <div className="text-sm text-gray-500">{employee.email}</div>
          )}
        </div>
      ),
    },
    {
      key: 'linkedUser',
      header: 'Linked user',
      render: (employee: EmployeeResponseDto) =>
        employee.linkedUsername != null && employee.linkedUsername !== '' ? (
          <span className="text-gray-900">{employee.linkedUsername}</span>
        ) : (
          <span className="text-gray-400">No user</span>
        ),
    },
    {
      key: 'position',
      header: 'Position',
      render: (employee: EmployeeResponseDto) => (
        <Badge variant="info">{employee.position}</Badge>
      ),
    },
    {
      key: 'companies',
      header: 'Companies',
      render: (employee: EmployeeResponseDto) =>
        employee.companies.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {employee.companies.map((company, idx) => (
              <Badge key={idx} variant="default">
                {company}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-gray-400">-</span>
        ),
    },
    {
      key: 'locations',
      header: 'Locations',
      render: (employee: EmployeeResponseDto) =>
        employee.locations.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {employee.locations.slice(0, 2).map((location, idx) => (
              <Badge key={idx} variant="default">
                {location}
              </Badge>
            ))}
            {employee.locations.length > 2 && (
              <Badge variant="default">+{employee.locations.length - 2}</Badge>
            )}
          </div>
        ) : (
          <span className="text-gray-400">-</span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (employee: EmployeeResponseDto) => (
        <div className="flex items-center gap-2">
          <ActionButton
            variant="edit"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(employee);
            }}
          />
          <ActionButton
            variant="delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(employee.id!);
            }}
          />
        </div>
      ),
    },
  ];

  if (showCompanyPicker) {
    return (
      <CompanyPicker
        title="Select company for Employees"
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

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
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
          placeholder="Search by name or email..."
          className="flex-1 min-w-0"
        />
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Employee
        </Button>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading employees..." />
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={data?.content || []}
            columns={columns}
            onRowClick={(employee) => navigate(`/employees/${employee.id}`)}
            emptyMessage="No employees found"
          />

          {data && data.totalPages > 1 && (
            <Pagination data={data} onPageChange={(page) => setPage(page)} />
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title={editingEmployee ? 'Edit Employee' : 'Create Employee'}
        size="lg"
        closeOnBackdropClick={false}
      >
        <EmployeeForm
          employee={editingEmployee || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
