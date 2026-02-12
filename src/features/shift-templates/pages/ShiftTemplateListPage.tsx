import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { ShiftTemplateForm } from '../components/ShiftTemplateForm';
import { shiftTemplateService } from '../../../services/shiftTemplate.service';
import { useSession } from '../../auth/hooks/useSession';
import type { ShiftTemplateResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';
import { formatTime } from '../../../utils/date.utils';

export function ShiftTemplateListPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ShiftTemplateResponseDto | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['shift-templates', page, size, search, companyId],
    queryFn: () =>
      shiftTemplateService.getShiftTemplates({
        page,
        size,
        locationId: companyId ? undefined : undefined, // Filter by company's locations if needed
      }),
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

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this shift template?')) return;

    try {
      await shiftTemplateService.deleteShiftTemplate(id);
      toast.success('Shift template deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete shift template');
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
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update shift template status');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingTemplate(null);
    refetch();
  };

  const formatTime = (time: string) => {
    // Assuming time is in HH:mm format
    return time;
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
          Required: {template.requiredEmployees}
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
          {template.requiredLanguages.map((lang, idx) => (
            <Badge key={idx} variant="default">
              {lang.code}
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
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(template);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(template.id);
            }}
            className="text-red-600 hover:text-red-800"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Shift Templates</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Template
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by location or description..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading shift templates...</p>
        </div>
      ) : (
        <>
          <Table
            data={filteredTemplates}
            columns={columns}
            emptyMessage="No shift templates found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} templates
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
        title={editingTemplate ? 'Edit Shift Template' : 'Create Shift Template'}
        size="xl"
      >
        <ShiftTemplateForm
          shiftTemplate={editingTemplate || undefined}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
}
