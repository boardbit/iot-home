const WebSocket = require('ws');
const http = require('http');

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MjI5ODg3NiwiZXhwIjoxNzcyOTAzNjc2fQ.-BcuY1Mhs3okGoL59UAo68P_tWiod3A6ZLhp-S49vJg";

// 页面列表
const PAGES = [
  { name: 'Dashboard', path: '/' },
  { name: 'Devices', path: '/devices' },
  { name: 'Device Detail', path: '/devices/TH001' },
  { name: 'Alarms', path: '/alarms' },
  { name: 'History', path: '/history' },
  { name: 'Settings', path: '/settings' },
];

class DevToolsDebugger {
  constructor() {
    this.ws = null;
    this.pageId = null;
    this.requestLog = [];
    this.currentPageIndex = 0;
  }

  async getPageId() {
    return new Promise((resolve, reject) => {
      http.get('http://localhost:9223/json/list', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          const targets = JSON.parse(data);
          const page = targets.find(t => t.type === 'page' && t.url.includes('localhost:5173'));
          if (page) {
            this.pageId = page.id;
            resolve(page.id);
          } else {
            reject(new Error('Target page not found'));
          }
        });
      }).on('error', reject);
    });
  }

  connect() {
    return new Promise((resolve, reject) => {
      const wsUrl = `ws://localhost:9223/devtools/page/${this.pageId}`;
      this.ws = new WebSocket(wsUrl);
      
      this.ws.on('open', () => {
        console.log('✅ Connected to DevTools');
        
        // Enable domains
        this.ws.send(JSON.stringify({ id: 1, method: 'Runtime.enable' }));
        this.ws.send(JSON.stringify({ id: 2, method: 'Network.enable' }));
        this.ws.send(JSON.stringify({ id: 3, method: 'Page.enable' }));
        
        resolve();
      });
      
      this.ws.on('error', reject);
      
      this.ws.on('message', (data) => {
        const msg = JSON.parse(data);
        
        if (msg.method === 'Network.requestWillBeSent') {
          const req = msg.params.request;
          if (req.url.includes('/api/')) {
            this.requestLog.push({
              type: 'request',
              timestamp: new Date().toISOString(),
              method: req.method,
              url: req.url
            });
          }
        }
        
        if (msg.method === 'Network.responseReceived') {
          const resp = msg.params.response;
          if (resp.url.includes('/api/')) {
            this.requestLog.push({
              type: 'response',
              timestamp: new Date().toISOString(),
              status: resp.status,
              url: resp.url
            });
            const status = resp.status >= 400 ? '❌' : '✅';
            console.log(`  ${status} ${resp.status} ${resp.url.substring(0, 80)}`);
          }
        }
        
        if (msg.method === 'Network.loadingFailed') {
          this.requestLog.push({
            type: 'failed',
            timestamp: new Date().toISOString(),
            error: msg.params.errorText
          });
          console.log(`  ❌ FAILED: ${msg.params.errorText}`);
        }
      });
    });
  }

  async setToken() {
    return new Promise((resolve) => {
      const script = `localStorage.setItem('token', '${TOKEN}'); 'Token set'`;
      this.ws.send(JSON.stringify({
        id: 10,
        method: 'Runtime.evaluate',
        params: { expression: script, awaitPromise: true }
      }));
      
      setTimeout(() => {
        console.log('✅ Token set in localStorage');
        resolve();
      }, 500);
    });
  }

  async navigateTo(path) {
    return new Promise((resolve) => {
      console.log(`\n🌐 Navigating to: ${path}`);
      this.ws.send(JSON.stringify({
        id: 20,
        method: 'Page.navigate',
        params: { url: `http://localhost:5173${path}` }
      }));
      
      // Wait for page load
      setTimeout(() => {
        resolve();
      }, 3000);
    });
  }

  async testPage(pageInfo) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📄 Testing Page: ${pageInfo.name} (${pageInfo.path})`);
    console.log('='.repeat(60));
    
    await this.navigateTo(pageInfo.path);
    
    // Wait a bit for API calls to complete
    await new Promise(r => setTimeout(r, 2000));
    
    // Get page errors
    this.ws.send(JSON.stringify({
      id: 30,
      method: 'Runtime.evaluate',
      params: {
        expression: `
          (() => {
            const errors = [];
            // Check for console errors
            if (window.__consoleErrors) {
              errors.push(...window.__consoleErrors);
            }
            return {
              location: window.location.href,
              errorCount: errors.length,
              errors: errors.slice(0, 5)
            };
          })()
        `,
        returnByValue: true
      }
    }));
  }

  async run() {
    try {
      await this.getPageId();
      await this.connect();
      await this.setToken();
      
      console.log('\n' + '='.repeat(60));
      console.log('🔍 Starting Page Debugging');
      console.log('='.repeat(60));
      
      for (const page of PAGES) {
        await this.testPage(page);
      }
      
      console.log('\n' + '='.repeat(60));
      console.log('📊 Summary');
      console.log('='.repeat(60));
      
      const requests = this.requestLog.filter(r => r.type === 'request');
      const responses = this.requestLog.filter(r => r.type === 'response');
      const failed = this.requestLog.filter(r => r.type === 'failed');
      
      console.log(`Total API Requests: ${requests.length}`);
      console.log(`Successful Responses: ${responses.filter(r => r.status < 400).length}`);
      console.log(`Error Responses: ${responses.filter(r => r.status >= 400).length}`);
      console.log(`Failed Requests: ${failed.length}`);
      
    } catch (err) {
      console.error('Error:', err.message);
    } finally {
      if (this.ws) this.ws.close();
    }
  }
}

const debugger_ = new DevToolsDebugger();
debugger_.run();
