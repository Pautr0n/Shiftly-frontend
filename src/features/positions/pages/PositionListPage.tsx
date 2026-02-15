import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiPlus, FiEdit, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Modal } from '../../../components/ui/Modal';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { CompanyPicker } from '../../../components/CompanyPicker';
import { positionService } from '../../../services/position.service';
import { useSession } from '../../auth/hooks/useSession';
import { useEffectiveCompanyId } from '../../auth/hooks/useEffectiveCompanyId';
import toast from 'react-hot-toast';
import type { PositionDto } from '../../../types/api.types';
import { LAYOUT_SPACING } from '@/utils/constants';
import { getApiErrorMessage } from '@/utils/errorUtils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export function PositionListPage() {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const { effectiveCompanyId, showCompanyPicker, setCompanyId, clearCompanyId } = useEffectiveCompanyId();
  const companyId = effectiveCompanyId;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<PositionDto | null>(null);
  const [positionName, setPositionName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: positions, isLoading } = useQuery({
    queryKey: ['positions', companyId],
    queryFn: () => positionService.getPositionsByCompany(companyId!),
    enabled: !!companyId,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) =>
      positionService.createPosition(name, companyId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['positions'] });
      toast.success('Position created successfully');
      setIsModalOpen(false);
      setPositionName('');
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to create position'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      positionService.updatePosition(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['positions'] });
      toast.success('Position updated successfully');
      setIsModalOpen(false);
      setEditingPosition(null);
      setPositionName('');
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update position'));
    },
  });

  const handleCreate = () => {
    setEditingPosition(null);
    setPositionName('');
    setIsModalOpen(true);
  };

  const handleEdit = (position: PositionDto) => {
    setEditingPosition(position);
    setPositionName(position.name);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId === null) return;
    setIsDeleting(true);
    try {
      await positionService.deletePosition(deleteConfirmId);
      queryClient.invalidateQueries({ queryKey: ['positions'] });
      toast.success('Position deleted successfully');
      setDeleteConfirmId(null);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to delete position'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!positionName.trim()) {
      toast.error('Position name is required');
      return;
    }

    if (editingPosition) {
      updateMutation.mutate({ id: editingPosition.id, name: positionName });
    } else {
      createMutation.mutate(positionName);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Position Name',
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (position: PositionDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleEdit(position)}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDeleteClick(position.id)}
            className="text-red-600 hover:text-red-800"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  if (showCompanyPicker) {
    return (
      <CompanyPicker
        title="Select company for Positions"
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
        <h1 className="text-2xl font-bold text-gray-900">Positions</h1>
        {session?.role === 'SUPERADMIN' && companyId && (
          <Button variant="secondary" size="sm" onClick={clearCompanyId}>
            <FiArrowLeft className="mr-2 h-4 w-4" />
            Change company
          </Button>
        )}
      </div>

      <div className={`flex items-center justify-end ${LAYOUT_SPACING.toolbarBottomPadding}`}>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Position
        </Button>
      </div>

      {isLoading ? (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <LoadingSpinner message="Loading positions..." />
        </div>
      ) : (
        <div className={LAYOUT_SPACING.dataContainerMt}>
          <Table
            data={positions || []}
            columns={columns}
            emptyMessage="No positions found"
          />
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPosition(null);
          setPositionName('');
        }}
        title={editingPosition ? 'Edit Position' : 'Create Position'}
        closeOnBackdropClick={false}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Position Name"
            value={positionName}
            onChange={(e) => setPositionName(e.target.value)}
            placeholder="e.g., Cashier, Manager"
            required
          />
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsModalOpen(false);
                setEditingPosition(null);
                setPositionName('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editingPosition ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete position"
        message="Are you sure you want to delete this position?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
