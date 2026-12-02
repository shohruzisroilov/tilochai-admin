import { useState, useEffect } from 'react';
import { RefreshCw, PhoneOff, Star, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAdminSessions, endAdminSession } from '../api/adminApi';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useToast } from '../hooks/useToast';

interface AdminSessionsProps {
  secret: string;
}

export default function AdminSessions({ secret }: AdminSessionsProps) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [endingId, setEndingId] = useState<number | string | null>(null);

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const { toast: toastMessage, showToast } = useToast();

  useEffect(() => {
    fetchSessions(page, pageSize);
  }, [page, pageSize, secret]);

  async function fetchSessions(p: number, ps: number) {
    setLoading(true);
    try {
      const res = await getAdminSessions(secret, p, ps);
      setSessions(res.sessions || []);
      setTotal(res.total || 0);
    } catch {
      showToast('Suhbat loglarini yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  }

  async function handleEndSession(sessionId: number | string) {
    if (!window.confirm('Ushbu faol suhbatni majburiy yakunlamoqchimisiz?')) return;
    setEndingId(sessionId);
    try {
      await endAdminSession(secret, sessionId);
      showToast('Suhbat majburiy yakunlandi.');
      fetchSessions(page, pageSize);
    } catch {
      showToast('Suhbatni yakunlashda xatolik yuz berdi.');
    } finally {
      setEndingId(null);
    }
  }

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-4">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-lg bg-brand text-primary-foreground px-4 py-2.5 text-sm font-medium shadow-lg animate-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold tracking-tight text-foreground">Suhbat loglari tarixi</h3>
        <Button variant="outline" size="sm" onClick={() => fetchSessions(page, pageSize)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Yangilash
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">№</TableHead>
              <TableHead>Suhbat ID</TableHead>
              <TableHead>User A</TableHead>
              <TableHead>User B</TableHead>
              <TableHead>Sana</TableHead>
              <TableHead>Davomiyligi</TableHead>
              <TableHead>Bahosi</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                  Yuklanmoqda...
                </TableCell>
              </TableRow>
            ) : sessions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                  Suhbatlar topilmadi
                </TableCell>
              </TableRow>
            ) : (
              sessions.map((sess, idx) => {
                const rawDuration =
                  sess.ended_at && sess.started_at
                    ? Math.floor((new Date(sess.ended_at).getTime() - new Date(sess.started_at).getTime()) / 1000)
                    : 0;
                const duration = Math.max(0, Number.isFinite(rawDuration) ? rawDuration : 0);

                return (
                  <TableRow key={sess.id} className="hover:bg-accent/40 transition-colors">
                    <TableCell className="font-medium text-xs text-muted-foreground">
                      {(page - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono text-muted-foreground">
                        {String(sess.id).slice(0, 8)}...
                      </code>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-semibold text-xs text-foreground">{sess.user_a_name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {sess.user_a_username ? `@${sess.user_a_username}` : '-'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-semibold text-xs text-foreground">{sess.user_b_name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {sess.user_b_username ? `@${sess.user_b_username}` : '-'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {sess.started_at ? new Date(sess.started_at).toLocaleString('uz-UZ') : '-'}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {sess.status === 'active' ? (
                        <Badge variant="warning">Faol...</Badge>
                      ) : !sess.started_at || !sess.ended_at ? (
                        '-'
                      ) : duration < 60 ? (
                        `${duration}s`
                      ) : (
                        `${Math.floor(duration / 60)}m ${duration % 60}s`
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-amber-400">
                      {sess.avg_rating ? (
                        <div className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          {parseFloat(sess.avg_rating).toFixed(1)}
                        </div>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={sess.status === 'active' ? 'success' : 'outline'}>
                        {sess.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {sess.status === 'active' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 text-xs"
                          disabled={endingId === sess.id}
                          onClick={() => handleEndSession(sess.id)}
                        >
                          <PhoneOff className="h-3.5 w-3.5 mr-1" /> Tugatish
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card">
          <span className="text-xs text-muted-foreground">Jami: {total} suhbat</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-medium text-muted-foreground px-2">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
