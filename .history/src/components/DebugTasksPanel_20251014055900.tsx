import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type DebugTaskRow = {
  id: number;
  client_id: number;
  task: string;
  category: string | null;
  status: string | null;
  assigned_to: string | null;
  created_date: string | null;
  created_at: string | null;
};

export const DebugTasksPanel = () => {
  const [rows, setRows] = useState<DebugTaskRow[]>([]);
  const [clientsMap, setClientsMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: tasks, error: tErr }, { data: clients, error: cErr }] = await Promise.all([
        supabase
          .from('tasks')
          .select('id, client_id, task, category, status, assigned_to, created_date, created_at')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('clients')
          .select('id, name')
      ]);

      if (tErr) throw tErr;
      if (cErr) throw cErr;

      setRows(tasks || []);
      const map: Record<number, string> = {};
      (clients || []).forEach(c => { map[c.id] = c.name; });
      setClientsMap(map);
    } catch (e) {
      console.error('DebugTasksPanel load error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <Card className="border-2 border-warning/30 bg-warning/5">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm">Debug: Recent Tasks (last 50)</CardTitle>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Reload Debug'}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left">
              <tr className="border-b">
                <th className="py-2 pr-2">ID</th>
                <th className="py-2 pr-2">Client</th>
                <th className="py-2 pr-2">Task</th>
                <th className="py-2 pr-2">Category</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">Assigned</th>
                <th className="py-2 pr-2">Created Date</th>
                <th className="py-2 pr-2">Created At</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b/50">
                  <td className="py-1 pr-2 font-mono">{r.id}</td>
                  <td className="py-1 pr-2">{clientsMap[r.client_id] || `#${r.client_id}`}</td>
                  <td className="py-1 pr-2">{r.task}</td>
                  <td className="py-1 pr-2">{r.category || '-'}</td>
                  <td className="py-1 pr-2">{r.status || '-'}</td>
                  <td className="py-1 pr-2">{r.assigned_to || '-'}</td>
                  <td className="py-1 pr-2">{r.created_date || '-'}</td>
                  <td className="py-1 pr-2">{r.created_at || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

export default DebugTasksPanel;
