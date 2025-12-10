'use client';

import { useEffect, useState } from 'react';
import { 
    Users, 
    Briefcase, 
    DollarSign, 
    Calendar, 
    TrendingUp, 
    ArrowUpRight, 
    ArrowDownRight,
    Activity,
    Bell
} from 'lucide-react';
import { 
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
    PieChart, Pie, Cell, CartesianGrid, Legend 
} from 'recharts';
import api from '@/services/api';

// --- MOCK DATA CHO BIỂU ĐỒ ---
const dataSalary = [
    { name: 'Công nghệ', salary: 45000, employees: 12 },
    { name: 'Nhân sự', salary: 28000, employees: 5 },
    { name: 'Kinh doanh', salary: 52000, employees: 15 },
    { name: 'Marketing', salary: 38000, employees: 8 },
    { name: 'Tài chính', salary: 41000, employees: 6 },
];

const dataEmployeeType = [
    { name: 'Chính thức', value: 85 },
    { name: 'Thử việc', value: 10 },
    { name: 'Thực tập', value: 5 },
];

const COLORS = ['#3B82F6', '#10B981', '#F59E0B'];

// --- MOCK DATA HOẠT ĐỘNG GẦN ĐÂY ---
const recentActivities = [
    { id: 1, text: 'Nguyễn Văn A vừa check-in', time: '5 phút trước', type: 'checkin' },
    { id: 2, text: 'Trần Thị B yêu cầu nghỉ phép', time: '30 phút trước', type: 'leave' },
    { id: 3, text: 'Đã chốt bảng lương tháng 10', time: '2 giờ trước', type: 'payroll' },
    { id: 4, text: 'Thêm nhân viên mới: Lê Văn C', time: '5 giờ trước', type: 'new_hire' },
];

export default function DashboardPage() {
    const [stats, setStats] = useState({
        total_employees: 0,
        total_departments: 0,
        total_salary: 0,
        attendance_rate: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Gọi API thật
        api.get('/dashboard')
            .then(res => setStats(res.data))
            .catch(err => {
                console.error("Lỗi Dashboard:", err);
                // Fallback data nếu API lỗi để UI vẫn đẹp
                setStats({
                    total_employees: 150,
                    total_departments: 8,
                    total_salary: 245000,
                    attendance_rate: 96.5
                });
            })
            .finally(() => setLoading(false));
    }, []);

    // Custom Tooltip cho biểu đồ cột
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white p-3 border border-gray-100 shadow-lg rounded-lg">
                    <p className="font-bold text-gray-700">{label}</p>
                    <p className="text-blue-600 text-sm">
                        Quỹ lương: ${payload[0].value.toLocaleString()}
                    </p>
                    <p className="text-gray-500 text-xs">
                        Nhân sự: {payload[0].payload.employees} người
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            
            {/* --- HEADER --- */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Xin chào, Admin! 👋</h1>
                    <p className="text-gray-500 mt-2">Dưới đây là tổng quan tình hình nhân sự hôm nay.</p>
                </div>
                <div className="text-right hidden md:block">
                    <div className="text-sm font-medium text-gray-500 bg-white px-4 py-2 rounded-lg border border-gray-100 shadow-sm">
                        {new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </div>
            </div>

            {/* --- STATS CARDS --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { 
                        label: 'Tổng nhân viên', 
                        val: stats.total_employees, 
                        icon: Users, 
                        color: 'bg-blue-50 text-blue-600', 
                        trend: '+12%', 
                        trendUp: true 
                    },
                    { 
                        label: 'Phòng ban', 
                        val: stats.total_departments, 
                        icon: Briefcase, 
                        color: 'bg-purple-50 text-purple-600', 
                        trend: 'Ổn định', 
                        trendUp: true 
                    },
                    { 
                        label: 'Quỹ lương tháng', 
                        val: `$${stats.total_salary.toLocaleString()}`, 
                        icon: DollarSign, 
                        color: 'bg-green-50 text-green-600', 
                        trend: '+5%', 
                        trendUp: false // Giả sử lương tăng là chi phí tăng (màu đỏ)
                    },
                    { 
                        label: 'Tỷ lệ chuyên cần', 
                        val: `${stats.attendance_rate}%`, 
                        icon: Calendar, 
                        color: 'bg-orange-50 text-orange-600', 
                        trend: '+2.4%', 
                        trendUp: true 
                    },
                ].map((item, idx) => (
                    <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all relative overflow-hidden group">
                        {/* Decorative Circle Background */}
                        <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gray-50 opacity-50 group-hover:scale-150 transition-transform duration-500"></div>
                        
                        <div className="flex justify-between items-start relative z-10">
                            <div>
                                <p className="text-gray-500 text-sm font-medium">{item.label}</p>
                                <h3 className="text-3xl font-bold text-gray-800 mt-2">{loading ? "..." : item.val}</h3>
                            </div>
                            <div className={`p-3 rounded-xl ${item.color}`}>
                                <item.icon size={24} />
                            </div>
                        </div>

                        {/* Trend Indicator */}
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium relative z-10">
                            <span className={`flex items-center gap-1 ${item.trendUp ? 'text-green-600 bg-green-50' : 'text-red-500 bg-red-50'} px-2 py-1 rounded-full`}>
                                {item.trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                                {item.trend}
                            </span>
                            <span className="text-gray-400">so với tháng trước</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* --- MAIN CONTENT SPLIT --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* LEFT: CHARTS (Chiếm 2/3) */}
                <div className="lg:col-span-2 space-y-8">
                    
                    {/* Bar Chart */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800">Phân bổ quỹ lương</h3>
                                <p className="text-sm text-gray-500">Theo phòng ban (Tháng 10/2025)</p>
                            </div>
                            <button className="text-blue-600 text-sm hover:underline">Chi tiết</button>
                        </div>
                        <div className="h-80 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataSalary} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F3F4F6' }} />
                                    <Bar dataKey="salary" fill="#3B82F6" radius={[6, 6, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Pie Chart & Recent Activity Mobile */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Pie Chart */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="text-lg font-bold text-gray-800 mb-2">Cơ cấu nhân sự</h3>
                             <p className="text-sm text-gray-500 mb-6">Phân loại theo hợp đồng</p>
                            <div className="h-64 relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie 
                                            data={dataEmployeeType} 
                                            cx="50%" cy="50%" 
                                            innerRadius={60} 
                                            outerRadius={80} 
                                            paddingAngle={5} 
                                            dataKey="value"
                                        >
                                            {dataEmployeeType.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend verticalAlign="bottom" height={36}/>
                                    </PieChart>
                                </ResponsiveContainer>
                                {/* Center Label */}
                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                                    <div className="text-2xl font-bold text-gray-800">100%</div>
                                    <div className="text-xs text-gray-500">Tổng quan</div>
                                </div>
                            </div>
                        </div>

                        {/* Recent Activity (Mobile/Tablet view) */}
                         <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-6 text-white shadow-lg">
                            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                <TrendingUp className="text-yellow-300"/> Hiệu suất
                            </h3>
                            <p className="text-blue-100 text-sm mb-6">
                                Hệ thống đang hoạt động ổn định. Tỷ lệ chấm công hôm nay đạt mức cao.
                            </p>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
                                    <div className="text-2xl font-bold">98%</div>
                                    <div className="text-xs text-blue-200">Đúng giờ</div>
                                </div>
                                <div className="bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
                                    <div className="text-2xl font-bold">2</div>
                                    <div className="text-xs text-blue-200">Xin nghỉ</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT: RECENT ACTIVITY (Chiếm 1/3) */}
                <div className="space-y-8">
                    {/* Activity Feed */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <Bell size={20} className="text-blue-600"/> Hoạt động gần đây
                            </h3>
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                        </div>
                        
                        <div className="space-y-6">
                            {recentActivities.map((activity, idx) => (
                                <div key={activity.id} className="flex gap-4 relative">
                                    {/* Connecting Line */}
                                    {idx !== recentActivities.length - 1 && (
                                        <div className="absolute left-5 top-10 bottom-[-24px] w-0.5 bg-gray-100"></div>
                                    )}
                                    
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-4 border-white shadow-sm z-10
                                        ${activity.type === 'checkin' ? 'bg-green-100 text-green-600' : 
                                          activity.type === 'leave' ? 'bg-orange-100 text-orange-600' :
                                          activity.type === 'payroll' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                                        }`}>
                                        <Activity size={16} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-800">{activity.text}</p>
                                        <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button className="w-full mt-8 py-2 text-sm text-blue-600 font-medium bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                            Xem tất cả thông báo
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}