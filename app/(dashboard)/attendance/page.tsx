'use client';
import { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, Calendar, Users, Search, Download, ArrowUpRight, Clock, Loader2 } from 'lucide-react';
import api from '@/services/api';


// --- TYPES ---
interface Attendance {
    id: number;
    name: string;
    month: string;
    work_days: number;
    absent_days: number;
    leave_days: number;
    status: 'Good' | 'Warning';
    total_working_days?: number;
}

// Giả lập danh sách các tháng có dữ liệu
const MOCK_MONTHS = [
    { label: 'Tháng 10/2025', value: '2025-10' },
    { label: 'Tháng 09/2025', value: '2025-09' },
    { label: 'Tháng 08/2025', value: '2025-08' },
];

export default function AttendancePage() {
    const [data, setData] = useState<Attendance[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [exporting, setExporting] = useState(false);
    
    // State quản lý tháng hiện tại đang xem và xuất báo cáo
    const [selectedMonth, setSelectedMonth] = useState(MOCK_MONTHS[0].value); 

    // --- API CALLS ---
    const fetchData = async (month: string) => {
        setLoading(true);
        try {
            // Thêm filter tháng khi gọi API danh sách
            const res = await api.get(`/attendance?month=${month}`); 
            setData(res.data);
        } catch (err) {
            // Dữ liệu fallback
            setData([
                { id: 1, name: 'Nguyễn Văn A', month: month, work_days: 22, absent_days: 0, leave_days: 0, status: 'Good', total_working_days: 22 },
                { id: 2, name: 'Trần Thị B', month: month, work_days: 20, absent_days: 0, leave_days: 2, status: 'Good', total_working_days: 22 },
                { id: 3, name: 'Lê Văn C', month: month, work_days: 15, absent_days: 5, leave_days: 2, status: 'Warning', total_working_days: 22 },
            ]);
        } finally { 
            setLoading(false); 
        }
    };

    useEffect(() => { 
        fetchData(selectedMonth); 
    }, [selectedMonth]); // Reload khi tháng thay đổi

    // --- EXPORT HANDLER ---
    const handleExport = async () => {
        setExporting(true);
        try {
            // Gọi API Export với tham số tháng đã chọn
            const response = await api.get(`/attendance/export?month=${selectedMonth}`, {
                responseType: 'blob', 
            });

            // Tải file về (Logic giống như trang Payroll)
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `BaoCaoChamCong_${selectedMonth}.xlsx`);
            document.body.appendChild(link);
            link.click();
            
            link.parentNode?.removeChild(link);
            window.URL.revokeObjectURL(url);
            alert("Xuất báo cáo thành công!");

        } catch (error: any) {
            alert(`Lỗi xuất báo cáo: ${error.response?.data?.detail || "Lỗi kết nối server"}`);
        } finally {
            setExporting(false);
        }
    };

    const filteredData = data.filter(item => 
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getInitials = (name: string) => {
        const names = name.split(' ');
        if (names.length >= 2) return `${names[0][0]}${names[names.length - 1][0]}`;
        return name[0];
    };

    const calculateRate = (worked: number, total: number = 22) => {
        return Math.min(100, Math.round((worked / total) * 100));
    };

    if (loading) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            
            {/* --- HEADER SECTION --- */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Calendar className="text-blue-600"/> Quản lý Chấm công
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Theo dõi ngày công, nghỉ phép và chuyên cần của nhân viên.
                    </p>
                </div>
                
                <div className="flex gap-3">
                    {/* DROP DOWN CHỌN THÁNG */}
                    <div className="relative">
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="appearance-none bg-white px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm cursor-pointer focus:ring-2 focus:ring-blue-500 focus:outline-none pr-10"
                        >
                            {MOCK_MONTHS.map(m => (
                                <option key={m.value} value={m.value}>{m.label}</option>
                            ))}
                        </select>
                        <Calendar size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"/>
                    </div>

                    {/* NÚT XUẤT BÁO CÁO */}
                    <button 
                        onClick={handleExport}
                        disabled={exporting}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium shadow-md shadow-blue-200 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {exporting ? <Loader2 size={18} className="animate-spin"/> : <Download size={18}/>} 
                        {exporting ? "Đang xuất..." : "Xuất báo cáo"}
                    </button>
                </div>
            </div>

            {/* --- STATS CARDS (Giữ nguyên) --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 text-sm font-medium">Tổng nhân sự</p>
                            <h3 className="text-3xl font-bold text-gray-800 mt-2">{data.length}</h3>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-xl text-blue-600 group-hover:scale-110 transition-transform">
                            <Users size={24}/>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 text-sm font-medium">Chuyên cần tốt</p>
                            <h3 className="text-3xl font-bold text-gray-800 mt-2">
                                {data.filter(x => x.status === 'Good').length}
                            </h3>
                        </div>
                        <div className="p-3 bg-green-50 rounded-xl text-green-600 group-hover:scale-110 transition-transform">
                            <CheckCircle size={24}/>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 text-sm font-medium">Cần nhắc nhở</p>
                            <h3 className="text-3xl font-bold text-gray-800 mt-2">
                                {data.filter(x => x.status === 'Warning').length}
                            </h3>
                        </div>
                        <div className="p-3 bg-orange-50 rounded-xl text-orange-600 group-hover:scale-110 transition-transform">
                            <AlertCircle size={24}/>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- TABLE SECTION (Giữ nguyên) --- */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col">
                
                <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-2xl">
                    <h3 className="font-bold text-gray-700">Chi tiết bảng công - {MOCK_MONTHS.find(m => m.value === selectedMonth)?.label}</h3>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Tìm kiếm nhân viên..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64 transition-all"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold tracking-wider">
                                <th className="p-5">Nhân viên</th>
                                <th className="p-5 text-center">Tiến độ (Ngày công)</th>
                                <th className="p-5 text-center">Nghỉ phép</th>
                                <th className="p-5 text-center text-red-500">Vắng (KP)</th>
                                <th className="p-5 text-center">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm">
                            {filteredData.map((item) => {
                                const rate = calculateRate(item.work_days, item.total_working_days || 22);
                                return (
                                    <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                                        <td className="p-5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                                                    {getInitials(item.name)}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">{item.name}</div>
                                                    <div className="text-xs text-gray-500 flex items-center gap-1">
                                                        <Clock size={10}/> ID: #{item.id}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-5">
                                            <div className="flex flex-col items-center gap-1">
                                                <span className="font-bold text-gray-700">{item.work_days} <span className="text-gray-400 font-normal">/ {item.total_working_days || 22}</span></span>
                                                <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full ${rate < 70 ? 'bg-red-500' : 'bg-blue-500'}`} 
                                                        style={{ width: `${rate}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-5 text-center">
                                            <span className={`inline-block px-3 py-1 rounded-lg text-xs font-medium ${item.leave_days > 0 ? 'bg-gray-100 text-gray-700' : 'text-gray-300'}`}>
                                                {item.leave_days} ngày
                                            </span>
                                        </td>
                                        <td className="p-5 text-center font-bold">
                                            {item.absent_days > 0 ? (
                                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold border border-red-100 animate-pulse">
                                                    <AlertCircle size={12}/> {item.absent_days} ngày
                                                </span>
                                            ) : (
                                                <span className="text-gray-300">0</span>
                                            )}
                                        </td>
                                        <td className="p-5 text-center">
                                            {item.status === 'Good' ? 
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Đạt yêu cầu
                                                </span> : 
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div> Cần xem xét
                                                </span>
                                            }
                                        </td>
                                    </tr>
                                );
                            })}
                            
                            {filteredData.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-10 text-center text-gray-500">
                                        Không tìm thấy dữ liệu chấm công cho tháng này.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                
                <div className="p-4 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
                    <span>Hiển thị {filteredData.length} kết quả</span>
                    <div className="flex gap-1">
                        <button className="px-3 py-1 border rounded bg-blue-50 text-blue-600 border-blue-100">1</button>
                    </div>
                </div>
            </div>
        </div>
    );
}