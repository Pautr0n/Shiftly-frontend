import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiX, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { shiftService } from '@/services/shift.service';
import { employeeService } from '@/services/employee.service';
import { useSession } from '@/features/auth/hooks/useSession';
import { useCanEdit } from '@/features/auth/hooks/useCanEdit';
import { getApiErrorMessage } from '@/utils/errorUtils';
import toast from 'react-hot-toast';
import type { ShiftInstanceResponseDto } from '@/types/api.types';
import { formatDate } from '@/utils/date.utils';

interface ShiftAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift: ShiftInstanceResponseDto;
}

export function ShiftAssignmentModal({
  isOpen,
  onClose,
  shift,
}: ShiftAssignmentModalProps) {
  const { session } = useSession();
  const canEdit = useCanEdit();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);
  const [removeConfirmId, setRemoveConfirmId] = useState<number | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  // Fetch assignments for this shift
  const { data: assignments, refetch: refetchAssignments } = useQuery({
    queryKey: ['shift-assignments', shift.id],
    queryFn: () => shiftService.getShiftAssignments(shift.id),
  });

  // Fetch available employees
  const { data: employees } = useQuery({
    queryKey: ['employees', companyId],
    queryFn: () =>
      employeeService.getEmployees({
        companyId: companyId!,
        size: 1000,
      }),
    enabled: !!companyId,
  });

  const assignMutation = useMutation({
    mutationFn: (employeeId: number) =>
      shiftService.assignEmployee({
        shiftInstanceId: shift.id,
        employeeId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shift-assignments', shift.id] });
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Employee assigned successfully');
      setSelectedEmployeeId(null);
      refetchAssignments();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to assign employee'));
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (assignmentId: number) =>
      shiftService.confirmAssignment(assignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shift-assignments', shift.id] });
      toast.success('Assignment confirmed');
      refetchAssignments();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to confirm assignment'));
    },
  });

  const handleAssign = () => {
    if (selectedEmployeeId) {
      assignMutation.mutate(selectedEmployeeId);
    }
  };

  const handleRemoveClick = (assignmentId: number) => setRemoveConfirmId(assignmentId);

  const handleRemoveConfirm = async () => {
    if (removeConfirmId === null) return;
    setIsRemoving(true);
    try {
      await shiftService.removeAssignment(removeConfirmId);
      toast.success('Assignment removed successfully');
      setRemoveConfirmId(null);
      queryClient.invalidateQueries({ queryKey: ['shift-assignments', shift.id] });
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      refetchAssignments();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to remove assignment'));
    } finally {
      setIsRemoving(false);
    }
  };

  const handleConfirm = (assignmentId: number) => {
    confirmMutation.mutate(assignmentId);
  };

  // Get assigned employee IDs
  const assignedEmployeeIds = assignments?.map((a) => a.employeeId) || [];

  // Filter out already assigned employees
  const availableEmployees =
    employees?.content.filter((e) => !assignedEmployeeIds.includes(e.id!)) || [];


  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assign Employees - ${formatDate(shift.date)}`}
      size="lg"
      closeOnBackdropClick={false}
    >
      <div className="space-y-4">
        {/* Shift Info */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="font-medium">Location:</span> {shift.locationName}
            </div>
            <div>
              <span className="font-medium">Time:</span> {shift.startTime} -{' '}
              {shift.endTime}
            </div>
            <div>
              <span className="font-medium">Required:</span> {shift.requiredEmployees}
            </div>
            <div>
              <span className="font-medium">Assigned:</span>{' '}
              {(shift.assignedEmployeesCount ?? shift.assignedEmployees) ?? 0}
            </div>
          </div>
        </div>

        {/* Requirements breakdown */}
        {((shift.positionRequirementStatus?.length ?? 0) > 0 || (shift.languageRequirementStatus?.length ?? 0) > 0) && (
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-2">Requirements</h3>
            <div className="space-y-3 text-sm">
              {shift.positionRequirementStatus && shift.positionRequirementStatus.length > 0 && (
                <div>
                  <div className="font-medium text-gray-700 mb-1">Positions</div>
                  <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                    {shift.positionRequirementStatus.map((p) => (
                      <li key={p.positionId}>
                        {p.positionName}: {p.assignedCount}/{p.requiredCount}
                        {p.idealCount != null ? ` (ideal ${p.idealCount})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {shift.languageRequirementStatus && shift.languageRequirementStatus.length > 0 && (
                <div>
                  <div className="font-medium text-gray-700 mb-1">Languages</div>
                  <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                    {shift.languageRequirementStatus.map((l) => (
                      <li key={l.languageId}>
                        {l.languageName}: {l.assignedCount}/{l.requiredCount}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Assign New Employee */}
        {canEdit && (
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-2">Assign Employee</h3>
            <div className="flex gap-2">
              <select
                value={selectedEmployeeId || ''}
                onChange={(e) =>
                  setSelectedEmployeeId(e.target.value ? Number(e.target.value) : null)
                }
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Select employee...</option>
                {availableEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} {emp.surname}
                  </option>
                ))}
              </select>
              <Button
                onClick={handleAssign}
                disabled={!selectedEmployeeId || assignMutation.isPending}
                isLoading={assignMutation.isPending}
              >
                Assign
              </Button>
            </div>
          </div>
        )}

        {/* Current Assignments */}
        <div className="border-t pt-4">
          <h3 className="text-sm font-medium mb-2">
            Assigned Employees ({assignments?.length || 0})
          </h3>
          {!assignments || assignments.length === 0 ? (
            <p className="text-sm text-gray-500">No employees assigned yet.</p>
          ) : (
            <div className="space-y-2">
              {assignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {assignment.employeeName}
                      </span>
                      {assignment.isConfirmed ? (
                        <Badge variant="success" className="text-xs">
                          <FiCheckCircle className="mr-1 h-3 w-3" />
                          Confirmed
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="text-xs">
                          Pending
                        </Badge>
                      )}
                    </div>
                    {assignment.warnings && assignment.warnings.length > 0 && (
                      <div className="mt-1 flex items-start gap-1">
                        <FiAlertCircle className="h-3 w-3 text-yellow-600 mt-0.5" />
                        <div className="text-xs text-yellow-700">
                          {assignment.warnings.join(', ')}
                        </div>
                      </div>
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      Assigned: {new Date(assignment.assignedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!assignment.isConfirmed && canEdit && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleConfirm(assignment.id)}
                        isLoading={confirmMutation.isPending}
                      >
                        Confirm
                      </Button>
                    )}
                    {canEdit && (
                      <button
                        onClick={() => handleRemoveClick(assignment.id)}
                        className="text-red-600 hover:text-red-800"
                        disabled={isRemoving}
                      >
                        <FiX className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>

    <ConfirmDialog
      isOpen={removeConfirmId !== null}
      onClose={() => setRemoveConfirmId(null)}
      onConfirm={handleRemoveConfirm}
      title="Remove assignment"
      message="Are you sure you want to remove this assignment?"
      confirmLabel="Remove"
      cancelLabel="Cancel"
      variant="danger"
      isLoading={isRemoving}
    />
    </>
  );
}
