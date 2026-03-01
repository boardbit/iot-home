import { Bell, Menu, Thermometer, User, LogOut, Settings, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,  } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

const navItems = [
  { href: '/dashboard', label: '仪表盘' },
  { href: '/devices', label: '设备管理' },
  { href: '/history', label: '历史数据' },
  { href: '/alarms', label: '告警记录' },
  { href: '/settings', label: '系统设置', adminOnly: true },
  { href: '/users', label: '用户管理', adminOnly: true },
];

const roleLabels = {
  admin: '管理员',
  operator: '操作员',
  viewer: '观察员',
};

export function Header() {
  const { toggleSidebar } = useUIStore();
  const { user, isAuthenticated, isAdmin, clearAuth } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  // 判断导航项是否激活
  const isActive = (href) => {
    if (href === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/dashboard/';
    }
    return location.pathname.startsWith(href);
  };

  // 处理登出
  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  // 过滤导航项（根据权限）
  const visibleNavItems = navItems.filter((item) => {
    if (item.adminOnly && !isAdmin()) return false;
    return true;
  });

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-8 sticky top-0 z-50">
      {/* Left: Logo */}
      <div className="flex items-center gap-3">
        <button 
          onClick={toggleSidebar}
          className="p-2 hover:bg-slate-100 rounded-lg lg:hidden"
        >
          <Menu className="h-5 w-5 text-slate-600" />
        </button>
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <Thermometer className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-slate-800">温度监控系统</span>
        </Link>
      </div>

      {/* Center: Navigation */}
      <nav className="hidden md:flex items-center gap-1">
        {visibleNavItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              isActive(item.href)
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Right: User & Notifications */}
      <div className="flex items-center gap-3">
        <Link to="/alarms" className="relative p-2 hover:bg-slate-100 rounded-lg">
          <Bell className="h-5 w-5 text-slate-600" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </Link>
        
        {/* 用户下拉菜单 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-3 pl-3 border-l border-slate-200 h-10">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-blue-600" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-slate-700">{user?.username || '访客'}</p>
                <p className="text-xs text-slate-500">{user ? roleLabels[user.role] : '未登录'}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {isAuthenticated ? (
              <>
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    个人中心
                  </Link>
                </DropdownMenuItem>
                {isAdmin() && (
                  <DropdownMenuItem asChild>
                    <Link to="/users" className="cursor-pointer">
                      <Users className="mr-2 h-4 w-4" />
                      用户管理
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link to="/settings" className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    系统设置
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  退出登录
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem asChild>
                <Link to="/login" className="cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  登录
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
