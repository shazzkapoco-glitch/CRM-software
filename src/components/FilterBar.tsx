import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Calendar } from "lucide-react";
import { Label } from "@/components/ui/label";

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  dateFilter?: string;
  onDateFilterChange?: (date: string) => void;
  // Optional: allow choosing which date field to filter on
  dateField?: 'created' | 'due';
  onDateFieldChange?: (field: 'created' | 'due') => void;
  // Optional: date range
  fromDate?: string;
  toDate?: string;
  onFromDateChange?: (date: string) => void;
  onToDateChange?: (date: string) => void;
  onClearDates?: () => void;
  hideExactDate?: boolean;
}

export const FilterBar = ({
  searchQuery,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  dateFilter,
  onDateFilterChange,
  dateField,
  onDateFieldChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onClearDates,
  hideExactDate
}: FilterBarProps) => {
  const statuses = ["All", "Remaining", "Completed", "Missed", "In-progress", "In Review", "Not Started"];

  return (
    <div className="space-y-3 mb-4 sm:mb-6">
      {/* Row 1: Search */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] sm:min-w-[260px]">
          <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-3 h-3 sm:w-4 sm:h-4" />
          <Input
            placeholder="Search tasks, descriptions, or assigned person..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8 sm:pl-10 h-8 sm:h-10 text-xs sm:text-sm"
          />
        </div>

        {/* Date controls - compact for mobile */}
        {onDateFilterChange && (
          <>
            {/* Date field toggle (inline) */}
            {onDateFieldChange && (
              <div className="flex items-center gap-1 sm:gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={dateField === 'created' ? 'default' : 'outline'}
                  onClick={() => onDateFieldChange('created')}
                  className="h-7 sm:h-8 px-2 sm:px-3 text-xs"
                >
                  Created
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={dateField === 'due' ? 'default' : 'outline'}
                  onClick={() => onDateFieldChange('due')}
                  className="h-7 sm:h-8 px-2 sm:px-3 text-xs"
                >
                  Due
                </Button>
              </div>
            )}

            {/* From / To range */}
            {onFromDateChange && (
              <div className="w-[100px] sm:w-[140px]">
                <Input
                  type="date"
                  placeholder="From"
                  value={fromDate || ''}
                  onChange={(e) => onFromDateChange && onFromDateChange(e.target.value)}
                  className="h-7 sm:h-10 text-xs sm:text-sm px-1 sm:px-3"
                />
              </div>
            )}
            {onToDateChange && (
              <div className="w-[100px] sm:w-[140px]">
                <Input
                  type="date"
                  placeholder="To"
                  value={toDate || ''}
                  onChange={(e) => onToDateChange && onToDateChange(e.target.value)}
                  className="h-7 sm:h-10 text-xs sm:text-sm px-1 sm:px-3"
                />
              </div>
            )}

            {/* Clear button */}
            {(onClearDates || dateFilter) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => (onClearDates ? onClearDates() : onDateFilterChange && onDateFilterChange(''))}
                className="h-7 sm:h-8 px-2 sm:px-3 text-xs whitespace-nowrap"
              >
                <span className="hidden sm:inline">Clear Date Filter</span>
                <span className="sm:hidden">Clear</span>
              </Button>
            )}
          </>
        )}
      </div>

      {/* Row 2: Status filter buttons - all on one line with horizontal scroll on mobile */}
      <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
        {statuses.map((status) => (
          <Button
            key={status}
            variant={selectedStatus === status ? "default" : "outline"}
            size="sm"
            onClick={() => onStatusChange(status)}
            className={`h-7 sm:h-8 px-2 sm:px-3 text-[10px] sm:text-xs whitespace-nowrap flex-shrink-0 transition-all duration-300 ${
              selectedStatus === status
                ? "shadow-lg shadow-primary/30 scale-105 hover:scale-110"
                : "hover:border-primary/50 hover:bg-primary/5"
            }`}
          >
            {status}
          </Button>
        ))}
      </div>
    </div>
  );
};
