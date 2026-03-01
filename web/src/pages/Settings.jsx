import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThresholdSettings } from '@/components/settings/ThresholdSettings';
import { NotificationSettings } from '@/components/settings/NotificationSettings';
import { SystemInfoPanel } from '@/components/settings/SystemInfo';
import { OperationLogs } from '@/components/settings/OperationLogs';
import { useSettings } from '@/hooks/useSettings';
import { Settings as SettingsIcon, Bell, Thermometer, Server, Clock, AlertTriangle, Save, RotateCcw, CheckCircle2 } from 'lucide-react';

export function Settings() {
  const {
    settings,
    logs,
    systemInfo,
    loading,
    saving,
    updateThresholds,
    updateNotifications,
    testEmailNotification,
    testWebhook,
  } = useSettings();

  const [activeTab, setActiveTab] = useState('thresholds');
  const [showSuccess, setShowSuccess] = useState(false);

  const handleThresholdSave = async (thresholds) => {
    const success = await updateThresholds(thresholds);
    if (success) {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
    return success;
  };

  const handleNotificationSave = async (notifications) => {
    const success = await updateNotifications(notifications);
    if (success) {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
    return success;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面头部 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">系统设置</h1>
            <p className="text-slate-500">
              配置系统参数、阈值和通知方式
            </p>
          </div>
          {showSuccess && (
            <Alert className="w-auto py-2 px-4 bg-green-50 border-green-200 text-green-800">
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>设置已保存</AlertDescription>
            </Alert>
          )}
        </div>

        {/* 设置标签页 */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
            <TabsTrigger value="thresholds" className="flex items-center gap-2">
              <Thermometer className="w-4 h-4" />
              <span className="hidden sm:inline">阈值设置</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">通知设置</span>
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center gap-2">
              <Server className="w-4 h-4" />
              <span className="hidden sm:inline">系统信息</span>
            </TabsTrigger>
            <TabsTrigger value="logs" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">操作日志</span>
            </TabsTrigger>
          </TabsList>

          {/* 阈值设置 */}
          <TabsContent value="thresholds" className="space-y-4">
            <ThresholdSettings
              settings={settings.thresholds}
              onSave={handleThresholdSave}
              saving={saving}
            />
            
            {/* 阈值说明 */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <InfoCard
                icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
                title="CH3 相对低温报警"
                description="当温度低于设定值时触发报警"
              />
              <InfoCard
                icon={<Thermometer className="w-5 h-5 text-blue-500" />}
                title="CH4 水泵控制"
                description="根据温度自动启停水泵"
              />
              <InfoCard
                icon={<Thermometer className="w-5 h-5 text-orange-500" />}
                title="CH5 滑油泵控制"
                description="三级触发温度控制"
              />
              <InfoCard
                icon={<Thermometer className="w-5 h-5 text-green-500" />}
                title="CH6 充电控制"
                description="充电允许温度阈值"
              />
            </div>
          </TabsContent>

          {/* 通知设置 */}
          <TabsContent value="notifications" className="space-y-4">
            <NotificationSettings
              settings={settings.notifications}
              onSave={handleNotificationSave}
              onTestEmail={testEmailNotification}
              onTestWebhook={testWebhook}
              saving={saving}
            />
            
            {/* 通知说明 */}
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="py-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Bell className="w-5 h-5 text-blue-500" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-800">通知方式说明</h4>
                    <div className="mt-2 space-y-1 text-sm text-slate-600">
                      <p><strong>邮件通知：</strong>通过 SMTP 服务器发送告警邮件，支持多个收件人</p>
                      <p><strong>Webhook：</strong>发送 HTTP POST 请求到指定 URL，可集成到企业微信、钉钉等</p>
                      <p><strong>短信通知：</strong>通过第三方短信服务商发送告警短信（需配置 API Key）</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 系统信息 */}
          <TabsContent value="system" className="space-y-4">
            <SystemInfoPanel info={systemInfo} />
            
            {/* 系统维护 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="w-5 h-5" />
                  系统维护
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium text-slate-800 mb-2">数据备份</h4>
                    <p className="text-sm text-slate-500 mb-4">
                      导出系统配置和数据进行备份
                    </p>
                    <Button variant="outline" size="sm">
                      <Save className="w-4 h-4 mr-2" />
                      导出备份
                    </Button>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium text-slate-800 mb-2">恢复默认</h4>
                    <p className="text-sm text-slate-500 mb-4">
                      将所有设置恢复为默认值
                    </p>
                    <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50">
                      <RotateCcw className="w-4 h-4 mr-2" />
                      恢复默认
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 操作日志 */}
          <TabsContent value="logs" className="space-y-4">
            <OperationLogs logs={logs} loading={loading} />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}

function InfoCard({ icon, title, description }) {
  return (
    <Card className="bg-slate-50 border-slate-100">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow-sm">
            {icon}
          </div>
          <div>
            <h4 className="font-medium text-slate-800 text-sm">{title}</h4>
            <p className="text-xs text-slate-500 mt-1">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
