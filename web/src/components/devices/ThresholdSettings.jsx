import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, RotateCcw } from 'lucide-react';

const defaultThresholds = {
  ch3Threshold: 25.0,
  ch4StartThreshold: 22.0,
  ch4StopThreshold: 60.0,
  ch5Trigger35: 35.0,
  ch5Trigger45: 45.0,
  ch5Trigger55: 55.0,
  ch5Duration: 30,
  ch6Enabled: true,
  hysteresis: 2.0,
};

export function ThresholdSettings({ thresholds, onSave }) {
  const [values, setValues] = useState(
    thresholds || defaultThresholds
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const validate = () => {
    if (values.ch4StartThreshold >= values.ch4StopThreshold) {
      setError('CH4 启动温度必须低于停止温度');
      return false;
    }
    if (values.ch3Threshold < -40 || values.ch3Threshold > 85) {
      setError('CH3 阈值必须在 -40°C 到 85°C 之间');
      return false;
    }
    setError('');
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(values);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setValues(defaultThresholds);
    setError('');
  };

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive" className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700">{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* CH3 报警阈值 */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-slate-800">CH3 低温报警</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">报警阈值 (°C)</label>
              <Input
                type="number"
                step="0.1"
                value={values.ch3Threshold}
                onChange={(e) =>
                  setValues({ ...values, ch3Threshold: parseFloat(e.target.value) })
                }
                className="mt-1 bg-white border-slate-300"
              />
              <p className="text-xs text-slate-500 mt-1">
                当温度 ≤ 此值时触发报警
              </p>
            </div>
          </CardContent>
        </Card>

        {/* CH4 水泵控制 */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-slate-800">CH4 水泵控制</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700">启动温度 (°C)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={values.ch4StartThreshold}
                  onChange={(e) =>
                    setValues({
                      ...values,
                      ch4StartThreshold: parseFloat(e.target.value),
                    })
                  }
                  className="mt-1 bg-white border-slate-300"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">停止温度 (°C)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={values.ch4StopThreshold}
                  onChange={(e) =>
                    setValues({
                      ...values,
                      ch4StopThreshold: parseFloat(e.target.value),
                    })
                  }
                  className="mt-1 bg-white border-slate-300"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              温度 ≤ 启动值时水泵启动，≥ 停止值时停止
            </p>
          </CardContent>
        </Card>

        {/* CH5 滑油泵控制 */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-slate-800">CH5 滑油泵控制</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {[
                { key: 'ch5Trigger35', label: '35°C 触发', color: 'text-yellow-600' },
                { key: 'ch5Trigger45', label: '45°C 触发', color: 'text-orange-600' },
                { key: 'ch5Trigger55', label: '55°C 触发', color: 'text-red-600' },
              ].map(({ key, label, color }) => (
                <div key={key} className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${color}`}>{label}</span>
                  <Switch
                    checked={values[key]}
                    onCheckedChange={(checked) =>
                      setValues({ ...values, [key]: checked })
                    }
                  />
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100">
              <label className="text-sm font-medium text-slate-700">运行时长 (秒)</label>
              <Input
                type="number"
                value={values.ch5Duration}
                onChange={(e) =>
                  setValues({ ...values, ch5Duration: parseInt(e.target.value) })
                }
                className="mt-1 bg-white border-slate-300"
              />
            </div>
          </CardContent>
        </Card>

        {/* CH6 充电控制 */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-slate-800">CH6 充电控制</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-700">启用充电</span>
              <Switch
                checked={values.ch6Enabled}
                onCheckedChange={(checked) =>
                  setValues({ ...values, ch6Enabled: checked })
                }
              />
            </div>
            <p className="text-xs text-slate-500">
              当 CH4 和 CH5 都停止时允许充电
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 滞回值设置 */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-slate-800">滞回控制</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-w-xs">
            <label className="text-sm font-medium text-slate-700">滞回值 (°C)</label>
            <Input
              type="number"
              step="0.1"
              value={values.hysteresis}
              onChange={(e) =>
                setValues({ ...values, hysteresis: parseFloat(e.target.value) })
              }
              className="mt-1 bg-white border-slate-300"
            />
            <p className="text-xs text-slate-500 mt-1">
              防止控制频繁切换的缓冲值
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      <div className="flex gap-4">
        <Button 
          onClick={handleSave} 
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {saving ? '保存中...' : '保存配置'}
        </Button>
        <Button 
          variant="outline" 
          onClick={handleReset}
          className="border-slate-300 text-slate-700"
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          恢复默认
        </Button>
      </div>
    </div>
  );
}
