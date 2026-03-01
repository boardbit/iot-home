import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,  } from '@/components/ui/dropdown-menu';
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export function DataExport({ data, dateRange }) {
  const [exporting, setExporting] = useState(false);
  const [exportType, setExportType] = useState('');

  const exportToCSV = async () => {
    if (data.length === 0) return;
    
    setExporting(true);
    setExportType('CSV');

    try {
      // CSV 表头
      const headers = ['时间', '设备ID', '传感器组', '传感器ID', '传感器名称', '温度(°C)', '电量(%)'];
      
      // CSV 数据行
      const rows = data.map((item) => [
        format(new Date(item.timestamp), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN }),
        item.deviceId,
        item.groupId,
        item.sensorId.split('-').pop(), // 提取传感器编号
        item.sensorName,
        item.temperature.toFixed(2),
        item.battery ?? '--',
      ]);

      // 合并为 CSV 内容
      const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

      // 下载文件
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const fileName = `温度数据_${format(dateRange.start, 'yyyyMMdd')}_${format(dateRange.end, 'yyyyMMdd')}.csv`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setTimeout(() => {
        setExporting(false);
        setExportType('');
      }, 500);
    }
  };

  const exportToExcel = async () => {
    if (data.length === 0) return;

    setExporting(true);
    setExportType('Excel');

    try {
      const XLSX = await import('xlsx');
      
      // 工作表数据
      const worksheetData = data.map((item) => ({
        时间: format(new Date(item.timestamp), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN }),
        设备ID: item.deviceId,
        传感器组: `组 ${item.groupId}`,
        传感器ID: item.sensorId.split('-').pop(),
        传感器名称: item.sensorName,
        温度: item.temperature,
        电量: item.battery ?? '--',
        状态: item.temperature < 18 || item.temperature > 30 ? '告警' : '正常',
      }));

      const worksheet = XLSX.utils.json_to_sheet(worksheetData);
      
      // 设置列宽
      const colWidths = [
        { wch: 20 }, // 时间
        { wch: 12 }, // 设备ID
        { wch: 10 }, // 传感器组
        { wch: 12 }, // 传感器ID
        { wch: 15 }, // 传感器名称
        { wch: 10 }, // 温度
        { wch: 8 },  // 电量
        { wch: 8 },  // 状态
      ];
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, '温度数据');
      
      const fileName = `温度数据_${format(dateRange.start, 'yyyyMMdd')}_${format(dateRange.end, 'yyyyMMdd')}.xlsx`;
      XLSX.writeFile(workbook, fileName);
    } finally {
      setTimeout(() => {
        setExporting(false);
        setExportType('');
      }, 500);
    }
  };

  const exportToJSON = () => {
    if (data.length === 0) return;

    setExporting(true);
    setExportType('JSON');

    try {
      const jsonData = data.map((item) => ({
        timestamp: item.timestamp,
        deviceId: item.deviceId,
        groupId: item.groupId,
        sensorId: item.sensorId,
        sensorName: item.sensorName,
        temperature: item.temperature,
        battery: item.battery,
      }));

      const blob = new Blob([JSON.stringify(jsonData, null, 2)], { 
        type: 'application/json;charset=utf-8;' 
      });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const fileName = `温度数据_${format(dateRange.start, 'yyyyMMdd')}_${format(dateRange.end, 'yyyyMMdd')}.json`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setTimeout(() => {
        setExporting(false);
        setExportType('');
      }, 500);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          disabled={exporting || data.length === 0}
          className="min-w-[120px]"
        >
          {exporting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              导出{exportType}中...
            </>
          ) : (
            <>
              <Download className="mr-2 h-4 w-4" />
              导出数据
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportToCSV} disabled={data.length === 0}>
          <FileText className="mr-2 h-4 w-4 text-slate-500" />
          <div>
            <div className="font-medium">导出为 CSV</div>
            <div className="text-xs text-slate-500">逗号分隔值，兼容 Excel</div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportToExcel} disabled={data.length === 0}>
          <FileSpreadsheet className="mr-2 h-4 w-4 text-green-500" />
          <div>
            <div className="font-medium">导出为 Excel</div>
            <div className="text-xs text-slate-500">Microsoft Excel 格式</div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportToJSON} disabled={data.length === 0}>
          <div className="mr-2 h-4 w-4 flex items-center justify-center text-blue-500 font-mono text-xs font-bold">
            {'{ }'}
          </div>
          <div>
            <div className="font-medium">导出为 JSON</div>
            <div className="text-xs text-slate-500">JSON 数据格式</div>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
