import { useEffect, useMemo, useState } from 'react';
import { useClientTasks } from '@/hooks/useClientTasks';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/StatusBadge';

const AssigneeTasks = () => {
  // Helper function to parse assignees (supports both single assignee and multiple assignees)
  const parseAssignees = (assignedTo: string): string[] => {
    if (!assignedTo) return [];
    try {
      // Try to parse as JSON array first
      const parsed = JSON.parse(assignedTo);
      return Array.isArray(parsed) ? parsed : [assignedTo];
    } catch {
      // If it's not JSON, treat as single assignee
      return [assignedTo];
    }
  };
  const { allUsers, clients, allTasks } = useClientTasks();
  const [assignee, setAssignee] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>(''); // YYYY-MM-DD
  const [dateMode, setDateMode] = useState<'month' | 'week' | 'date' | 'all'>('month');
  // New: range filtering and date field selector
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [dateField, setDateField] = useState<'created' | 'due'>('created');
  const navigate = useNavigate();

  const assigneeOptions = useMemo(() => (allUsers || []).filter(u => u.is_approved && u.full_name).map(u => u.full_name), [allUsers]);

  // Helper: check if a YYYY-MM-DD date falls in the current month
  const isInCurrentMonth = (dateStr?: string | null) => {
    if (!dateStr) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m) return false;
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const now = new Date();
    return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth();
  };

  // Helper: check if a YYYY-MM-DD date falls in the current week (Mon-Sun)
  const isInCurrentWeek = (dateStr?: string | null) => {
    if (!dateStr) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return false;
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setHours(0, 0, 0, 0);

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    // Monday as start of week
    const day = now.getDay(); // 0=Sun,1=Mon,...
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() + diffToMonday);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    return dt >= weekStart && dt <= weekEnd;
  };

  const tasksWithClient = useMemo(() => {
    if (!assignee) return [] as any[];
    const clientMap = new Map(clients.map(c => [parseInt(c.id), c.name]));
    return (allTasks || [])
      .filter(t => {
        const taskAssignees = parseAssignees(t.assigned_to || '');
        return taskAssignees.includes(assignee);
      })
      // Date filter logic controlled by dateMode
      .filter(t => {
        // If a range is provided, apply inclusive range on selected date field
        const rangeActive = !!fromDate || !!toDate;
        if (rangeActive) {
          const fieldValue = (dateField === 'created' ? t.created_date : t.due_date) || '';
          if (!fieldValue) return false;
          const gte = fromDate ? fieldValue >= fromDate : true;
          const lte = toDate ? fieldValue <= toDate : true;
          return gte && lte;
        }

        if (dateMode === 'date') {
          // Specific created date if selected; if not selected, don't filter by date
          return dateFilter ? (t.created_date && t.created_date === dateFilter) : true;
        }
        if (dateMode === 'week') {
          // Current week scope: match created or due inside current week
          return isInCurrentWeek(t.created_date) || isInCurrentWeek(t.due_date);
        }
        if (dateMode === 'month') {
          // Current month scope: match created or due inside current month
          return isInCurrentMonth(t.created_date) || isInCurrentMonth(t.due_date);
        }
        // 'all' — no date filtering
        return true;
      })
      .map(t => ({
        id: t.id,
        task: t.task,
        description: t.description,
        status: t.status as any,
        category: t.category,
        clientName: clientMap.get(t.client_id) || `Client ${t.client_id}`,
        createdDate: t.created_date || undefined,
        dueDate: t.due_date || undefined,
        starred: !!t.starred,
      }))
      // Sort newest created first, then newest due
      .sort((a, b) => {
        const parseYmd = (s?: string) => {
          if (!s) return 0;
          const [y, m, d] = s.split('-').map(Number);
          return new Date(y || 0, (m || 1) - 1, d || 1).getTime();
        };
        const ca = parseYmd(a.createdDate);
        const cb = parseYmd(b.createdDate);
        if (cb !== ca) return cb - ca;
        const da = parseYmd(a.dueDate);
        const db = parseYmd(b.dueDate);
        if (db !== da) return db - da;
        return (a.clientName || '').localeCompare(b.clientName || '');
      });
  }, [assignee, allTasks, clients, dateFilter, dateMode, fromDate, toDate, dateField]);

  useEffect(() => {
    if (!assignee && assigneeOptions.length > 0) {
      setAssignee(assigneeOptions[0]);
    }
  }, [assignee, assigneeOptions]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-3 xs:px-4 py-3 sm:py-5 flex items-center justify-between gap-2 flex-wrap">
          <h1 className="text-lg sm:text-2xl font-bold">Assignee Tasks</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/')}>Back to Dashboard</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 xs:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 max-w-5xl">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Assignee</label>
                <Select value={assignee} onValueChange={setAssignee}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select a team member" />
                  </SelectTrigger>
                  <SelectContent>
                    {assigneeOptions.map(name => (
                      <SelectItem key={name} value={name}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Range Preset</label>
                <Select value={dateMode} onValueChange={(v: any) => setDateMode(v)}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">Current Month</SelectItem>
                    <SelectItem value="date">Specific Date</SelectItem>
                    <SelectItem value="all">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Date Field</label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={dateField === 'created' ? 'default' : 'outline'}
                    onClick={() => setDateField('created')}
                  >
                    Created
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={dateField === 'due' ? 'default' : 'outline'}
                    onClick={() => setDateField('due')}
                  >
                    Due
                  </Button>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">From</label>
                <input
                  type="date"
                  className="h-9 w-full border rounded-md px-2"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">To</label>
                <input
                  type="date"
                  className="h-9 w-full border rounded-md px-2"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </div>
            {(fromDate || toDate) && (
              <div className="mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setFromDate(''); setToDate(''); }}
                >
                  Clear Date Range
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mt-4">
              <div className="sm:col-span-3">
                <label className="text-xs text-muted-foreground block mb-1">Date (Created)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    className="h-9 w-full border rounded-md px-2 disabled:opacity-60"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    disabled={dateMode !== 'date'}
                  />
                  {(dateFilter || dateMode !== 'month') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setDateFilter(''); setDateMode('month'); }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {dateMode === 'date' && dateFilter && `Showing tasks created on ${new Date(dateFilter).toLocaleDateString()}.`}
                  {dateMode === 'date' && !dateFilter && 'Select a specific created date.'}
                  {dateMode === 'week' && 'Showing current week.'}
                  {dateMode === 'month' && 'Showing current month.'}
                  {dateMode === 'all' && 'Showing all time.'}
                  {(fromDate || toDate) && ' Using custom date range filter above.'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Bar for current month */}
        {assignee && (
          <Card>
            <CardHeader>
              <CardTitle>Monthly Performance</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const total = tasksWithClient.length;
                const completed = tasksWithClient.filter(t => t.status === 'Completed').length;
                const inProgress = tasksWithClient.filter(t => t.status === 'In-progress').length;
                const inReview = tasksWithClient.filter(t => t.status === 'In Review').length;
                const notStarted = tasksWithClient.filter(t => t.status === 'Not Started').length;
                const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
                return (
                  <div className="space-y-3">
                    <div className="w-full h-4 bg-muted/40 rounded-full overflow-hidden flex">
                      {completed > 0 && (
                        <div className="h-full bg-green-500" style={{ width: `${pct(completed)}%` }} />
                      )}
                      {inProgress > 0 && (
                        <div className="h-full bg-amber-500" style={{ width: `${pct(inProgress)}%` }} />
                      )}
                      {inReview > 0 && (
                        <div className="h-full bg-blue-500" style={{ width: `${pct(inReview)}%` }} />
                      )}
                      {notStarted > 0 && (
                        <div className="h-full bg-zinc-400 dark:bg-zinc-600" style={{ width: `${pct(notStarted)}%` }} />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-green-500" /> Completed: <strong>{completed}</strong> ({pct(completed)}%)</div>
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-amber-500" /> In Progress: <strong>{inProgress}</strong> ({pct(inProgress)}%)</div>
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-blue-500" /> In Review: <strong>{inReview}</strong> ({pct(inReview)}%)</div>
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-zinc-400 dark:bg-zinc-600" /> Not Started: <strong>{notStarted}</strong> ({pct(notStarted)}%)</div>
                      <div className="ml-auto text-sm text-muted-foreground">Total: {total}</div>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          {assignee && tasksWithClient.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">No tasks found for {assignee}</div>
          )}

          {tasksWithClient.map((t, idx) => (
            <Card key={`${t.id}-${idx}`} className="overflow-hidden">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={t.starred ? 'destructive' : 'secondary'}>#{t.id}</Badge>
                      <h3 className="font-semibold truncate max-w-[70vw]">{t.task}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{t.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{t.clientName}</Badge>
                    <StatusBadge status={t.status} />
                  </div>
                </div>

                <div className="mt-2 text-xs text-muted-foreground flex items-center gap-4 flex-wrap">
                  <span>Category: <strong className="text-foreground font-medium">{t.category}</strong></span>
                  <span>Created: {t.createdDate ? new Date(t.createdDate).toLocaleDateString() : '-'}</span>
                  <span>Due: {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '-'}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
};

export default AssigneeTasks;
