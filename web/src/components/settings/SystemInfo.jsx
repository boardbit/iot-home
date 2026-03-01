import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Server, Database, Cpu, Clock, CheckCircle2, AlertCircle, Package, GitBranch, HardDrive } from 'lucide-react';
import { formatUptime } from '@/hooks/useSettings';

export function SystemInfoPanel({ info }) {
  if (!info) {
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
        <CardTitle className="flex items-center gap-2">
          <Server className="w-5 h-5" />
          系统信息
        </CardTitle>
        <CardDescription>
          系统版本、运行状态和性能指标
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 基本信息 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <InfoCard
            icon={<Package className="w-5 h-5" />}
            label="系统版本"
            value={info.version}
            color="bg-blue-50 text-blue-600"
          />
          <InfoCard
            icon={<Clock className="w-5 h-5" />}
            label="运行时间"
            value={formatUptime(info.uptime)}
            color="bg-green-50 text-green-600"
          />
          <InfoCard
            icon={<GitBranch className="w-5 h-5" />}
            label="构建时间"
            value={new Date(info.buildTime).toLocaleDateString()}
            color="bg-purple-50 text-purple-600"
          />
          <InfoCard
            icon={<Server className="w-5 h-5" />}
            label="运行环境"
            value={info.nodeEnv}
            color="bg-slate-50 text-slate-600"
          />
        </div>

        {/* 数据库状态 */}
        <div className="p-4 bg-slate-50 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                info.database.connected ? 'bg-green-100' : 'bg-red-100'
              }`}>
                <Database className={`w-5 h-5 ${
                  info.database.connected ? 'text-green-600' : 'text-red-600'
                }`} />
              </div>
              <div>
                <h4 className="font-medium text-slate-800">数据库</h4>
                <p className="text-sm text-slate-500">MySQL 数据库连接状态</p>
              </div>
            </div>
            <Badge variant={info.database.connected ? 'default' : 'destructive'}>
              {info.database.connected ? (
                <>
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  已连接
                </>
              ) : (
                <>
                  <AlertCircle className="w-3 h-3 mr-1" />
                  未连接
                </>
              )}
            </Badge>
          </div>
          
          {info.database.connected && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">版本:</span>
                <span className="ml-2 text-slate-700">{info.database.version}</span>
              </div>
              <div>
                <span className="text-slate-500">数据大小:</span>
                <span className="ml-2 text-slate-700">{info.database.size}</span>
              </div>
            </div>
          )}
        </div>

        {/* 资源使用 */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* 内存使用 */}
          <div className="p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <HardDrive className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h4 className="font-medium text-slate-800">内存使用</h4>
                <p className="text-sm text-slate-500">
                  {info.memory.used} MB / {info.memory.total} MB
                </p>
              </div>
            </div>
            <Progress value={info.memory.percentage} className="h-2" />
            <div className="flex justify-between mt-2 text-sm">
              <span className="text-slate-500">使用率</span>
              <span className={`font-medium ${
                info.memory.percentage > 80 ? 'text-red-600' : 'text-slate-700'
              }`}>
                {info.memory.percentage}%
              </span>
            </div>
          </div>

          {/* CPU 使用 */}
          <div className="p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Cpu className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h4 className="font-medium text-slate-800">CPU 使用</h4>
                <p className="text-sm text-slate-500">
                  {info.cpu.cores} 核心
                </p>
              </div>
            </div>
            <Progress value={info.cpu.usage} className="h-2" />
            <div className="flex justify-between mt-2 text-sm">
              <span className="text-slate-500">使用率</span>
              <span className={`font-medium ${
                info.cpu.usage > 80 ? 'text-red-600' : 'text-slate-700'
              }`}>
                {info.cpu.usage}%
              </span>
            </div>
          </div>
        </div>

        {/* 系统说明 */}
        <div className="bg-blue-50 rounded-lg p-4 text-sm text-blue-700">
          <h5 className="font-medium mb-2">系统信息说明</h5>
          <ul className="space-y-1 list-disc list-inside">
            <li>系统版本：当前运行的软件版本号</li>
            <li>运行时间：自系统启动以来的持续时间</li>
            <li>数据库：MySQL 连接状态和数据存储情况</li>
            <li>内存使用：应用程序内存占用情况</li>
            <li>CPU 使用：处理器使用率（高负载时可能影响性能）</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

function InfoCard({ icon, label, value, color }) {
  return (
    <div className="p-4 bg-slate-50 rounded-lg">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color.split(' ')[0]}`}>
          <span className={color.split(' ')[1]}>{icon}</span>
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="font-medium text-slate-800">{value}</p>
        </div>
      </div>
    </div>
  );
}
