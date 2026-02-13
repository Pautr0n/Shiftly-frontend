import { useQuery } from '@tanstack/react-query';
import { companyService } from '../services/company.service';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { LAYOUT_SPACING } from '../utils/constants';

interface CompanyPickerProps {
  title: string;
  onSelectCompany: (companyId: number) => void;
}

/**
 * Shows a list of active companies for SUPERADMIN to choose from.
 * Used as the first step before viewing company-scoped data (locations, employees, etc.).
 */
export function CompanyPicker({ title, onSelectCompany }: CompanyPickerProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['companies', 'active'],
    queryFn: () => companyService.getCompanies({ isActive: true, size: 500 }),
  });

  const companies = data?.content ?? [];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-16">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={LAYOUT_SPACING.sectionGap}>
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="text-gray-500 mb-6">Select a company to view and manage its data.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {companies.length === 0 ? (
          <p className="text-gray-500 col-span-full">No active companies found.</p>
        ) : (
          companies.map((company) => (
            <button
              key={company.id}
              type="button"
              onClick={() => onSelectCompany(company.id)}
              className="flex flex-col p-4 rounded-lg border border-gray-200 bg-white hover:border-blue-400 hover:shadow-md transition-all text-left"
            >
              <span className="font-medium text-gray-900">{company.name}</span>
              {company.email && (
                <span className="text-sm text-gray-500 mt-1">{company.email}</span>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
