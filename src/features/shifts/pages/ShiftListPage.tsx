import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiUsers } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Table } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { shiftService } from '../../../services/shift.service';
import { locationService } from '../../../services/location.service';
import { useSession } from '../../auth/hooks/useSession';
import type { ShiftInstanceResponseDto } from '../../../types/api.types';
import toast from 'react-hot-toast';
import { ShiftAssignmentModal } from '../components/ShiftAssignmentModal';
import { ShiftFormModal } from '../components/ShiftFormModal';

export function ShiftListPage() {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const companyId = session?.companyId;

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

  const deleteMutation = useMutation({
    mutationFn: (id: number) => shiftService.deleteShiftInstance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast.success('Shift deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to delete shift');
    },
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

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this shift?')) return;
    deleteMutation.mutate(id);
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (time: string) => {
    return time;
  };

  const columns = [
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
            Assigned: {shift.assignedEmployeesCount} / Required: {shift.requiredEmployees}
          </div>
          {shift.idealEmployees && (
            <div className="text-gray-500">Ideal: {shift.idealEmployees}</div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (shift: ShiftInstanceResponseDto) => {
        const isFullyStaffed = shift.assignedEmployeesCount >= shift.requiredEmployees;
        const isOverStaffed = shift.idealEmployees
          ? shift.assignedEmployeesCount > shift.idealEmployees
          : false;
        const isUnderStaffed = shift.assignedEmployeesCount < shift.requiredEmployees;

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
    {
      key: 'actions',
      header: 'Actions',
      render: (shift: ShiftInstanceResponseDto) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAssign(shift);
            }}
            className="text-green-600 hover:text-green-800"
            title="Assign employees"
          >
            <FiUsers className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(shift);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FiEdit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(shift.id);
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
        <h1 className="text-2xl font-bold text-gray-900">Shifts</h1>
        <Button onClick={handleCreate}>
          <FiPlus className="mr-2 h-4 w-4" />
          Create Shift
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Location
          </label>
          <select
            value={locationFilter || 0}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              const value = Number(e.target.value);
              setLocationFilter(value === 0 ? undefined : value);
            }}
            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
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
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-2 text-gray-500">Loading shifts...</p>
        </div>
      ) : (
        <>
          <Table
            data={data?.content || []}
            columns={columns}
            emptyMessage="No shifts found"
          />

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {data.number * data.size + 1} to{' '}
                {Math.min((data.number + 1) * data.size, data.totalElements)} of{' '}
                {data.totalElements} shifts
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

      {/* Shift Form Modal */}
      <ShiftFormModal
        isOpen={isShiftModalOpen}
        onClose={handleShiftModalClose}
        shift={editingShift || undefined}
      />

      {/* Assignment Modal */}
      {selectedShift && (
        <ShiftAssignmentModal
          isOpen={isAssignmentModalOpen}
          onClose={handleAssignmentModalClose}
          shift={selectedShift}
        />
      )}
    </div>
  );
}
