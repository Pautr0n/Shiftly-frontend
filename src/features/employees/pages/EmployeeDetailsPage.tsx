import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiArrowLeft } from 'react-icons/fi';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { employeeService } from '../../../services/employee.service';

export function EmployeeDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: employee, isLoading } = useQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeService.getEmployeeById(Number(id!)),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="mt-2 text-gray-500">Loading employee...</p>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Employee not found</p>
        <Button onClick={() => navigate('/employees')} className="mt-4">
          Back to Employees
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/employees')}>
          <FiArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">
          {employee.name} {employee.surname}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Profile">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Email</label>
              <p className="text-gray-900">{employee.email || '-'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Phone</label>
              <p className="text-gray-900">{employee.phone || '-'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Position</label>
              <Badge variant="info">{employee.position}</Badge>
            </div>
            {employee.preferredDayOff && (
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Preferred Day Off
                </label>
                <p className="text-gray-900">{employee.preferredDayOff}</p>
              </div>
            )}
          </div>
        </Card>

        <Card title="Assignments">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Companies</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.companies.length > 0 ? (
                  employee.companies.map((company, idx) => (
                    <Badge key={idx} variant="default">
                      {company}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Locations</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.locations.length > 0 ? (
                  employee.locations.map((location, idx) => (
                    <Badge key={idx} variant="default">
                      {location}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Languages</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.languages.length > 0 ? (
                  employee.languages.map((language, idx) => (
                    <Badge key={idx} variant="success">
                      {language}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
