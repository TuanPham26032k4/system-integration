'use client';
import { useEffect, useState, use } from 'react'; // <--- 1. Thêm 'use' vào đây
import { User, Mail, Phone, Briefcase, Building, Calendar, DollarSign, ArrowLeft, Clock, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import api from '@/services/api';

// Định nghĩa kiểu dữ liệu chi tiết
interface EmployeeDetail {
  info: {
    id: number;
    name: string;
    email: string;
    phone: string;
    dept: string;
    role: string;
    hire_date: string;
    status: string;
    salary: number;
  };
  payroll_history: {
    date: string;
    base: number;
    net: number;
    bonus: number;
  }[];
  attendance_history: {
    month: string;
    work: number;
    absent: number;
    leave: number;
  }[];
}

// 2. Sửa kiểu dữ liệu của params thành Promise
export default function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // 3. Dùng use() để giải nén params
  const { id } = use(params); // Lấy id từ Promise

  const [data, setData] = useState<EmployeeDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // console.log("Đang lấy dữ liệu cho ID:", id); // Debug

    // 4. Dùng biến 'id' đã giải nén thay vì params.id
    api.get(`/employees/${id}`)
      .then(res => {
        // console.log("Dữ liệu API trả về:", res.data);
        setData(res.data);
      })
      .catch(err => {
        console.error("Lỗi gọi API:", err);
      })
      .finally(() => setLoading(false));
  }, [id]); // 5. Dependency array dùng 'id'

  if (loading) return <div className="p-10 text-center text-gray-500">Đang tải hồ sơ nhân sự...</div>;
  if (!data) return <div className="p-10 text-center text-red-500">Không tìm thấy nhân viên!</div>;

  const { info, payroll_history, attendance_history } = data;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Nút quay lại */}
      <Link href="/employees" className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition">
        <ArrowLeft size={18} /> Quay lại danh sách
      </Link>

      {/* HEADER PROFILE */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -mr-8 -mt-8"></div>
        
        <div className="flex flex-col md:flex-row gap-6 items-start relative z-10">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-4xl font-bold text-white shadow-lg">
                {info.name.charAt(0)}
            </div>

            {/* Info */}
            <div className="flex-1 space-y-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">{info.name}</h1>
                    <div className="flex items-center gap-3 mt-2">
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wide border border-blue-100">
                            {info.role}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${
                            info.status === 'Active' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-gray-100 text-gray-600'
                        }`}>
                            {info.status}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-3 gap-x-8 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-3 text-gray-600">
                        <Mail size={18} className="text-gray-400" /> {info.email}
                    </div>
                    <div className="flex items-center gap-3 text-gray-600">
                        <Phone size={18} className="text-gray-400" /> {info.phone}
                    </div>
                    <div className="flex items-center gap-3 text-gray-600">
                        <Building size={18} className="text-gray-400" /> {info.dept}
                    </div>
                    <div className="flex items-center gap-3 text-gray-600">
                        <Calendar size={18} className="text-gray-400" /> Ngày vào: {info.hire_date}
                    </div>
                    <div className="flex items-center gap-3 text-gray-600">
                        <DollarSign size={18} className="text-gray-400" /> Lương CB: <span className="font-bold text-gray-800">${info.salary.toLocaleString()}</span>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* GRID SECTION: LƯƠNG & CHẤM CÔNG */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CARD 1: LỊCH SỬ LƯƠNG (SQL SERVER) */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full">
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <DollarSign size={18} className="text-green-600"/> Lịch sử Lương (SQL Server)
                </h3>
            </div>
            <div className="p-0 overflow-auto max-h-80">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 bg-gray-50 uppercase sticky top-0">
                        <tr>
                            <th className="px-4 py-3">Ngày chi</th>
                            <th className="px-4 py-3 text-right">Lương CB</th>
                            <th className="px-4 py-3 text-right">Thưởng</th>
                            <th className="px-4 py-3 text-right">Thực nhận</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {payroll_history.length > 0 ? payroll_history.map((pay, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-gray-600">{pay.date}</td>
                                <td className="px-4 py-3 text-right">${pay.base.toLocaleString()}</td>
                                <td className="px-4 py-3 text-right text-green-600">+${pay.bonus.toLocaleString()}</td>
                                <td className="px-4 py-3 text-right font-bold text-gray-800">${pay.net.toLocaleString()}</td>
                            </tr>
                        )) : (
                            <tr><td colSpan={4} className="p-4 text-center text-gray-400">Chưa có dữ liệu lương</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>

        {/* CARD 2: LỊCH SỬ CHẤM CÔNG (MYSQL) */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full">
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <Clock size={18} className="text-blue-600"/> Lịch sử Chấm công (MySQL)
                </h3>
            </div>
            <div className="p-0 overflow-auto max-h-80">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 bg-gray-50 uppercase sticky top-0">
                        <tr>
                            <th className="px-4 py-3">Tháng</th>
                            <th className="px-4 py-3 text-center">Ngày công</th>
                            <th className="px-4 py-3 text-center">Vắng</th>
                            <th className="px-4 py-3 text-center">Phép</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {attendance_history.length > 0 ? attendance_history.map((att, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-4 py-3 font-medium text-gray-700">{att.month}</td>
                                <td className="px-4 py-3 text-center">
                                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">{att.work}</span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    {att.absent > 0 ? <span className="text-red-600 font-bold">{att.absent}</span> : '-'}
                                </td>
                                <td className="px-4 py-3 text-center text-gray-600">{att.leave}</td>
                            </tr>
                        )) : (
                            <tr><td colSpan={4} className="p-4 text-center text-gray-400">Chưa có dữ liệu chấm công</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>

      </div>
    </div>
  );
}