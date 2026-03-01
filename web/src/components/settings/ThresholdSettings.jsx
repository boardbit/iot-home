import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Thermometer, Droplets, Activity, BatteryCharging, Save, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';

export function ThresholdSettings({ settings, onSave, saving }) {
  const [values, setValues] = useState(settings);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValues(settings);
  }, [settings]);

  const validate = () => {
    const newErrors = {};

    // CH4 启动温度必须小于停止温度
    if (values.ch4Start >= values.ch4Stop) {
      newErrors.ch4Start = '启动温度必须小于停止温度';
      newErrors.ch4Stop = '停止温度必须大于启动温度';
    }

    // 所有温度必须在合理范围内
    const tempFields = ['ch3Alarm', 'ch4Start', 'ch4Stop', 'ch5Trigger1', 'ch5Trigger2', 'ch5Trigger3', 'ch6Enable'];
    tempFields.forEach(field => {
      const val = values[field];
      if (val < -40 || val > 85) {
        newErrors[field] = '温度必须在 -40°C 到 85°C 之间';
      }
    });

    // CH5 触发温度必须递增
    if (values.ch5Trigger1 >= values.ch5Trigger2) {
      newErrors.ch5Trigger1 = '触发温度1必须小于触发温度2';
    }
    if (values.ch5Trigger2 >= values.ch5Trigger3) {
      newErrors.ch5Trigger2 = '触发温度2必须小于触发温度3';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    
    const success = await onSave(values);
    if (success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleReset = () => {
    setValues(settings);
    setErrors({});
  };

  const handleChange = (field, value) => {
    setValues(prev => ({ ...prev, [field]: value }));
    // 清除该字段的错误
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Thermometer className="w-5 h-5" />
              全局阈值设置
            </CardTitle>
            <CardDescription>
              配置系统全局温度阈值参数，应用于所有设备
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
      <CardContent className="space-y-6">
        {/* CH3 相对低温报警 */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertCircle className="w-4 h-4 text-red-500" />
            </div>
            <div>
              <h4 className="font-medium text-slate-800">CH3 相对低温报警</h4>
              <p className="text-sm text-slate-500">当温度低于此阈值时触发报警</p>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ch3Alarm">报警温度 (°C)</Label>
              <Input
                id="ch3Alarm"
                type="number"
                value={values.ch3Alarm}
                onChange={(e) => handleChange('ch3Alarm', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
                className={errors.ch3Alarm ? 'border-red-500' : ''}
              />
              {errors.ch3Alarm && (
                <p className="text-sm text-red-500">{errors.ch3Alarm}</p>
              )}
            </div>
          </div>
        </div>

        {/* CH4 水泵控制 */}
        <div className="space-y-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Droplets className="w-4 h-4 text-blue-500" />
            </div>
            <div>
              <h4 className="font-medium text-slate-800">CH4 水泵控制</h4>
              <p className="text-sm text-slate-500">根据温度自动控制水泵启停</p>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ch4Start">启动温度 (°C)</Label>
              <Input
                id="ch4Start"
                type="number"
                value={values.ch4Start}
                onChange={(e) => handleChange('ch4Start', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
                className={errors.ch4Start ? 'border-red-500' : ''}
              />
              {errors.ch4Start && (
                <p className="text-sm text-red-500">{errors.ch4Start}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ch4Stop">停止温度 (°C)</Label>
              <Input
                id="ch4Stop"
                type="number"
                value={values.ch4Stop}
                onChange={(e) => handleChange('ch4Stop', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
                className={errors.ch4Stop ? 'border-red-500' : ''}
              />
              {errors.ch4Stop && (
                <p className="text-sm text-red-500">{errors.ch4Stop}</p>
              )}
            </div>
          </div>
          
          {values.ch4Start >= values.ch4Stop && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                启动温度必须小于停止温度
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* CH5 滑油泵控制 */}
        <div className="space-y-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
              <Activity className="w-4 h-4 text-orange-500" />
            </div>
            <div>
              <h4 className="font-medium text-slate-800">CH5 滑油泵控制</h4>
              <p className="text-sm text-slate-500">三级触发温度控制滑油泵</p>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="ch5Trigger1">触发温度 1 (°C)</Label>
              <Input
                id="ch5Trigger1"
                type="number"
                value={values.ch5Trigger1}
                onChange={(e) => handleChange('ch5Trigger1', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
                className={errors.ch5Trigger1 ? 'border-red-500' : ''}
              />
              {errors.ch5Trigger1 && (
                <p className="text-sm text-red-500">{errors.ch5Trigger1}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ch5Trigger2">触发温度 2 (°C)</Label>
              <Input
                id="ch5Trigger2"
                type="number"
                value={values.ch5Trigger2}
                onChange={(e) => handleChange('ch5Trigger2', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
                className={errors.ch5Trigger2 ? 'border-red-500' : ''}
              />
              {errors.ch5Trigger2 && (
                <p className="text-sm text-red-500">{errors.ch5Trigger2}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ch5Trigger3">触发温度 3 (°C)</Label>
              <Input
                id="ch5Trigger3"
                type="number"
                value={values.ch5Trigger3}
                onChange={(e) => handleChange('ch5Trigger3', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
                className={errors.ch5Trigger3 ? 'border-red-500' : ''}
              />
              {errors.ch5Trigger3 && (
                <p className="text-sm text-red-500">{errors.ch5Trigger3}</p>
              )}
            </div>
          </div>
        </div>

        {/* CH6 充电控制 */}
        <div className="space-y-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
              <BatteryCharging className="w-4 h-4 text-green-500" />
            </div>
            <div>
              <h4 className="font-medium text-slate-800">CH6 充电控制</h4>
              <p className="text-sm text-slate-500">充电允许温度阈值</p>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ch6Enable">允许充电温度 (°C)</Label>
              <Input
                id="ch6Enable"
                type="number"
                value={values.ch6Enable}
                onChange={(e) => handleChange('ch6Enable', parseFloat(e.target.value))}
                min={-40}
                max={85}
                step={0.1}
              />
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={handleReset} disabled={saving}>
            <RotateCcw className="w-4 h-4 mr-2" />
            重置
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                保存中...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                保存设置
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
