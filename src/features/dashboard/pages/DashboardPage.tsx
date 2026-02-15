import { useQuery } from '@tanstack/react-query';
import { FiUsers, FiCalendar, FiClock, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { useSession } from '../../auth/hooks/useSession';
import { employeeService } from '../../../services/employee.service';
import { shiftService } from '../../../services/shift.service';
import { Badge } from '../../../components/ui/Badge';
import { formatDate, formatTime } from '../../../utils/date.utils';

export function DashboardPage() {
  const { session } = useSession();
  const companyId = session?.companyId;

  // Get current date range (this week)
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6); // End of week (Saturday)

  const startDateStr = startOfWeek.toISOString().split('T')[0];
  const endDateStr = endOfWeek.toISOString().split('T')[0];

  // Fetch employees count
  const { data: employeesData } = useQuery({
    queryKey: ['employees', 'count', companyId],
    queryFn: () =>
      employeeService.getEmployees({
        companyId: companyId!,
        size: 1,
      }),
    enabled: !!companyId,
  });

  // Fetch shifts for this week
  const { data: shiftsData } = useQuery({
    queryKey: ['shifts', 'dashboard', companyId, startDateStr, endDateStr],
    queryFn: () =>
      shiftService.getShiftInstances({
        startDate: startDateStr,
        endDate: endDateStr,
        size: 1000,
      }),
    enabled: !!companyId,
  });

  // Fetch upcoming shifts (next 7 days)
  const nextWeekStart = new Date(today);
  nextWeekStart.setDate(today.getDate() + 1);
  const nextWeekEnd = new Date(today);
  nextWeekEnd.setDate(today.getDate() + 7);

  const { data: upcomingShiftsData } = useQuery({
    queryKey: ['shifts', 'upcoming', companyId, nextWeekStart.toISOString().split('T')[0]],
    queryFn: () =>
      shiftService.getShiftInstances({
        startDate: nextWeekStart.toISOString().split('T')[0],
        endDate: nextWeekEnd.toISOString().split('T')[0],
        size: 10,
      }),
    enabled: !!companyId,
  });

  const totalEmployees = employeesData?.totalElements || 0;
  const shiftsThisWeek = shiftsData?.content.length || 0;
  const upcomingShifts = upcomingShiftsData?.content.length || 0;

  // Calculate shift statistics
  const assigned = (s: { assignedEmployeesCount?: number; assignedEmployees?: number; requiredEmployees: number }) =>
    s.assignedEmployeesCount ?? s.assignedEmployees ?? 0;
  const completeShifts =
    shiftsData?.content.filter((s) => assigned(s) >= s.requiredEmployees).length || 0;
  const incompleteShifts =
    shiftsData?.content.filter((s) => assigned(s) < s.requiredEmployees).length || 0;

  const statsCards = [
    {
      title: 'Employees',
      value: totalEmployees,
      icon: FiUsers,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Shifts (This Week)',
      value: shiftsThisWeek,
      icon: FiCalendar,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Upcoming Shifts',
      value: upcomingShifts,
      icon: FiClock,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Complete Shifts',
      value: completeShifts,
      icon: FiCheckCircle,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      title: 'Incomplete Shifts',
      value: incompleteShifts,
      icon: FiAlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
  ];


  // Capitalize first letter of username for display
  const displayUsername = session?.username 
    ? session.username.charAt(0).toUpperCase() + session.username.slice(1)
    : '';

  return (
    <div className="flex flex-col gap-12">
      {/* Page Title - 8px grid spacing */}
      <div>
        <h1 className="text-3xl font-semibold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-base text-gray-600">Welcome back, {displayUsername || 'Admin'}!</p>
      </div>

      {/* Stats Cards - 3 column grid with 24px gap (8px grid) */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {statsCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-lg border border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.1)] p-6 flex flex-col gap-4 mb-4 hover-lift"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[#6B7280]">{stat.title}</p>
                <Icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <p className={`text-2xl font-semibold ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Upcoming Shifts - Weekly Summary */}
      {upcomingShiftsData && upcomingShiftsData.content.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.1)] p-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">
            Upcoming Shifts (Next 7 Days)
          </h2>
          <div className="flex flex-col gap-4">
            {upcomingShiftsData.content.slice(0, 5).map((shift) => {
              const assignedCount = shift.assignedEmployeesCount ?? shift.assignedEmployees ?? 0;
              const isComplete = assignedCount >= shift.requiredEmployees;
              return (
                <div
                  key={shift.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 hover-lift transition-colors"
                >
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-base font-semibold text-gray-900">{shift.locationName}</span>
                      <Badge variant={isComplete ? 'success' : 'warning'}>
                        {isComplete ? 'Complete' : 'Incomplete'}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600">
                      {formatDate(shift.date)} • {formatTime(shift.startTime)} -{' '}
                      {formatTime(shift.endTime)}
                    </div>
                  </div>
                  <div className="text-sm font-medium text-gray-700">
                    {assignedCount} / {shift.requiredEmployees} employees
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Actions Section - 48px spacing (8px grid) */}
      <div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.1)] p-6 flex flex-col gap-4">
            <h3 className="text-xl font-semibold text-gray-900">Navigation</h3>
            <div className="flex flex-col gap-2">
              <a
                href="/shifts"
                className="inline-flex items-center text-base font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg px-6 py-3 bg-white hover:bg-gray-50 hover-lift transition-colors"
              >
                View All Shifts →
              </a>
              <a
                href="/employees"
                className="inline-flex items-center text-base font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg px-6 py-3 bg-white hover:bg-gray-50 hover-lift transition-colors"
              >
                Manage Employees →
              </a>
              <a
                href="/shift-templates"
                className="inline-flex items-center text-base font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg px-6 py-3 bg-white hover:bg-gray-50 hover-lift transition-colors"
              >
                Shift Templates →
              </a>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.1)] p-6 flex flex-col gap-4">
            <h3 className="text-xl font-semibold text-gray-900">Account Information</h3>
            <div className="flex flex-col gap-4">
              <Badge variant="info">
                {session?.role}
              </Badge>
              {session?.companyId && (
                <p className="text-base text-gray-600">Company ID: {session.companyId}</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-[0_2px_8px_rgba(0,0,0,0.1)] p-6 flex flex-col gap-4">
            <h3 className="text-xl font-semibold text-gray-900">This Week</h3>
            <div className="flex flex-col gap-4 text-left">
              <p className="text-base text-gray-600">Week of: {formatDate(startDateStr)}</p>
              <p className="text-base text-gray-600">Total Shifts: {shiftsThisWeek}</p>
              <p className="text-base text-gray-600">
                Completion Rate:{' '}
                {shiftsThisWeek > 0
                  ? Math.round((completeShifts / shiftsThisWeek) * 100)
                  : 0}
                %
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
