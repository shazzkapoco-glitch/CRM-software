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
    <div className="space-y-4 mb-6">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search tasks, descriptions, or assigned person..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 h-10"
          />
        </div>

        {/* Date controls in a single row */}
        {onDateFilterChange && (
          <>
            {/* Date field toggle (inline) */}
            {onDateFieldChange && (
              <div className="flex items-center gap-2">
                {hideExactDate && (
                  <Label className="text-xs text-muted-foreground hidden sm:inline">Date Field</Label>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant={dateField === 'created' ? 'default' : 'outline'}
                  onClick={() => onDateFieldChange('created')}
                >
                  Created
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={dateField === 'due' ? 'default' : 'outline'}
                  onClick={() => onDateFieldChange('due')}
                >
                  Due
                </Button>
              </div>
            )}

            {/* Exact date (only if not hidden) */}
            {!hideExactDate && (
              <div className="w-[12rem] min-w-[10rem]">
                <Label htmlFor="dateFilter" className="sr-only">
                  Filter by {dateField === 'due' ? 'Due' : 'Created'} Date
                </Label>
                <Input
                  id="dateFilter"
                  type="date"
                  value={dateFilter || ''}
                  onChange={(e) => onDateFilterChange(e.target.value)}
                  className="h-10"
                />
              </div>
            )}

            {/* From / To range */}
            {onFromDateChange && (
              <div className="w-[12rem] min-w-[10rem]">
                <Label className="sr-only">From</Label>
                <Input
                  type="date"
                  placeholder="From"
                  value={fromDate || ''}
                  onChange={(e) => onFromDateChange && onFromDateChange(e.target.value)}
                  className="h-10"
                />
              </div>
            )}
            {onToDateChange && (
              <div className="w-[12rem] min-w-[10rem]">
                <Label className="sr-only">To</Label>
                <Input
                  type="date"
                  placeholder="To"
                  value={toDate || ''}
                  onChange={(e) => onToDateChange && onToDateChange(e.target.value)}
                  className="h-10"
                />
              </div>
            )}

            {/* Clear button */}
            {(onClearDates || dateFilter) && (
              <div className="shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => (onClearDates ? onClearDates() : onDateFilterChange && onDateFilterChange(''))}
                >
                  Clear Date Filter
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {statuses.map((status) => (
          <Button
            key={status}
            variant={selectedStatus === status ? "default" : "outline"}
            size="sm"
            onClick={() => onStatusChange(status)}
            className={`transition-all duration-300 ${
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
