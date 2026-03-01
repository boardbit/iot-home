var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
import { captureScreenshot } from '../../.agents/skills/puppeteer-screenshot/scripts/puppeteer-screenshot.js';
import path from 'path';
import fs from 'fs';
/**
 * Vite 插件：开发时自动截图验证
 *
 * 使用方式：
 * 1. 启动 dev server 后自动截图首页
 * 2. 热更新后自动截图（可配置）
 * 3. 按 Ctrl+S 在浏览器中手动触发截图
 */
export function autoScreenshotPlugin(options) {
    var _this = this;
    if (options === void 0) { options = {}; }
    var _a = options.outputDir, outputDir = _a === void 0 ? path.resolve(__dirname, '../../docs/screenshot') : _a, _b = options.delay, delay = _b === void 0 ? 3000 : _b, _c = options.viewport, viewport = _c === void 0 ? { width: 1920, height: 1080 } : _c, _d = options.screenshotOnHMR, screenshotOnHMR = _d === void 0 ? true : _d, _e = options.minInterval, minInterval = _e === void 0 ? 5000 : _e;
    var lastScreenshotTime = 0;
    var serverUrl = '';
    var isFirstStart = true;
    // 确保输出目录存在
    var ensureDir = function (dir) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    };
    // 执行截图
    var takeScreenshot = function (url_1) {
        var args_1 = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            args_1[_i - 1] = arguments[_i];
        }
        return __awaiter(_this, __spreadArray([url_1], args_1, true), void 0, function (url, suffix) {
            var now, timestamp, filename, outputPath, error_1;
            if (suffix === void 0) { suffix = ''; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        now = Date.now();
                        if (now - lastScreenshotTime < minInterval) {
                            return [2 /*return*/];
                        }
                        lastScreenshotTime = now;
                        ensureDir(outputDir);
                        timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
                        filename = "screenshot".concat(suffix ? "-".concat(suffix) : '', "-").concat(timestamp, ".png");
                        outputPath = path.join(outputDir, filename);
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 3, , 4]);
                        console.log("\n\uD83D\uDCF8 [Auto Screenshot] Taking screenshot of ".concat(url, "..."));
                        return [4 /*yield*/, captureScreenshot({
                                url: url,
                                outputPath: outputPath,
                                viewport: viewport,
                                delay: delay,
                            })];
                    case 2:
                        _a.sent();
                        console.log("\u2705 [Auto Screenshot] Saved: ".concat(outputPath, "\n"));
                        return [3 /*break*/, 4];
                    case 3:
                        error_1 = _a.sent();
                        console.error("\u274C [Auto Screenshot] Failed:", error_1);
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    return {
        name: 'vite-plugin-auto-screenshot',
        apply: 'serve',
        configureServer: function (server) {
            var _this = this;
            var _a;
            // 服务器启动后截图
            (_a = server.httpServer) === null || _a === void 0 ? void 0 : _a.once('listening', function () {
                var _a;
                var address = (_a = server.httpServer) === null || _a === void 0 ? void 0 : _a.address();
                if (address && typeof address === 'object') {
                    var port = address.port;
                    serverUrl = "http://localhost:".concat(port);
                    // 延迟等待服务器完全启动
                    setTimeout(function () {
                        takeScreenshot(serverUrl, 'startup');
                    }, delay + 1000);
                }
            });
            // 添加 API 端点供手动触发截图
            server.middlewares.use('/__screenshot', function (req, res, next) { return __awaiter(_this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            if (!(req.url === '/trigger' && req.method === 'POST')) return [3 /*break*/, 4];
                            if (!serverUrl) return [3 /*break*/, 2];
                            return [4 /*yield*/, takeScreenshot(serverUrl, 'manual')];
                        case 1:
                            _a.sent();
                            res.statusCode = 200;
                            res.end(JSON.stringify({ success: true }));
                            return [3 /*break*/, 3];
                        case 2:
                            res.statusCode = 503;
                            res.end(JSON.stringify({ error: 'Server not ready' }));
                            _a.label = 3;
                        case 3: return [2 /*return*/];
                        case 4:
                            next();
                            return [2 /*return*/];
                    }
                });
            }); });
        },
        handleHotUpdate: function (_a) {
            var file = _a.file;
            // 热更新时截图（排除非源码文件）
            if (screenshotOnHMR &&
                serverUrl &&
                (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css')) &&
                !file.includes('node_modules')) {
                // 使用防抖避免频繁截图
                setTimeout(function () {
                    takeScreenshot(serverUrl, 'hmr');
                }, delay);
            }
        },
    };
}
export default autoScreenshotPlugin;
