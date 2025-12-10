"use client"; // 1. Bắt buộc để dùng hooks và localStorage

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Users, Briefcase, Calendar, DollarSign, BarChart, Settings, LogOut } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  // 2. Logic bảo vệ Route: Kiểm tra token khi trang vừa tải
  useEffect(() => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      // Nếu không có token, đá về trang login ngay lập tức
      router.push('/login');
    } else {
      // Nếu có token, cho phép hiển thị
      setIsAuthorized(true);
    }
  }, [router]);

  // 3. Hàm xử lý Đăng xuất
  const handleLogout = () => {
    // Xóa sạch dữ liệu đăng nhập
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    // Chuyển hướng về trang đăng nhập
    router.push('/login');
  };

  const menuItems = [
    { name: 'Tổng quan', icon: LayoutDashboard, href: '/dashboard' },
    { name: 'Phòng ban', icon: Briefcase, href: '/departments' },
    { name: 'Chức vụ', icon: Briefcase, href: '/positions' },
    { name: 'Nhân viên', icon: Users, href: '/employees' },
    { name: 'Chấm công', icon: Calendar, href: '/attendance' },
    { name: 'Bảng lương', icon: DollarSign, href: '/payroll' },
    { name: 'Báo cáo', icon: BarChart, href: '/reports' },
    { name: 'Hồ sơ', icon: Settings, href: '/profile' }, // Nếu là hồ sơ cá nhân admin
  ];

  // Ngăn chặn hiển thị giao diện khi chưa xác thực xong (tránh nhấp nháy nội dung)
  if (!isAuthorized) {
    return null; 
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar: Chuyển sang màu trắng, bóng đổ nhẹ, bo góc */}
      <aside className="w-64 bg-white shadow-lg z-10 flex flex-col fixed h-full">
        <div className="h-16 flex items-center justify-center border-b border-gray-100">
          <span className="text-2xl font-bold text-blue-600">HR MANAGER</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <Link 
              key={item.href} 
              href={item.href}
              className="flex items-center gap-3 p-3 rounded-lg text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-all font-medium"
            >
              <item.icon size={20} />
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
           {/* Đã sửa thành button để xử lý logic xóa token */}
           <button 
             onClick={handleLogout}
             className="flex w-full items-center gap-3 p-3 rounded-lg text-red-500 hover:bg-red-50 transition-all font-medium"
           >
             <LogOut size={20} />
             <span>Đăng xuất</span>
           </button>
        </div>
      </aside>

      {/* Main Content: Đẩy sang phải để không bị Sidebar che */}
      <div className="flex-1 flex flex-col ml-64">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8 sticky top-0 z-0">
           <h2 className="font-bold text-gray-700 text-lg">Hệ thống quản trị</h2>
           <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">A</div>
             <span className="text-sm font-medium">Admin User</span>
           </div>
        </header>
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}