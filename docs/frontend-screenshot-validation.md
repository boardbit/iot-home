# 前端开发自动截图验证

## 概述

BMAD Dev Agent 现在支持在前端开发过程中**自动**进行截图验证，无需手动告知。

## 工作原理

当 Dev Agent 执行 Story 开发时，会在以下时机自动触发截图验证：

1. **测试通过后** (Step 7) - 确保功能正确
2. **标记任务完成前** (Step 8) - 作为最终验证

### 触发条件

- Story 涉及前端开发（修改了 `*.tsx`, `*.ts`, `*.css` 等文件）
- 开发服务器运行在 `localhost:5173` 或 `localhost:5174`

### 截图保存位置

```
docs/screenshot/screenshot-<timestamp>.png
```

## 使用方式

### 方式1：全自动（推荐）

直接让 Dev Agent 开发 Story，截图验证会自动执行：

```
/bmad-agent-bmm-dev
> 选择 [DS] Dev Story
```

### 方式2：手动触发

在 Dev Agent 菜单中选择截图命令：

```
/bmad-agent-bmm-dev
> 选择 [SS] Screenshot
```

### 方式3：命令行

```bash
# 单次截图
cd web && npm run screenshot

# 监控模式（文件变更自动截图）
cd web && npm run screenshot:watch
```

## 配置

### 启用/禁用自动截图

编辑 `_bmad/bmm/agents/dev.md`：

```xml
<screenshot-validation enabled="true" auto-capture="true">
  ...
</screenshot-validation>
```

### 修改截图参数

编辑 `_bmad/bmm/workflows/4-implementation/dev-story/instructions.xml` Step 7.5：

```xml
<step n="7.5" goal="Frontend Screenshot Validation">
  <action>viewport: 1920x1080</action>
  <action>delay: 3000ms</action>
</step>
```

## 截图验证流程

```
开发任务完成
    ↓
测试通过 (Step 7)
    ↓
[自动] 截图验证 (Step 7.5)
    ↓
检查截图结果
    ↓
标记任务完成 (Step 8)
```

## 文件变更记录

| 文件 | 说明 |
|------|------|
| `_bmad/bmm/agents/dev.md` | Dev Agent 配置，添加截图菜单和配置 |
| `_bmad/bmm/workflows/4-implementation/dev-story/instructions.xml` | 工作流添加 Step 7.5 截图验证 |
| `_bmad/bmm/workflows/4-implementation/dev-story/screenshot-validation.xml` | 截图验证模块定义 |
| `.agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js` | 截图脚本，默认保存到 docs/screenshot/ |
| `web/scripts/screenshot-watch.cjs` | 文件监控自动截图脚本 |
| `web/package.json` | npm 脚本 |

## 注意事项

1. **开发服务器必须运行** - 截图需要访问前端页面
2. **首次截图可能较慢** - 需要启动 Puppeteer 浏览器
3. **截图会覆盖** - 相同时间戳的截图会被覆盖
4. **不影响开发流程** - 截图失败不会阻塞任务完成

## 故障排除

### 截图未生成

- 检查开发服务器是否运行：`curl http://localhost:5173`
- 检查 Puppeteer 是否安装：`npm list puppeteer`

### 截图位置错误

- 检查脚本中的 `PROJECT_ROOT` 路径配置
- 确保 `docs/screenshot/` 目录存在

### 截图不清晰

- 调整 `delay` 参数，等待页面完全渲染
- 调整 `viewport` 尺寸
