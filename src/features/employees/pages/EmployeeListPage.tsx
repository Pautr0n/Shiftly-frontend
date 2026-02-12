import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiSearch, FiEdit, FiTrash2 } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { EmployeeForm } from '../components/EmployeeForm';
import { employeeService } from '../../../services/employee.service';
import type { EmployeeResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';

export function EmployeeListPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponseDto | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['employees', page, size, search],
    queryFn: () =>
      employeeService.getEmployees({
        page,
        size,
        name: search || undefined,
      }),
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
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(employee);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(employee.id!);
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
        <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Employee
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading employees...</p>
        </div>
      ) : (
        <>
          <Table
            data={data?.content || []}
            columns={columns}
            onRowClick={(employee) => navigate(`/employees/${employee.id}`)}
            emptyMessage="No employees found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} employees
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
        title={editingEmployee ? 'Edit Employee' : 'Create Employee'}
        size="lg"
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
