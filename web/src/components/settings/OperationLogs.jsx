import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Clock, User, Monitor, CheckCircle2, XCircle, ChevronLeft, ChevronRight, RefreshCw, Download } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { getActionColor } from '@/hooks/useSettings';

const ITEMS_PER_PAGE = 10;

export function OperationLogs({ logs, loading }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // 筛选日志
  const filteredLogs = logs.filter(log => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      log.user.toLowerCase().includes(query) ||
      log.action.toLowerCase().includes(query) ||
      log.target.toLowerCase().includes(query) ||
      log.details.toLowerCase().includes(query) ||
      log.ip.toLowerCase().includes(query)
    );
  });

  // 分页
  const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE);
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // 导出日志
  const handleExport = () => {
    const headers = ['时间', '用户', '操作', '目标', '详情', 'IP地址', '状态'];
    const rows = filteredLogs.map(log => [
      format(log.timestamp, 'yyyy-MM-dd HH:mm:ss'),
      log.user,
      log.action,
      log.target,
      log.details,
      log.ip,
      log.status === 'success' ? '成功' : '失败',
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `操作日志_${format(new Date(), 'yyyyMMdd')}.csv`;
    link.click();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-800" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              操作日志
            </CardTitle>
            <CardDescription>
              记录系统操作历史，共 {logs.length} 条记录
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              导出
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              刷新
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 搜索框 */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="搜索用户、操作、目标..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9"
          />
        </div>

        {/* 日志列表 */}
        <div className="border rounded-lg overflow-hidden">
          {/* 表头 */}
          <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-4 px-4 py-3 bg-slate-50 border-b text-sm font-medium text-slate-600">
            <div>操作信息</div>
            <div>用户/IP</div>
            <div>时间</div>
            <div className="text-right">状态</div>
          </div>

          {/* 日志行 */}
          <div className="divide-y">
            {paginatedLogs.length > 0 ? (
              paginatedLogs.map((log) => (
                <div 
                  key={log.id}
                  className="grid grid-cols-[1fr_1fr_1fr_auto] gap-4 px-4 py-3 items-center hover:bg-slate-50 transition-colors"
                >
                  {/* 操作信息 */}
                  <div>
                    <div className={`font-medium ${getActionColor(log.action)}`}>
                      {log.action}
                    </div>
                    <div className="text-sm text-slate-500">
                      {log.target}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {log.details}
                    </div>
                  </div>

                  {/* 用户/IP */}
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-700">{log.user}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Monitor className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-500">{log.ip}</span>
                    </div>
                  </div>

                  {/* 时间 */}
                  <div className="text-sm text-slate-600">
                    {format(log.timestamp, 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
                  </div>

                  {/* 状态 */}
                  <div className="text-right">
                    <Badge 
                      variant={log.status === 'success' ? 'default' : 'destructive'}
                      className={log.status === 'success' ? 'bg-green-500' : ''}
                    >
                      {log.status === 'success' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          成功
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 mr-1" />
                          失败
                        </>
                      )}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-4 py-12 text-center text-slate-400">
                <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>暂无操作日志</p>
              </div>
            )}
          </div>
        </div>

        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-500">
              共 {filteredLogs.length} 条，第 {currentPage}/{totalPages} 页
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* 统计信息 */}
        <div className="flex items-center gap-4 pt-4 border-t text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>成功: {logs.filter(l => l.status === 'success').length}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span>失败: {logs.filter(l => l.status === 'failed').length}</span>
          </div>
          <div className="ml-auto">
            <span>最近7天操作记录</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
