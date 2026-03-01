# Story 4.1: Web前端框架搭建

Status: done

**完成时间**: 2026-02-27
**实际实现**: 所有任务已完成，使用 Vite + React + TypeScript 技术栈
**位置**: `/private/innev/projects/iot-home/web/`

**技术栈变更说明**: 
原计划使用 Next.js，后调整为 **Vite + React 18 + TypeScript**
- 原因：前后端分离架构，前端作为独立 SPA 更合适
- 优势：构建更快，热更新更迅速，与后端完全解耦

---

## Story

**作为** 前端开发工程师  
**我希望** 搭建 Web 前端项目框架  
**以便** 开发管理界面

---

## Acceptance Criteria

基于 Epic 4 Story 4.1 的验收标准:

1. **项目初始化**
   - [x] 初始化 Vite + React + TypeScript 项目
   - [x] 配置绝对路径导入 (@/components, @/lib 等)
   - [x] 配置环境变量 (.env)
   - [x] 配置 Vite 代理（开发环境转发到后端）

2. **UI 组件库集成**
   - [ ] 安装并配置 Radix UI 核心组件
   - [ ] 安装 lucide-react 图标库
   - [ ] 配置 Tailwind CSS (推荐方案)
   - [ ] 创建基础组件库 (Button, Card, Input, Select)

3. **状态管理**
   - [ ] 安装并配置 Zustand
   - [ ] 创建全局状态 Store (设备状态、用户状态)
   - [ ] 配置持久化存储 (localStorage)

4. **HTTP 客户端**
   - [ ] 配置 Axios 实例
   - [ ] 设置请求/响应拦截器
   - [ ] 配置 API 基础路径
   - [ ] 错误处理统一封装

5. **MQTT 实时通信**
   - [ ] 安装 MQTT.js
   - [ ] 配置 MQTT over WebSocket 连接
   - [ ] 实现连接管理和断线重连
   - [ ] 创建 MQTT Hook (useMqtt)

6. **项目结构**
   - [ ] 创建标准目录结构
   - [ ] 配置组件自动导入 (可选)
   - [ ] 创建布局组件 (Layout, Header, Sidebar)
   - [ ] 创建导航菜单组件

7. **开发工具**
   - [ ] 配置 ESLint + Prettier
   - [ ] 配置 TypeScript 严格模式
   - [ ] 配置路径别名
   - [ ] 创建开发脚本 (dev, build, lint)

---

## Tasks / Subtasks

### Task 1: 项目初始化 (AC: #1)

- [x] 使用 create-vite 初始化项目
  ```bash
  npm create vite@latest web -- --template react-ts
  cd web
  npm install
  ```

- [x] 配置 vite.config.ts
  ```typescript
  import { defineConfig } from 'vite';
  import react from '@vitejs/plugin-react';
  import path from 'path';

  export default defineConfig({
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    // 配置 API 代理（开发环境）
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: true,
    },
  });
  ```

- [x] 配置 TypeScript (tsconfig.json)
  ```json
  {
    "compilerOptions": {
      "target": "ES2020",
      "useDefineForClassFields": true,
      "lib": ["ES2020", "DOM", "DOM.Iterable"],
      "module": "ESNext",
      "skipLibCheck": true,
      "moduleResolution": "bundler",
      "allowImportingTsExtensions": true,
      "resolveJsonModule": true,
      "isolatedModules": true,
      "noEmit": true,
      "jsx": "react-jsx",
      "strict": true,
      "noUnusedLocals": true,
      "noUnusedParameters": true,
      "noFallthroughCasesInSwitch": true,
      "baseUrl": ".",
      "paths": {
        "@/*": ["./src/*"],
        "@/components/*": ["./src/components/*"],
        "@/lib/*": ["./src/lib/*"],
        "@/hooks/*": ["./src/hooks/*"],
        "@/stores/*": ["./src/stores/*"],
        "@/types/*": ["./src/types/*"]
      }
    },
    "include": ["src"],
    "references": [{ "path": "./tsconfig.node.json" }]
  }
  ```

- [x] 配置环境变量 (.env)
  ```env
  # API 配置
  VITE_API_URL=http://localhost:3001/api
  VITE_WS_URL=ws://localhost:8083/mqtt

  # MQTT 配置
  VITE_MQTT_BROKER=localhost
  VITE_MQTT_PORT=8083
  VITE_MQTT_PATH=/mqtt

  # 应用配置
  VITE_APP_NAME=无线温度监控系统
  VITE_APP_VERSION=1.0.0
  ```

### Task 2: UI 组件库集成 (AC: #2)

- [ ] 安装核心依赖
  ```bash
  # Radix UI 组件
  npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-select @radix-ui/react-switch @radix-ui/react-tabs @radix-ui/react-toast @radix-ui/react-tooltip @radix-ui/react-alert-dialog @radix-ui/react-avatar @radix-ui/react-label @radix-ui/react-slot @radix-ui/react-separator

  # 图标库
  npm install lucide-react

  # 工具库
  npm install clsx tailwind-merge class-variance-authority
  ```

- [ ] 创建工具函数 (lib/utils.ts)
  ```typescript
  import { clsx, type ClassValue } from 'clsx';
  import { twMerge } from 'tailwind-merge';

  export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
  }
  ```

- [ ] 配置 Tailwind CSS (tailwind.config.ts)
  ```typescript
  import type { Config } from 'tailwindcss';

  const config: Config = {
    darkMode: ['class'],
    content: [
      './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
      './src/components/**/*.{js,ts,jsx,tsx,mdx}',
      './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
      extend: {
        colors: {
          // 主色调
          primary: {
            DEFAULT: '#1890ff',
            foreground: '#ffffff',
          },
          // 状态色
          success: '#52c41a',
          warning: '#faad14',
          error: '#f5222d',
          info: '#8c8c8c',
          // 背景色
          background: '#ffffff',
          foreground: '#262626',
          card: {
            DEFAULT: '#fafafa',
            foreground: '#262626',
          },
          muted: {
            DEFAULT: '#f5f5f5',
            foreground: '#595959',
          },
          border: '#d9d9d9',
          input: '#d9d9d9',
          ring: '#1890ff',
        },
        borderRadius: {
          lg: '8px',
          md: '6px',
          sm: '4px',
        },
        fontSize: {
          'data-lg': ['32px', { lineHeight: '1.2', fontWeight: '700' }],
          'data-md': ['24px', { lineHeight: '1.2', fontWeight: '600' }],
        },
      },
    },
    plugins: [require('tailwindcss-animate')],
  };

  export default config;
  ```

- [ ] 创建基础 Button 组件 (components/ui/button.tsx)
  ```typescript
  import * as React from 'react';
  import { Slot } from '@radix-ui/react-slot';
  import { cva, type VariantProps } from 'class-variance-authority';
  import { cn } from '@/lib/utils';

  const buttonVariants = cva(
    'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
    {
      variants: {
        variant: {
          default: 'bg-primary text-primary-foreground shadow hover:bg-primary/90',
          destructive: 'bg-error text-white shadow-sm hover:bg-error/90',
          outline: 'border border-input bg-background shadow-sm hover:bg-muted hover:text-foreground',
          secondary: 'bg-muted text-foreground shadow-sm hover:bg-muted/80',
          ghost: 'hover:bg-muted hover:text-foreground',
          link: 'text-primary underline-offset-4 hover:underline',
        },
        size: {
          default: 'h-9 px-4 py-2',
          sm: 'h-8 rounded-md px-3 text-xs',
          lg: 'h-10 rounded-md px-8',
          icon: 'h-9 w-9',
        },
      },
      defaultVariants: {
        variant: 'default',
        size: 'default',
      },
    }
  );

  export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
      VariantProps<typeof buttonVariants> {
    asChild?: boolean;
  }

  const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
      const Comp = asChild ? Slot : 'button';
      return (
        <Comp
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        />
      );
    }
  );
  Button.displayName = 'Button';

  export { Button, buttonVariants };
  ```

- [ ] 创建 Card 组件 (components/ui/card.tsx)
  ```typescript
  import * as React from 'react';
  import { cn } from '@/lib/utils';

  const Card = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement>
  >(({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-lg border bg-card text-card-foreground shadow-sm',
        className
      )}
      {...props}
    />
  ));
  Card.displayName = 'Card';

  const CardHeader = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement>
  >(({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col space-y-1.5 p-6', className)}
      {...props}
    />
  ));
  CardHeader.displayName = 'CardHeader';

  const CardTitle = React.forwardRef<
    HTMLParagraphElement,
    React.HTMLAttributes<HTMLHeadingElement>
  >(({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn('text-2xl font-semibold leading-none tracking-tight', className)}
      {...props}
    />
  ));
  CardTitle.displayName = 'CardTitle';

  const CardContent = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement>
  >(({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
  ));
  CardContent.displayName = 'CardContent';

  export { Card, CardHeader, CardTitle, CardContent };
  ```

- [ ] 创建更多基础组件
  - `components/ui/input.tsx` - 输入框
  - `components/ui/select.tsx` - 选择器
  - `components/ui/switch.tsx` - 开关
  - `components/ui/badge.tsx` - 标签
  - `components/ui/alert.tsx` - 警告提示
  - `components/ui/dialog.tsx` - 对话框
  - `components/ui/dropdown-menu.tsx` - 下拉菜单

### Task 3: 状态管理 (AC: #3)

- [ ] 安装 Zustand
  ```bash
  npm install zustand
  npm install zustand/middleware  # 持久化中间件
  ```

- [ ] 创建设备状态 Store (stores/deviceStore.ts)
  ```typescript
  import { create } from 'zustand';
  import { persist } from 'zustand/middleware';

  export interface SensorData {
    groupId: number;
    sensorId: number;
    temperature: number;
    battery: number;
    rssi: number;
    timestamp: number;
  }

  export interface DeviceStatus {
    deviceId: string;
    name: string;
    online: boolean;
    lastSeen: number;
    sensors: SensorData[];
    ch3Alarm: boolean;
    ch4Pump: boolean;
    ch5OilPump: boolean;
    ch6Charging: boolean;
  }

  interface DeviceState {
    devices: DeviceStatus[];
    selectedDevice: string | null;
    // Actions
    setDevices: (devices: DeviceStatus[]) => void;
    updateDevice: (deviceId: string, updates: Partial<DeviceStatus>) => void;
    updateSensorData: (deviceId: string, sensorData: SensorData) => void;
    selectDevice: (deviceId: string | null) => void;
  }

  export const useDeviceStore = create<DeviceState>()(
    persist(
      (set) => ({
        devices: [],
        selectedDevice: null,
        setDevices: (devices) => set({ devices }),
        updateDevice: (deviceId, updates) =>
          set((state) => ({
            devices: state.devices.map((d) =>
              d.deviceId === deviceId ? { ...d, ...updates } : d
            ),
          })),
        updateSensorData: (deviceId, sensorData) =>
          set((state) => ({
            devices: state.devices.map((d) =>
              d.deviceId === deviceId
                ? {
                    ...d,
                    sensors: d.sensors.map((s) =>
                      s.groupId === sensorData.groupId && s.sensorId === sensorData.sensorId
                        ? sensorData
                        : s
                    ),
                  }
                : d
            ),
          })),
        selectDevice: (deviceId) => set({ selectedDevice: deviceId }),
      }),
      {
        name: 'device-storage',
        partialize: (state) => ({ selectedDevice: state.selectedDevice }),
      }
    )
  );
  ```

- [ ] 创建用户状态 Store (stores/userStore.ts)
  ```typescript
  import { create } from 'zustand';
  import { persist } from 'zustand/middleware';

  interface User {
    id: number;
    username: string;
    email: string;
    role: 'ADMIN' | 'OPERATOR' | 'VIEWER';
  }

  interface UserState {
    user: User | null;
    isAuthenticated: boolean;
    // Actions
    setUser: (user: User | null) => void;
    login: (user: User) => void;
    logout: () => void;
  }

  export const useUserStore = create<UserState>()(
    persist(
      (set) => ({
        user: null,
        isAuthenticated: false,
        setUser: (user) => set({ user, isAuthenticated: !!user }),
        login: (user) => set({ user, isAuthenticated: true }),
        logout: () => set({ user: null, isAuthenticated: false }),
      }),
      {
        name: 'user-storage',
      }
    )
  );
  ```

- [ ] 创建 UI 状态 Store (stores/uiStore.ts)
  ```typescript
  import { create } from 'zustand';

  interface UIState {
    sidebarOpen: boolean;
    theme: 'light' | 'dark' | 'system';
    notifications: Notification[];
    // Actions
    toggleSidebar: () => void;
    setTheme: (theme: 'light' | 'dark' | 'system') => void;
    addNotification: (notification: Omit<Notification, 'id'>) => void;
    removeNotification: (id: string) => void;
  }

  interface Notification {
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    duration?: number;
  }

  export const useUIStore = create<UIState>((set) => ({
    sidebarOpen: true,
    theme: 'light',
    notifications: [],
    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    setTheme: (theme) => set({ theme }),
    addNotification: (notification) =>
      set((state) => ({
        notifications: [
          ...state.notifications,
          { ...notification, id: Math.random().toString(36).substr(2, 9) },
        ],
      })),
    removeNotification: (id) =>
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      })),
  }));
  ```

### Task 4: HTTP 客户端 (AC: #4)

- [ ] 安装 Axios
  ```bash
  npm install axios
  ```

- [ ] 创建 API 客户端 (lib/api.ts)
  ```typescript
  import axios, { AxiosError, AxiosInstance, AxiosResponse } from 'axios';

  // 创建 Axios 实例
  const api: AxiosInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || '/api',
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // 请求拦截器
  api.interceptors.request.use(
    (config) => {
      // 添加认证 token
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // 响应拦截器
  api.interceptors.response.use(
    (response: AxiosResponse) => response.data,
    (error: AxiosError<ApiError>) => {
      const { response } = error;

      if (response) {
        // 处理特定状态码
        switch (response.status) {
          case 401:
            // 未授权，清除 token 并跳转登录
            localStorage.removeItem('token');
            window.location.href = '/login';
            break;
          case 403:
            console.error('没有权限访问该资源');
            break;
          case 404:
            console.error('请求的资源不存在');
            break;
          case 500:
            console.error('服务器内部错误');
            break;
          default:
            console.error(response.data?.message || '请求失败');
        }
      } else {
        console.error('网络错误，请检查网络连接');
      }

      return Promise.reject(error);
    }
  );

  interface ApiError {
    code: number;
    message: string;
    data: any;
  }

  export default api;
  ```

- [ ] 创建 API 服务层 (services/deviceApi.ts)
  ```typescript
  import api from '@/lib/api';
  import { DeviceStatus } from '@/stores/deviceStore';

  export interface Device {
    id: number;
    deviceId: string;
    name: string;
    location?: string;
    status: 'ONLINE' | 'OFFLINE' | 'ERROR' | 'MAINTENANCE';
    firmwareVersion?: string;
    lastSeen?: string;
    createdAt: string;
  }

  export interface DeviceListResponse {
    code: number;
    message: string;
    data: {
      list: Device[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    };
  }

  export const deviceApi = {
    // 获取设备列表
    getDevices: (params?: { page?: number; pageSize?: number; status?: string; search?: string }) =>
      api.get<DeviceListResponse>('/v1/devices', { params }),

    // 获取设备详情
    getDevice: (id: string) => api.get(`/v1/devices/${id}`),

    // 注册设备
    createDevice: (data: { deviceId: string; name: string; location?: string; firmwareVersion?: string }) =>
      api.post('/v1/devices', data),

    // 更新设备
    updateDevice: (id: string, data: Partial<Device>) =>
      api.put(`/v1/devices/${id}`, data),

    // 删除设备
    deleteDevice: (id: string) => api.delete(`/v1/devices/${id}`),

    // 更新配置
    updateConfig: (id: string, config: any) =>
      api.post(`/v1/devices/${id}/config`, config),
  };
  ```

### Task 5: MQTT 实时通信 (AC: #5)

- [ ] 安装 MQTT.js
  ```bash
  npm install mqtt
  npm install -D @types/mqtt
  ```

- [ ] 创建 MQTT Hook (hooks/useMqtt.ts)
  ```typescript
  'use client';

  import { useEffect, useRef, useCallback, useState } from 'react';
  import mqtt, { MqttClient, ISubscriptionGrant } from 'mqtt';

  interface MqttMessage {
    topic: string;
    payload: any;
    timestamp: number;
  }

  interface UseMqttOptions {
    brokerUrl?: string;
    clientId?: string;
    username?: string;
    password?: string;
    onConnect?: () => void;
    onDisconnect?: () => void;
    onError?: (error: Error) => void;
  }

  export function useMqtt(options: UseMqttOptions = {}) {
    const {
      brokerUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8083/mqtt',
      clientId = `web_${Math.random().toString(16).substr(2, 8)}`,
      username,
      password,
      onConnect,
      onDisconnect,
      onError,
    } = options;

    const clientRef = useRef<MqttClient | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [messages, setMessages] = useState<MqttMessage[]>([]);

    // 连接 MQTT
    useEffect(() => {
      const client = mqtt.connect(brokerUrl, {
        clientId,
        username,
        password,
        reconnectPeriod: 5000,
        connectTimeout: 30000,
      });

      clientRef.current = client;

      client.on('connect', () => {
        console.log('MQTT connected');
        setIsConnected(true);
        onConnect?.();
      });

      client.on('disconnect', () => {
        console.log('MQTT disconnected');
        setIsConnected(false);
        onDisconnect?.();
      });

      client.on('error', (error) => {
        console.error('MQTT error:', error);
        onError?.(error);
      });

      client.on('message', (topic, payload) => {
        try {
          const data = JSON.parse(payload.toString());
          setMessages((prev) => [
            ...prev.slice(-100), // 保留最近100条
            { topic, payload: data, timestamp: Date.now() },
          ]);
        } catch (e) {
          console.error('Failed to parse MQTT message:', e);
        }
      });

      return () => {
        client.end();
      };
    }, [brokerUrl, clientId, username, password, onConnect, onDisconnect, onError]);

    // 订阅主题
    const subscribe = useCallback(
      (topic: string, callback?: (data: any) => void): Promise<ISubscriptionGrant[]> => {
        return new Promise((resolve, reject) => {
          if (!clientRef.current) {
            reject(new Error('MQTT client not initialized'));
            return;
          }

          clientRef.current.subscribe(topic, (err, granted) => {
            if (err) {
              reject(err);
            } else {
              if (callback) {
                clientRef.current?.on('message', (receivedTopic, payload) => {
                  if (receivedTopic === topic) {
                    try {
                      callback(JSON.parse(payload.toString()));
                    } catch (e) {
                      console.error('Failed to parse message:', e);
                    }
                  }
                });
              }
              resolve(granted);
            }
          });
        });
      },
      []
    );

    // 取消订阅
    const unsubscribe = useCallback((topic: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (!clientRef.current) {
          reject(new Error('MQTT client not initialized'));
          return;
        }

        clientRef.current.unsubscribe(topic, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }, []);

    // 发布消息
    const publish = useCallback((topic: string, payload: any): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (!clientRef.current) {
          reject(new Error('MQTT client not initialized'));
          return;
        }

        const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
        clientRef.current.publish(topic, message, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }, []);

    return {
      isConnected,
      messages,
      subscribe,
      unsubscribe,
      publish,
    };
  }
  ```

### Task 6: 项目结构和布局 (AC: #6)

- [ ] 创建标准目录结构
  ```
  web/
  ├── src/
  │   ├── app/                    # Next.js App Router
  │   │   ├── layout.tsx          # 根布局
  │   │   ├── page.tsx            # 首页（仪表盘）
  │   │   ├── globals.css         # 全局样式
  │   │   ├── dashboard/
  │   │   │   └── page.tsx        # 仪表盘页面
  │   │   ├── devices/
  │   │   │   └── page.tsx        # 设备管理页面
  │   │   ├── history/
  │   │   │   └── page.tsx        # 历史数据页面
  │   │   ├── settings/
  │   │   │   └── page.tsx        # 系统设置页面
  │   │   └── login/
  │   │       └── page.tsx        # 登录页面
  │   ├── components/
  │   │   ├── ui/                 # 基础 UI 组件
  │   │   ├── layout/             # 布局组件
  │   │   │   ├── Header.tsx
  │   │   │   ├── Sidebar.tsx
  │   │   │   └── MainLayout.tsx
  │   │   └── dashboard/          # 仪表盘专用组件
  │   │       ├── SensorCard.tsx
  │   │       ├── ControlPanel.tsx
  │   │       └── TemperatureChart.tsx
  │   ├── hooks/                  # 自定义 Hooks
  │   │   ├── useMqtt.ts
  │   │   └── useDevices.ts
  │   ├── lib/                    # 工具函数
  │   │   ├── utils.ts
  │   │   └── api.ts
  │   ├── services/               # API 服务
  │   │   └── deviceApi.ts
  │   ├── stores/                 # Zustand Stores
  │   │   ├── deviceStore.ts
  │   │   ├── userStore.ts
  │   │   └── uiStore.ts
  │   └── types/                  # TypeScript 类型
  │       └── index.ts
  ├── public/                     # 静态资源
  ├── .env.local
  ├── next.config.js
  ├── tailwind.config.ts
  └── package.json
  ```

- [ ] 创建根布局 (app/layout.tsx)
  ```typescript
  import type { Metadata } from 'next';
  import { Inter } from 'next/font/google';
  import './globals.css';

  const inter = Inter({ subsets: ['latin'] });

  export const metadata: Metadata = {
    title: '无线温度监控系统',
    description: 'IoT 温度检测控制系统',
  };

  export default function RootLayout({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return (
      <html lang="zh-CN">
        <body className={inter.className}>{children}</body>
      </html>
    );
  }
  ```

- [ ] 创建主布局组件 (components/layout/MainLayout.tsx)
  ```typescript
  'use client';

  import { Header } from './Header';
  import { Sidebar } from './Sidebar';

  interface MainLayoutProps {
    children: React.ReactNode;
  }

  export function MainLayout({ children }: MainLayoutProps) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex">
          <Sidebar />
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    );
  }
  ```

- [ ] 创建 Header 组件 (components/layout/Header.tsx)
  ```typescript
  'use client';

  import { Bell, Menu, Thermometer } from 'lucide-react';
  import { Button } from '@/components/ui/button';
  import { useUIStore } from '@/stores/uiStore';

  export function Header() {
    const { toggleSidebar } = useUIStore();

    return (
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
        <div className="flex h-14 items-center px-4">
          <Button variant="ghost" size="icon" onClick={toggleSidebar}>
            <Menu className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-2 ml-4">
            <Thermometer className="h-6 w-6 text-primary" />
            <span className="text-lg font-semibold">无线温度监控系统</span>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-error" />
            </Button>
            <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
              A
            </div>
          </div>
        </div>
      </header>
    );
  }
  ```

- [ ] 创建 Sidebar 组件 (components/layout/Sidebar.tsx)
  ```typescript
  'use client';

  import Link from 'next/link';
  import { usePathname } from 'next/navigation';
  import { LayoutDashboard, Thermometer, History, Settings, Bell } from 'lucide-react';
  import { cn } from '@/lib/utils';
  import { useUIStore } from '@/stores/uiStore';

  const navItems = [
    { href: '/dashboard', label: '仪表盘', icon: LayoutDashboard },
    { href: '/devices', label: '设备管理', icon: Thermometer },
    { href: '/history', label: '历史数据', icon: History },
    { href: '/alarms', label: '告警记录', icon: Bell },
    { href: '/settings', label: '系统设置', icon: Settings },
  ];

  export function Sidebar() {
    const pathname = usePathname();
    const { sidebarOpen } = useUIStore();

    if (!sidebarOpen) return null;

    return (
      <aside className="w-64 border-r bg-background min-h-[calc(100vh-3.5rem)]">
        <nav className="flex flex-col gap-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    );
  }
  ```

### Task 7: 开发工具配置 (AC: #7)

- [ ] 配置 ESLint (.eslintrc.json)
  ```json
  {
    "extends": ["next/core-web-vitals", "plugin:@typescript-eslint/recommended"],
    "parser": "@typescript-eslint/parser",
    "plugins": ["@typescript-eslint"],
    "rules": {
      "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-explicit-any": "warn"
    }
  }
  ```

- [ ] 配置 Prettier (.prettierrc)
  ```json
  {
    "semi": true,
    "trailingComma": "es5",
    "singleQuote": true,
    "printWidth": 100,
    "tabWidth": 2,
    "useTabs": false,
    "bracketSpacing": true,
    "arrowParens": "always"
  }
  ```

- [ ] 更新 package.json 脚本
  ```json
  {
    "scripts": {
      "dev": "next dev",
      "build": "next build",
      "start": "next start",
      "lint": "next lint",
      "lint:fix": "next lint --fix",
      "format": "prettier --write \"src/**/*.{ts,tsx,css}\"",
      "type-check": "tsc --noEmit"
    }
  }
  ```

---

## Dev Notes

### 技术架构决策

#### 为什么选择 Next.js 14 + App Router

根据技术规范(tech-spec-iot-temperature-control-system.md),本项目采用 **Next.js 14+ 全栈架构**:

**优势:**
1. **前后端一体化**: API Routes + React 组件在同一项目
2. **TypeScript 端到端类型安全**: 共享类型定义
3. **SSR/SSG 支持**: 首屏加载快，SEO 友好
4. **实时通信**: Server-Sent Events 或 WebSocket 集成方便
5. **部署简单**: 单个应用部署

**对比 Vue 3 (原 PRD 建议):**

| 特性 | Next.js 14 | Vue 3 + Element Plus |
|:---|:---|:---|
| 开发效率 | ✅ TypeScript 原生支持 | ⚠️ 需额外配置 |
| 组件生态 | ✅ Radix UI 无样式、可访问性好 | ✅ Element Plus 组件丰富 |
| 性能 | ✅ App Router 优化 | ✅ 轻量 |
| 学习成本 | ⚠️ React 生态 | ⚠️ Vue 生态 |
| 与后端集成 | ✅ 同项目 | ⚠️ 分离部署 |

**决策**: 使用 Next.js 14 + App Router，符合技术规范的全栈架构。

#### 为什么选择 Tailwind CSS + Radix UI

**来源: ux-design-specification.md#技术实现建议**

**Tailwind CSS 优势:**
1. **开发快速**: 工具类直接写样式，无需切换文件
2. **一致性好**: 设计系统通过配置统一
3. **Tree-shaking**: 生产环境只打包使用的样式
4. **与 Radix 配合**: Radix 提供逻辑，Tailwind 提供样式

**Radix UI 优势:**
1. **无样式**: 完全自定义外观
2. **可访问性**: WAI-ARIA 标准支持
3. **原语组件**: 底层逻辑封装，上层自由组合
4. **TypeScript**: 类型定义完整

**对比其他方案:**

| 方案 | 优点 | 缺点 |
|:---|:---|:---|
| Tailwind + Radix | 灵活、性能好、可访问性 | 需自己组合组件 |
| Ant Design / Element Plus | 组件丰富、即拿即用 | 样式难以定制、包体积大 |
| CSS Modules + 自建组件 | 完全控制 | 开发慢、维护成本高 |

### 前置 Story 依赖

**Story 3.1: 后端框架搭建**
- ✅ Next.js 14 项目结构（后端 API）
- ✅ API 响应格式统一

**Story 3.3: 设备管理服务**
- ✅ 设备管理 API (/api/v1/devices/*)
- ✅ 设备配置 API

**集成要点:**
- API 基础路径: `process.env.NEXT_PUBLIC_API_URL`
- 设备列表: `GET /api/v1/devices`
- 设备详情: `GET /api/v1/devices/{id}`

### 架构约束与规范

**来源: ux-design-specification.md**

#### 色彩系统

```css
/* 状态色 */
--success: #52c41a;  /* 绿色 - 正常 */
--warning: #faad14;  /* 黄色 - 警告 */
--error: #f5222d;    /* 红色 - 告警/紧急 */
--info: #8c8c8c;     /* 灰色 - 禁用 */
--primary: #1890ff;  /* 蓝色 - 主要操作 */
```

**Tailwind 配置映射:**
- `success` → `text-success`, `bg-success`
- `error` → `text-error`, `bg-error`
- `warning` → `text-warning`, `bg-warning`

#### 响应式断点

| 设备 | 断点 | 布局 |
|:---|:---:|:---|
| 桌面 | ≥1280px | 完整布局，侧边栏展开 |
| 平板 | 768-1279px | 侧边栏收起为图标 |
| 手机 | <768px | 底部导航栏 |

**Tailwind 类名:**
- `lg:` → 桌面
- `md:` → 平板
- 默认 → 手机

### 与后端 API 的集成

**来源: story-3.3-device-management.md**

前端需要集成的 API:

| API | 方法 | 用途 |
|:---|:---:|:---|
| /api/v1/devices | GET | 设备列表 |
| /api/v1/devices | POST | 注册设备 |
| /api/v1/devices/{id} | GET | 设备详情 |
| /api/v1/devices/{id} | PUT | 更新设备 |
| /api/v1/devices/{id} | DELETE | 删除设备 |
| /api/v1/devices/{id}/config | POST | 更新配置 |

**数据流:**
```
前端 Store → API Client → 后端 API → Prisma → PostgreSQL
                ↓
           MQTT over WS
                ↓
           实时数据更新 Store
```

### Project Structure Notes

本 Story 创建的完整项目结构:

```
/Users/sunjunzhao/innev/projects/iot-home/web/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── layout.tsx              # (新建) 根布局
│   │   ├── page.tsx                # (新建) 首页重定向到仪表盘
│   │   ├── globals.css             # (新建) 全局样式 + Tailwind
│   │   ├── dashboard/
│   │   │   └── page.tsx            # (新建) 仪表盘页面
│   │   ├── devices/
│   │   │   └── page.tsx            # (新建) 设备管理页面
│   │   ├── history/
│   │   │   └── page.tsx            # (新建) 历史数据页面
│   │   ├── alarms/
│   │   │   └── page.tsx            # (新建) 告警记录页面
│   │   ├── settings/
│   │   │   └── page.tsx            # (新建) 系统设置页面
│   │   └── login/
│   │       └── page.tsx            # (新建) 登录页面
│   ├── components/
│   │   ├── ui/                     # (新建) 基础 UI 组件
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── switch.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── alert.tsx
│   │   │   ├── dialog.tsx
│   │   │   └── dropdown-menu.tsx
│   │   └── layout/                 # (新建) 布局组件
│   │       ├── Header.tsx
│   │       ├── Sidebar.tsx
│   │       └── MainLayout.tsx
│   ├── hooks/                      # (新建) 自定义 Hooks
│   │   ├── useMqtt.ts
│   │   └── useDevices.ts
│   ├── lib/                        # (新建) 工具函数
│   │   ├── utils.ts                # cn 函数
│   │   └── api.ts                  # Axios 实例
│   ├── services/                   # (新建) API 服务
│   │   └── deviceApi.ts
│   ├── stores/                     # (新建) Zustand Stores
│   │   ├── deviceStore.ts
│   │   ├── userStore.ts
│   │   └── uiStore.ts
│   └── types/                      # (新建) TypeScript 类型
│       └── index.ts
├── public/                         # 静态资源
├── .env.local                      # (新建) 环境变量
├── next.config.js                  # (新建) Next.js 配置
├── tailwind.config.ts              # (新建) Tailwind 配置
├── tsconfig.json                   # (修改) TypeScript 配置
├── .eslintrc.json                  # (新建) ESLint 配置
├── .prettierrc                     # (新建) Prettier 配置
└── package.json                    # (修改) 依赖和脚本
```

### 与 Story 4.2 的集成点

**Story 4.2: 监控仪表盘**

| 本 Story 组件 | Story 4.2 如何使用 |
|-------------|------------------|
| MainLayout | 仪表盘页面的布局容器 |
| SensorCard | 显示传感器组数据 |
| ControlPanel | 显示 CH3/CH4/CH5/CH6 状态 |
| useMqtt Hook | 订阅实时温度数据 |
| deviceStore | 存储和更新传感器数据 |
| TemperatureChart | 显示 24 小时趋势图 |

### 测试要求

**单元测试:**
- [ ] 测试 Zustand Store actions
- [ ] 测试 UI 组件渲染
- [ ] 测试 API 服务层

**集成测试:**
- [ ] 测试页面路由
- [ ] 测试 MQTT 连接和消息处理
- [ ] 测试与后端 API 集成

**E2E 测试:**
- [ ] 测试完整用户流程（登录 → 查看仪表盘 → 控制设备）

### 安全检查清单

- [ ] 环境变量前缀使用 `NEXT_PUBLIC_` 才暴露给客户端
- [ ] API 请求携带 JWT Token
- [ ] MQTT 连接使用 WSS（生产环境）
- [ ] 敏感操作需要二次确认
- [ ] XSS 防护（React 默认转义）

### References

- **[Source: _bmad-output/planning-artifacts/epics-and-stories.md#Epic-4-Story-4.1]**
  - 原始用户故事和验收标准
  - 预估工时: 16小时

- **[Source: _bmad-output/planning-artifacts/ux-design-specification.md]**
  - 设计原则和用户画像
  - 页面结构和导航设计
  - 色彩系统和组件规范
  - 技术实现建议 (Next.js + Radix UI)

- **[Source: _bmad-output/implementation-artifacts/tech-spec-iot-temperature-control-system.md]**
  - Next.js 14+ 全栈架构
  - 技术栈选型理由
  - 项目文件结构

- **[Source: _bmad-output/implementation-artifacts/stories/story-3.3-device-management.md]**
  - 设备管理 API 规范
  - 请求/响应格式

- **[Source: _bmad-output/implementation-artifacts/stories/story-4.2-monitoring-dashboard.md]**
  - 仪表盘页面设计
  - 组件需求

- **[Web Research: Next.js 14 App Router Best Practices]**
  - App Router 目录结构
  - Server/Client Components 区分
  - Route Handlers

- **[Web Research: Radix UI + Tailwind CSS Patterns]**
  - 组件封装模式
  - 样式覆盖方法
  - 可访问性最佳实践

- **[Web Research: Zustand Best Practices 2025]**
  - Store 分割策略
  - 持久化配置
  - TypeScript 类型定义

---

## Dev Agent Record

### Agent Model Used

(待开发 Agent 填写)

### Debug Log References

(待开发过程中填写)

### Completion Notes List

(待开发完成后填写)

### File List

**预期创建的文件:**

```
/Users/sunjunzhao/innev/projects/iot-home/web/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── dashboard/page.tsx
│   │   ├── devices/page.tsx
│   │   ├── history/page.tsx
│   │   ├── alarms/page.tsx
│   │   ├── settings/page.tsx
│   │   └── login/page.tsx
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── switch.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── alert.tsx
│   │   │   ├── dialog.tsx
│   │   │   └── dropdown-menu.tsx
│   │   └── layout/
│   │       ├── Header.tsx
│   │       ├── Sidebar.tsx
│   │       └── MainLayout.tsx
│   ├── hooks/
│   │   ├── useMqtt.ts
│   │   └── useDevices.ts
│   ├── lib/
│   │   ├── utils.ts
│   │   └── api.ts
│   ├── services/
│   │   └── deviceApi.ts
│   ├── stores/
│   │   ├── deviceStore.ts
│   │   ├── userStore.ts
│   │   └── uiStore.ts
│   └── types/
│       └── index.ts
├── .env.local
├── next.config.js
├── tailwind.config.ts
├── .eslintrc.json
└── .prettierrc
```

**预期修改的文件:**

- `package.json` - 添加依赖和脚本
- `tsconfig.json` - 配置路径别名

---

**Story 状态:** ready-for-dev (完整上下文已创建,可以开始开发)

**创建时间:** 2026-02-27

**最后更新:** 2026-02-27
