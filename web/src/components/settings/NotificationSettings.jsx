import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, Webhook, MessageSquare, Send, Plus, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export function NotificationSettings({ 
  settings, 
  onSave, 
  onTestEmail,
  onTestWebhook,
  saving 
}) {
  const [values, setValues] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    setValues(settings);
  }, [settings]);

  useEffect(() => {
    if (testResult) {
      const timer = setTimeout(() => setTestResult(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [testResult]);

  const handleSave = async () => {
    const success = await onSave(values);
    if (success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleTestEmail = async () => {
    setTestingEmail(true);
    const success = await onTestEmail();
    setTestingEmail(false);
    setTestResult({ type: 'email', success });
  };

  const handleTestWebhook = async () => {
    setTestingWebhook(true);
    const success = await onTestWebhook();
    setTestingWebhook(false);
    setTestResult({ type: 'webhook', success });
  };

  const addRecipient = () => {
    setValues(prev => ({
      ...prev,
      email,
    }));
  };

  const removeRecipient = (index) => {
    setValues(prev => ({
      ...prev,
      email,
    }));
  };

  const updateRecipient = (index, value) => {
    setValues(prev => ({
      ...prev,
      email,
    }));
  };

  const addPhoneNumber = () => {
    setValues(prev => ({
      ...prev,
      sms,
    }));
  };

  const removePhoneNumber = (index) => {
    setValues(prev => ({
      ...prev,
      sms,
    }));
  };

  const updatePhoneNumber = (index, value) => {
    setValues(prev => ({
      ...prev,
      sms,
    }));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              通知设置
            </CardTitle>
            <CardDescription>
              配置告警通知方式，支持邮件、Webhook、短信
            </CardDescription>
          </div>
          {saved && (
            <Badge variant="default" className="bg-green-500">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              已保存
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="email" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              邮件通知
            </TabsTrigger>
            <TabsTrigger value="webhook" className="flex items-center gap-2">
              <Webhook className="w-4 h-4" />
              Webhook
            </TabsTrigger>
            <TabsTrigger value="sms" className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              短信通知
            </TabsTrigger>
          </TabsList>

          {/* 邮件通知 */}
          <TabsContent value="email" className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${values.email.enabled ? 'bg-green-100' : 'bg-slate-200'}`}>
                  <Mail className={`w-5 h-5 ${values.email.enabled ? 'text-green-600' : 'text-slate-400'}`} />
                </div>
                <div>
                  <h4 className="font-medium text-slate-800">邮件通知</h4>
                  <p className="text-sm text-slate-500">通过 SMTP 发送告警邮件</p>
                </div>
              </div>
              <Switch
                checked={values.email.enabled}
                onCheckedChange={(checked) => 
                  setValues(prev => ({ ...prev, email: { ...prev.email, enabled: checked } }))
                }
              />
            </div>

            {values.email.enabled && (
              <div className="space-y-4 pt-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>SMTP 服务器</Label>
                    <Input
                      placeholder="smtp.example.com"
                      value={values.email.smtpServer}
                      onChange={(e) => setValues(prev => ({ 
                        ...prev, 
                        email: { ...prev.email, smtpServer: e.target.value } 
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>SMTP 端口</Label>
                    <Input
                      type="number"
                      placeholder="587"
                      value={values.email.smtpPort}
                      onChange={(e) => setValues(prev => ({ 
                        ...prev, 
                        email: { ...prev.email, smtpPort: parseInt(e.target.value) || 587 } 
                      }))}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>用户名</Label>
                    <Input
                      placeholder="username@example.com"
                      value={values.email.username}
                      onChange={(e) => setValues(prev => ({ 
                        ...prev, 
                        email: { ...prev.email, username: e.target.value } 
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>密码</Label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={values.email.password}
                      onChange={(e) => setValues(prev => ({ 
                        ...prev, 
                        email: { ...prev.email, password: e.target.value } 
                      }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>收件人列表</Label>
                  <div className="space-y-2">
                    {values.email.recipients.map((recipient, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          placeholder="recipient@example.com"
                          value={recipient}
                          onChange={(e) => updateRecipient(index, e.target.value)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeRecipient(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addRecipient}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      添加收件人
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={handleTestEmail}
                    disabled={testingEmail}
                  >
                    {testingEmail ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    测试邮件发送
                  </Button>
                  {testResult?.type === 'email' && (
                    <Badge variant={testResult.success ? 'default' : 'destructive'}>
                      {testResult.success ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          发送成功
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3 mr-1" />
                          发送失败
                        </>
                      )}
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Webhook */}
          <TabsContent value="webhook" className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${values.webhook.enabled ? 'bg-green-100' : 'bg-slate-200'}`}>
                  <Webhook className={`w-5 h-5 ${values.webhook.enabled ? 'text-green-600' : 'text-slate-400'}`} />
                </div>
                <div>
                  <h4 className="font-medium text-slate-800">Webhook 通知</h4>
                  <p className="text-sm text-slate-500">发送 HTTP POST 请求到指定 URL</p>
                </div>
              </div>
              <Switch
                checked={values.webhook.enabled}
                onCheckedChange={(checked) => 
                  setValues(prev => ({ ...prev, webhook: { ...prev.webhook, enabled: checked } }))
                }
              />
            </div>

            {values.webhook.enabled && (
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Webhook URL</Label>
                  <Input
                    placeholder="https://example.com/webhook"
                    value={values.webhook.url}
                    onChange={(e) => setValues(prev => ({ 
                      ...prev, 
                      webhook: { ...prev.webhook, url: e.target.value } 
                    }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Secret Key (可选)</Label>
                  <Input
                    type="password"
                    placeholder="用于验证请求签名"
                    value={values.webhook.secret}
                    onChange={(e) => setValues(prev => ({ 
                      ...prev, 
                      webhook: { ...prev.webhook, secret: e.target.value } 
                    }))}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={handleTestWebhook}
                    disabled={testingWebhook}
                  >
                    {testingWebhook ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    测试 Webhook
                  </Button>
                  {testResult?.type === 'webhook' && (
                    <Badge variant={testResult.success ? 'default' : 'destructive'}>
                      {testResult.success ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          发送成功
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3 mr-1" />
                          发送失败
                        </>
                      )}
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* 短信通知 */}
          <TabsContent value="sms" className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${values.sms.enabled ? 'bg-green-100' : 'bg-slate-200'}`}>
                  <MessageSquare className={`w-5 h-5 ${values.sms.enabled ? 'text-green-600' : 'text-slate-400'}`} />
                </div>
                <div>
                  <h4 className="font-medium text-slate-800">短信通知</h4>
                  <p className="text-sm text-slate-500">通过短信服务商发送告警</p>
                </div>
              </div>
              <Switch
                checked={values.sms.enabled}
                onCheckedChange={(checked) => 
                  setValues(prev => ({ ...prev, sms: { ...prev.sms, enabled: checked } }))
                }
              />
            </div>

            {values.sms.enabled && (
              <div className="space-y-4 pt-4">
                <AlertCircle className="w-4 h-4 text-amber-500 inline mr-2" />
                <span className="text-sm text-slate-500">短信通知需要配置第三方短信服务商</span>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>服务商</Label>
                    <Input
                      placeholder="如: 阿里云短信"
                      value={values.sms.provider}
                      onChange={(e) => setValues(prev => ({ 
                        ...prev, 
                        sms: { ...prev.sms, provider: e.target.value } 
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <Input
                      type="password"
                      placeholder="短信服务商 API Key"
                      value={values.sms.apiKey}
                      onChange={(e) => setValues(prev => ({ 
                        ...prev, 
                        sms: { ...prev.sms, apiKey: e.target.value } 
                      }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>手机号列表</Label>
                  <div className="space-y-2">
                    {values.sms.phoneNumbers.map((phone, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          placeholder="13800138000"
                          value={phone}
                          onChange={(e) => updatePhoneNumber(index, e.target.value)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removePhoneNumber(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addPhoneNumber}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      添加手机号
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* 保存按钮 */}
        <div className="flex justify-end pt-4 border-t mt-4">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                保存中...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                保存设置
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
