import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Settings, Thermometer } from 'lucide-react';
import { deviceApi } from '@/lib/api';

export function Devices() {
  const navigate = useNavigate();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      setLoading(true);
      const response = await deviceApi.getDevices();
      setDevices(response.data.list);
    } catch (error) {
      console.error('Failed to load devices:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDevices = devices.filter((device) => {
    const matchesSearch =
      device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.deviceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (device.location && device.location.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || device.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const variants = {
      ONLINE: 'online',
      OFFLINE: 'offline',
      ERROR: 'error',
      MAINTENANCE: 'maintenance',
    };
    const variant = variants[status] || variants.OFFLINE;
    return (
      <Badge className={`${variant.bg} ${variant.text} hover:${variant.bg}`}>
        {variant.label}
      </Badge>
    );
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ONLINE':
        return <div className="w-3 h-3 rounded-full bg-green-500" />;
      case 'OFFLINE':
        return <div className="w-3 h-3 rounded-full bg-slate-400" />;
      case 'ERROR':
        return <div className="w-3 h-3 rounded-full bg-red-500" />;
      case 'MAINTENANCE':
        return <div className="w-3 h-3 rounded-full bg-yellow-500" />;
      default:
        return <div className="w-3 h-3 rounded-full bg-slate-400" />;
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">设备管理</h1>
            <p className="text-sm text-slate-500 mt-1">
              管理温度传感器设备和配置
            </p>
          </div>
          <Button 
            onClick={() => navigate('/devices/register')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            注册设备
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Thermometer className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-800">{devices.length}</div>
                  <div className="text-sm text-slate-500">设备总数</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {devices.filter(d => d.status === 'ONLINE').length}
                  </div>
                  <div className="text-sm text-slate-500">在线设备</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-slate-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-600">
                    {devices.filter(d => d.status === 'OFFLINE').length}
                  </div>
                  <div className="text-sm text-slate-500">离线设备</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-600">
                    {devices.filter(d => d.status === 'ERROR').length}
                  </div>
                  <div className="text-sm text-slate-500">故障设备</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="搜索设备名称、ID或位置..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-slate-300"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部状态</option>
            <option value="ONLINE">在线</option>
            <option value="OFFLINE">离线</option>
            <option value="ERROR">故障</option>
            <option value="MAINTENANCE">维护</option>
          </select>
          <Button 
            variant="outline" 
            onClick={loadDevices}
            className="border-slate-300"
          >
            刷新
          </Button>
        </div>

        {/* Device Grid */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-slate-500">加载中...</div>
          </div>
        ) : filteredDevices.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <div className="text-slate-400 text-lg">暂无设备</div>
            <p className="text-slate-500">点击右上角"注册设备"按钮添加新设备</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredDevices.map((device) => (
              <Card
                key={device.deviceId}
                className="bg-white border-slate-200 cursor-pointer hover:shadow-lg transition-shadow group"
                onClick={() => navigate(`/devices/${device.deviceId}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(device.status)}
                      <div>
                        <div className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                          {device.name}
                        </div>
                        <div className="text-sm text-slate-500">{device.deviceId}</div>
                      </div>
                    </div>
                    {getStatusBadge(device.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">位置</span>
                      <span className="text-slate-700">{device.location || '未设置'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">固件版本</span>
                      <span className="text-slate-700">{device.firmwareVersion || '未知'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">传感器</span>
                      <span className="text-slate-700">{device._count?.sensorConfigs || 16} 路</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">最后在线</span>
                      <span className="text-slate-700">
                        {device.lastSeen
                          ? new Date(device.lastSeen).toLocaleString()
                          : '从未'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/devices/${device.deviceId}`);
                      }}
                    >
                      <Settings className="mr-2 h-4 w-4" />
                      配置设备
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
