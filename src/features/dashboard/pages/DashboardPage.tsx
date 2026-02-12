import { useQuery } from '@tanstack/react-query';
import { FiUsers, FiCalendar, FiClock, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { useSession } from '../../auth/hooks/useSession';
import { employeeService } from '../../../services/employee.service';
import { shiftService } from '../../../services/shift.service';
import { Badge } from '../../../components/ui/Badge';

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
  const completeShifts =
    shiftsData?.content.filter((s) => s.assignedEmployeesCount >= s.requiredEmployees)
      .length || 0;
  const incompleteShifts =
    shiftsData?.content.filter((s) => s.assignedEmployeesCount < s.requiredEmployees)
      .length || 0;

  const statsCards = [
    {
      title: 'Total Employees',
      value: totalEmployees,
      icon: FiUsers,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Shifts This Week',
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (time: string) => {
    return time;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, {session?.username}!</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statsCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className={`${stat.bgColor} rounded-lg p-6 border border-gray-200`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className={`text-3xl font-bold ${stat.color} mt-2`}>
                    {stat.value}
                  </p>
                </div>
                <Icon className={`h-8 w-8 ${stat.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Upcoming Shifts */}
      {upcomingShiftsData && upcomingShiftsData.content.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Upcoming Shifts (Next 7 Days)
          </h2>
          <div className="space-y-3">
            {upcomingShiftsData.content.slice(0, 5).map((shift) => {
              const isComplete =
                shift.assignedEmployeesCount >= shift.requiredEmployees;
              return (
                <div
                  key={shift.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{shift.locationName}</span>
                      <Badge variant={isComplete ? 'success' : 'warning'}>
                        {isComplete ? 'Complete' : 'Incomplete'}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {formatDate(shift.date)} • {formatTime(shift.startTime)} -{' '}
                      {formatTime(shift.endTime)}
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {shift.assignedEmployeesCount} / {shift.requiredEmployees} employees
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-md font-semibold text-gray-900 mb-2">Quick Actions</h3>
          <div className="space-y-2 text-sm">
            <a
              href="/shifts"
              className="block text-blue-600 hover:text-blue-800 hover:underline"
            >
              View All Shifts →
            </a>
            <a
              href="/employees"
              className="block text-blue-600 hover:text-blue-800 hover:underline"
            >
              Manage Employees →
            </a>
            <a
              href="/shift-templates"
              className="block text-blue-600 hover:text-blue-800 hover:underline"
            >
              Shift Templates →
            </a>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-md font-semibold text-gray-900 mb-2">Your Role</h3>
          <Badge variant="info" className="mt-2">
            {session?.role}
          </Badge>
          {session?.companyId && (
            <p className="text-sm text-gray-600 mt-2">Company ID: {session.companyId}</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-md font-semibold text-gray-900 mb-2">This Week</h3>
          <div className="text-sm text-gray-600 space-y-1">
            <p>Week of: {formatDate(startDateStr)}</p>
            <p>Total Shifts: {shiftsThisWeek}</p>
            <p>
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
  );
}
