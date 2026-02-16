import { useState, useMemo } from 'react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { useSession } from '../../auth/hooks/useSession';
import { shiftService } from '@/services/shift.service';
import { employeeService } from '@/services/employee.service';
import { locationService } from '@/services/location.service';
import { CompanyPicker } from '@/components/CompanyPicker';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type {
  LocationResponseDto,
  ShiftInstanceResponseDto,
  ShiftAssignmentResponseDto,
} from '@/types/api.types';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

/* ------------------------------------------------------------------ */
/*  Date helpers                                                       */
/* ------------------------------------------------------------------ */

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDayHeader(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatWeekRange(monday: Date): string {
  const sunday = addDays(monday, 6);
  const opts: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  };
  return `${monday.toLocaleDateString('en-US', opts)} — ${sunday.toLocaleDateString('en-US', opts)}`;
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface PlanningShift {
  instance: ShiftInstanceResponseDto;
  assignments: ShiftAssignmentResponseDto[];
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function PlanningPage() {
  const { session } = useSession();
  const role = session?.role;
  const companyId = session?.companyId;
  const userId = session?.userId;

  /* ---- state ---- */
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(
    role === 'SUPERADMIN' ? null : companyId ?? null,
  );
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));
  const [viewMode, setViewMode] = useState<'mine' | 'all'>('mine');

  /* ---- derived dates ---- */
  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  /* ---- 1. EMPLOYEE: resolve their employee record ---- */
  const { data: employeesPage, isLoading: isLoadingEmployees } = useQuery({
    queryKey: ['employees-planning', selectedCompanyId],
    queryFn: () =>
      employeeService.getEmployees({ companyId: selectedCompanyId!, size: 9999 }),
    enabled: role === 'EMPLOYEE' && !!selectedCompanyId,
  });

  const myEmployee = useMemo(() => {
    if (role !== 'EMPLOYEE' || !employeesPage) return null;
    return employeesPage.content.find((e) => e.userId === userId) ?? null;
  }, [role, employeesPage, userId]);

  /* ---- 2. Locations for the selected company ---- */
  const { data: companyLocations, isLoading: isLoadingLocations } = useQuery({
    queryKey: ['locations-planning', selectedCompanyId],
    queryFn: () => locationService.getLocationsByCompany(selectedCompanyId!),
    enabled: !!selectedCompanyId,
  });

  const availableLocations = useMemo((): LocationResponseDto[] => {
    if (!companyLocations) return [];
    if (role === 'EMPLOYEE' && myEmployee) {
      return companyLocations.filter((loc) =>
        myEmployee.locations.includes(loc.name),
      );
    }
    return companyLocations;
  }, [companyLocations, role, myEmployee]);

  /* ---- 3. Shift instances for the week ---- */
  const { data: shiftInstances, isLoading: isLoadingShifts } = useQuery({
    queryKey: [
      'planning-shifts',
      selectedLocationId,
      formatDate(weekStart),
      formatDate(weekEnd),
    ],
    queryFn: () =>
      shiftService.getShiftInstancesByLocationAndRange(
        selectedLocationId!,
        formatDate(weekStart),
        formatDate(weekEnd),
      ),
    enabled: !!selectedLocationId,
  });

  /* ---- 4. Assignments for each shift instance ---- */
  const assignmentQueries = useQueries({
    queries: (shiftInstances ?? []).map((shift) => ({
      queryKey: ['shift-assignments', shift.id],
      queryFn: () => shiftService.getShiftAssignments(shift.id),
    })),
  });

  const isLoadingAssignments = assignmentQueries.some((q) => q.isLoading);

  /* ---- 5. Group by day ---- */
  const planningByDay = useMemo((): Map<string, PlanningShift[]> => {
    const map = new Map<string, PlanningShift[]>();
    weekDays.forEach((day) => map.set(formatDate(day), []));

    if (!shiftInstances) return map;

    shiftInstances.forEach((instance, idx) => {
      const assignments = assignmentQueries[idx]?.data ?? [];
      const existing = map.get(instance.date) ?? [];
      existing.push({ instance, assignments });
      map.set(instance.date, existing);
    });

    map.forEach((shifts) =>
      shifts.sort((a, b) =>
        a.instance.startTime.localeCompare(b.instance.startTime),
      ),
    );

    return map;
  }, [shiftInstances, assignmentQueries, weekDays]);

  /* ---- 6. EMPLOYEE "mine" filter ---- */
  const displayByDay = useMemo((): Map<string, PlanningShift[]> => {
    if (role !== 'EMPLOYEE' || viewMode !== 'mine' || !myEmployee)
      return planningByDay;

    const filtered = new Map<string, PlanningShift[]>();
    planningByDay.forEach((shifts, date) => {
      filtered.set(
        date,
        shifts.filter((s) =>
          s.assignments.some((a) => a.employeeId === myEmployee.id),
        ),
      );
    });
    return filtered;
  }, [planningByDay, role, viewMode, myEmployee]);

  /* ---- navigation ---- */
  const goToPrevWeek = () => setWeekStart((prev) => addDays(prev, -7));
  const goToNextWeek = () => setWeekStart((prev) => addDays(prev, 7));
  const goToCurrentWeek = () => setWeekStart(getMonday(new Date()));

  /* ================================================================ */
  /*  RENDER                                                          */
  /* ================================================================ */

  if (role === 'SUPERADMIN' && !selectedCompanyId) {
    return <CompanyPicker title="Planning" onSelectCompany={setSelectedCompanyId} />;
  }

  if (role === 'EMPLOYEE') {
    if (isLoadingEmployees) {
      return (
        <div className="flex justify-center items-center py-16">
          <LoadingSpinner />
        </div>
      );
    }
    if (!myEmployee) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-lg text-gray-600">
            Your user account is not linked to any employee profile.
          </p>
          <p className="text-sm text-gray-400 mt-2">
            Please contact your manager to link your account.
          </p>
        </div>
      );
    }
  }

  const selectedLocation = availableLocations.find(
    (l) => l.id === selectedLocationId,
  );

  return (
    <div className="flex flex-col gap-6">
      {/* ---- Header ---- */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Planning</h1>
            {selectedLocation && (
              <p className="text-gray-500 mt-1">{selectedLocation.name}</p>
            )}
          </div>
          {role === 'SUPERADMIN' && (
            <button
              onClick={() => {
                setSelectedCompanyId(null);
                setSelectedLocationId(null);
              }}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Change company
            </button>
          )}
        </div>

        {/* ---- Controls row ---- */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label
              htmlFor="planning-location"
              className="text-sm font-medium text-gray-700"
            >
              Location:
            </label>
            {isLoadingLocations ? (
              <LoadingSpinner />
            ) : (
              <select
                id="planning-location"
                value={selectedLocationId ?? ''}
                onChange={(e) =>
                  setSelectedLocationId(
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a location</option>
                {availableLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {role === 'EMPLOYEE' && (
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('mine')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'mine'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                My Shifts
              </button>
              <button
                onClick={() => setViewMode('all')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'all'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                All Employees
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ---- Week navigation + calendar ---- */}
      {selectedLocationId ? (
        <>
          {/* Week navigator */}
          <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-4 py-3">
            <button
              onClick={goToPrevWeek}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Previous week"
            >
              <FiChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-900">
                {formatWeekRange(weekStart)}
              </span>
              <button
                onClick={goToCurrentWeek}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                Today
              </button>
            </div>
            <button
              onClick={goToNextWeek}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Next week"
            >
              <FiChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Calendar */}
          {isLoadingShifts || isLoadingAssignments ? (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <div className="grid grid-cols-7 gap-2 min-w-[900px]">
                  {weekDays.map((day) => {
                    const dateKey = formatDate(day);
                    const shifts = displayByDay.get(dateKey) ?? [];
                    const isToday = formatDate(new Date()) === dateKey;

                    return (
                      <div
                        key={dateKey}
                        className={`flex flex-col rounded-lg border ${
                          isToday
                            ? 'border-blue-400 bg-blue-50/30'
                            : 'border-gray-200 bg-white'
                        } min-h-[200px]`}
                      >
                        {/* Day header */}
                        <div
                          className={`px-3 py-2 border-b text-center rounded-t-lg ${
                            isToday
                              ? 'border-blue-200 bg-blue-50'
                              : 'border-gray-100 bg-gray-50'
                          }`}
                        >
                          <span
                            className={`text-xs font-semibold ${
                              isToday ? 'text-blue-700' : 'text-gray-600'
                            }`}
                          >
                            {formatDayHeader(day)}
                          </span>
                        </div>

                        {/* Shift blocks */}
                        <div className="flex flex-col gap-2 p-2 flex-1">
                          {shifts.length === 0 ? (
                            <div className="flex items-center justify-center flex-1">
                              <span className="text-xs text-gray-300">
                                No shifts
                              </span>
                            </div>
                          ) : (
                            shifts.map(({ instance, assignments }) => (
                              <ShiftBlock
                                key={instance.id}
                                instance={instance}
                                assignments={assignments}
                              />
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
                  Confirmed
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-amber-400" />
                  Pending
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        !isLoadingLocations && (
          <div className="flex items-center justify-center py-16">
            <p className="text-gray-400 text-sm">
              Select a location to view the weekly planning.
            </p>
          </div>
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shift block sub-component                                          */
/* ------------------------------------------------------------------ */

function ShiftBlock({
  instance,
  assignments,
}: {
  instance: ShiftInstanceResponseDto;
  assignments: ShiftAssignmentResponseDto[];
}) {
  return (
    <div className="rounded-md border border-gray-200 bg-white p-2 shadow-sm">
      {/* Time */}
      <div className="text-xs font-semibold text-gray-800 mb-1">
        {instance.startTime.slice(0, 5)} – {instance.endTime.slice(0, 5)}
      </div>

      {/* Position requirements */}
      {instance.positionRequirementStatus &&
        instance.positionRequirementStatus.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1">
            {instance.positionRequirementStatus.map((pos) => (
              <span
                key={pos.positionId}
                className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600"
              >
                {pos.positionName} ({pos.assignedCount}/{pos.requiredCount})
              </span>
            ))}
          </div>
        )}

      {/* Assigned employees */}
      {assignments.length === 0 ? (
        <p className="text-[10px] text-gray-400 italic">No assignments</p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {assignments.map((a) => (
            <div key={a.id} className="flex items-center gap-1">
              <span className="text-[11px] text-gray-700 truncate">
                {a.employeeName}
              </span>
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  a.isConfirmed ? 'bg-green-500' : 'bg-amber-400'
                }`}
                title={a.isConfirmed ? 'Confirmed' : 'Pending'}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
