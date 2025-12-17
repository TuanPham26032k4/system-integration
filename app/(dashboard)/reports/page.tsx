'use client';
import { useEffect, useState } from 'react';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
    AreaChart, Area, PieChart, Pie, Cell 
} from 'recharts';
import { DollarSign, Users, Calendar, TrendingUp, Download, FileText, Loader2 } from 'lucide-react';
import api from '@/services/api';

// --- COLORS ---
const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function ReportsPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false); // State cho nút Export

    useEffect(() => {
        api.get('/reports')
            .then(res => setData(res.data))
            .catch(err => {
                console.error(err);
                // Fallback data demo nếu API lỗi để biểu đồ vẫn hiển thị
                setData({
                    salary_trend: [{ name: 'T5', total: 10000 }, { name: 'T6', total: 11000 }, { name: 'T7', total: 9500 }, { name: 'T8', total: 12000 }],
                    dept_structure: [{ name: 'Công nghệ', value: 40 }, { name: 'Kinh doanh', value: 30 }, { name: 'HR', value: 20 }],
                    attendance_ratio: [{ name: 'Đi làm', value: 1500 }, { name: 'Nghỉ/Vắng', value: 100 }]
                });
            })
            .finally(() => setLoading(false));
    }, []);

    // --- HÀM XUẤT BÁO CÁO DOCX ---
    const handleExportDocx = async () => {
        setExporting(true);
        try {
            // Chuẩn bị dữ liệu để gửi lên Backend
            const dataToSend = [
                { title: "Xu hướng Chi phí Lương (6 tháng)", description: "Dữ liệu Area Chart", data: data.salary_trend },
                { title: "Cơ cấu Nhân sự theo Phòng ban", description: "Dữ liệu Pie Chart", data: data.dept_structure },
                { title: "Tỷ lệ Ngày công vs Ngày nghỉ", description: "Dữ liệu Bar Chart", data: data.attendance_ratio }
            ];

            // Gọi API POST để gửi dữ liệu và nhận về file DOCX
            const response = await api.post('/reports/export_docx', dataToSend, {
                responseType: 'blob',
                headers: { 'Content-Type': 'application/json' }
            });

            // Tải file về
            const url = window.URL.createObjectURL(new Blob(
                [response.data],
                { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
            ));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `BaoCaoTongHop_HRD_${new Date().toISOString().slice(0, 10)}.docx`);
            document.body.appendChild(link);
            link.click();

            link.parentNode?.removeChild(link);
            window.URL.revokeObjectURL(url);
            alert("Xuất báo cáo Word thành công!");

        } catch (error) {
            console.error("Export error:", error);
            alert("Không thể xuất file DOCX. Vui lòng kiểm tra Python log và kết nối server.");
        } finally {
            setExporting(false);
        }
    };
    // -----------------------------

    if (loading) return <div className="p-10 text-center text-gray-500">Đang tổng hợp dữ liệu báo cáo...</div>;
    if (!data) return <div className="p-10 text-center text-gray-500">Chưa có dữ liệu.</div>;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* HEADER */}
            <div className="flex justify-between items-center bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Báo cáo & Thống kê</h2>
                    <p className="text-gray-500 text-sm mt-1">Tổng hợp dữ liệu hoạt động của doanh nghiệp</p>
                </div>
                
                {/* NÚT XUẤT BÁO CÁO (ĐÃ THÊM LOGIC) */}
                <button 
                    onClick={handleExportDocx}
                    disabled={exporting}
                    className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-purple-200 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {exporting ? <Loader2 size={20} className="animate-spin"/> : <FileText size={20}/>}
                    {exporting ? "Đang tạo báo cáo..." : "Xuất báo cáo (DOCX)"}
                </button>
            </div>

            {/* CHART SECTION 1: LƯƠNG & PHÒNG BAN */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Biểu đồ 1: Xu hướng chi phí lương (Area Chart) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <DollarSign className="text-blue-600" size={20}/> Xu hướng Chi phí lương (6 tháng)
                    </h3>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.salary_trend}>
                                <defs>
                                    <linearGradient id="colorSalary" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`}/>
                                <Tooltip 
                                    formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Tổng chi']}
                                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                />
                                <Area type="monotone" dataKey="total" stroke="#3B82F6" fillOpacity={1} fill="url(#colorSalary)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Biểu đồ 2: Cơ cấu nhân sự (Pie Chart) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <Users className="text-purple-600" size={20}/> Cơ cấu Nhân sự theo Phòng ban
                    </h3>
                    <div className="h-80 w-full flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.dept_structure}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                >
                                    {data.dept_structure.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* CHART SECTION 2: CHẤM CÔNG */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 {/* Summary Card (Đã sửa lại để không cần gradient phức tạp) */}
                <div className="bg-blue-600 rounded-xl p-6 text-white shadow-lg flex flex-col justify-between">
                    <div>
                        <h4 className="text-blue-100 font-medium mb-1">Tổng quan hoạt động</h4>
                        <h2 className="text-3xl font-bold">Hiệu suất Tốt</h2>
                    </div>
                    <div className="mt-8">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="text-green-300" />
                            <span className="text-sm text-blue-100">Dữ liệu được cập nhật thời gian thực từ hệ thống máy chấm công.</span>
                        </div>
                    </div>
                </div>

                 {/* Biểu đồ 3: Tỷ lệ chuyên cần (Bar Chart) */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <Calendar className="text-green-600" size={20}/> Tỷ lệ Ngày công vs Ngày nghỉ
                    </h3>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart layout="vertical" data={data.attendance_ratio} margin={{left: 20}}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} fontWeight="bold"/>
                                <Tooltip cursor={{fill: 'transparent'}} />
                                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={40}>
                                    {data.attendance_ratio.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? '#10B981' : '#EF4444'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}