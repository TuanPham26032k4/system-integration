'use client';

import { useEffect, useState } from 'react';
import { 
    DollarSign, 
    Download, 
    Filter, 
    Calculator, 
    CheckCircle, 
    Loader2, 
    FileText, 
    Printer,
    Search
} from 'lucide-react';
import api from '@/services/api';

// ... (Giữ nguyên interface Payroll) ...
interface Payroll {
    id: number;
    name: string;
    dept: string;
    base: number;
    bonus: number;
    deduct: number;
    net: number;
    month: string;
    status: string;
}

export default function PayrollPage() {
    const [payrolls, setPayrolls] = useState<Payroll[]>([]);
    const [loading, setLoading] = useState(true);
    const [calculating, setCalculating] = useState(false);
    const [exporting, setExporting] = useState(false); // <--- State mới cho nút Export
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPayslip, setSelectedPayslip] = useState<Payroll | null>(null);

    // ... (Giữ nguyên fetchPayroll, useEffect, filter...) ...
    const fetchPayroll = async () => {
        try {
            const res = await api.get('/payroll');
            setPayrolls(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchPayroll(); }, []);

    const filteredPayrolls = payrolls.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const totalPayroll = filteredPayrolls.reduce((sum, p) => sum + p.net, 0);

    const handleCalculate = async () => {
        // ... (Giữ nguyên logic tính lương cũ) ...
        if(!confirm("⚠️ HỆ THỐNG TÍNH LƯƠNG TỰ ĐỘNG:\n\nDựa vào dữ liệu chấm công, hệ thống sẽ tính lại:\n- Khấu trừ (đi muộn/về sớm)\n- Thưởng chuyên cần\n- Thực nhận\n\nBạn có muốn tiếp tục?")) return;
        setCalculating(true);
        try {
            const res = await api.post('/payroll/calculate');
            setTimeout(() => {
                alert(res.data.message || "Tính lương thành công!"); 
                fetchPayroll(); 
                setCalculating(false);
            }, 1500);
        } catch (error: any) {
            alert("Lỗi tính lương: " + (error.response?.data?.detail || "Lỗi server"));
            setCalculating(false);
        }
    }

    // --- HÀM XỬ LÝ XUẤT EXCEL MỚI ---
    const handleExportExcel = async () => {
        setExporting(true);
        try {
            // Quan trọng: responseType 'blob' để nhận file binary
            const response = await api.get('/payroll/export', {
                responseType: 'blob', 
            });

            // Tạo link ảo để tải file
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            
            // Đặt tên file (hoặc lấy từ header server trả về)
            const date = new Date().toISOString().slice(0, 10);
            link.setAttribute('download', `Bang_Luong_Export_${date}.xlsx`);
            
            document.body.appendChild(link);
            link.click();
            
            // Dọn dẹp
            link.parentNode?.removeChild(link);
            window.URL.revokeObjectURL(url);

        } catch (error) {
            console.error("Export error:", error);
            alert("Không thể xuất file Excel. Vui lòng thử lại sau.");
        } finally {
            setExporting(false);
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
    );

    return (
        <div className="space-y-6 h-full animate-in fade-in duration-500 pb-20">
            {/* HEADER */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <DollarSign className="text-green-600"/> Quản lý Bảng lương
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Kỳ lương: <span className="font-bold text-gray-700">Tháng 10/2025</span> • Tổng chi thực tế: <span className="font-bold text-green-600">${totalPayroll.toLocaleString()}</span>
                    </p>
                </div>
                
                <div className="flex gap-3">
                    {/* --- NÚT XUẤT EXCEL ĐÃ CẬP NHẬT --- */}
                    <button 
                        onClick={handleExportExcel}
                        disabled={exporting}
                        className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 shadow-sm transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {exporting ? <Loader2 size={18} className="animate-spin"/> : <Download size={18}/>}
                        {exporting ? "Đang xuất..." : "Xuất Excel"}
                    </button>
                    
                    <button 
                        onClick={handleCalculate}
                        disabled={calculating}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold transition shadow-lg shadow-green-200 transform active:scale-95 
                        ${calculating ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700'}`}
                    >
                        {calculating ? <Loader2 size={18} className="animate-spin"/> : <Calculator size={18} />}
                        {calculating ? "Đang xử lý..." : "Tính lương tự động"}
                    </button>
                </div>
            </div>

            {/* --- TOOLBAR --- */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
                <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        placeholder="Tìm nhân viên..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    />
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Filter size={16}/> Lọc trạng thái: 
                    <select className="bg-transparent font-medium text-gray-700 outline-none cursor-pointer">
                        <option>Tất cả</option>
                        <option>Đã chốt</option>
                        <option>Chờ duyệt</option>
                    </select>
                </div>
            </div>

            {/* --- TABLE (Giữ nguyên) --- */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase font-semibold tracking-wider border-b border-gray-100">
                            <tr>
                                <th className="p-5">Nhân viên</th>
                                <th className="p-5 text-right">Lương CB</th>
                                <th className="p-5 text-right text-green-600">Thưởng (+)</th>
                                <th className="p-5 text-right text-red-500">Khấu trừ (-)</th>
                                <th className="p-5 text-right">Thực nhận</th>
                                <th className="p-5 text-center">Trạng thái</th>
                                <th className="p-5 text-center">Chi tiết</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 text-sm">
                            {filteredPayrolls.map(p => (
                                <tr key={p.id} className="hover:bg-green-50/30 transition duration-150 group">
                                    <td className="p-5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-600 border border-white shadow-sm">
                                                {p.name.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-800">{p.name}</div>
                                                <div className="text-xs text-gray-500">{p.dept}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-5 text-right font-mono text-gray-600 tracking-tight">${p.base.toLocaleString()}</td>
                                    <td className="p-5 text-right font-mono text-green-600 tracking-tight font-medium">
                                        {p.bonus > 0 ? `+${p.bonus.toLocaleString()}` : '-'}
                                    </td>
                                    <td className="p-5 text-right font-mono text-red-500 tracking-tight font-medium">
                                        {p.deduct > 0 ? `-${p.deduct.toLocaleString()}` : '-'}
                                    </td>
                                    <td className="p-5 text-right">
                                        <span className="font-mono font-bold text-lg text-gray-900 bg-gray-100 px-2 py-1 rounded">
                                            ${p.net.toLocaleString()}
                                        </span>
                                    </td>
                                    <td className="p-5 text-center">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                                            p.status === 'Đã chốt' 
                                            ? 'bg-green-50 text-green-700 border-green-200' 
                                            : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                        }`}>
                                            {p.status === 'Đã chốt' && <CheckCircle size={12}/>}
                                            {p.status}
                                        </span>
                                    </td>
                                    <td className="p-5 text-center">
                                        <button 
                                            onClick={() => setSelectedPayslip(p)}
                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" 
                                            title="Xem phiếu lương"
                                        >
                                            <FileText size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    
                    {filteredPayrolls.length === 0 && (
                         <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center w-full">
                            <DollarSign size={48} className="mb-4 opacity-20"/>
                            <p>Không tìm thấy dữ liệu lương phù hợp.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* --- MODAL PAYSLIP (Giữ nguyên) --- */}
            {selectedPayslip && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setSelectedPayslip(null)}></div>
                    <div className="relative bg-white w-full max-w-lg rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        {/* Header Ticket */}
                        <div className="bg-green-600 px-6 py-4 flex justify-between items-center text-white">
                            <div>
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                    <DollarSign size={20} className="text-green-200"/> PHIẾU LƯƠNG
                                </h3>
                                <p className="text-xs text-green-100 opacity-80 uppercase tracking-widest">Tháng 10/2025</p>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-mono font-bold">${selectedPayslip.net.toLocaleString()}</div>
                                <div className="text-xs text-green-100">Thực nhận</div>
                            </div>
                        </div>

                        {/* Body Ticket */}
                        <div className="p-6 space-y-6">
                            {/* Thông tin nhân viên */}
                            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                                <div>
                                    <p className="text-xs text-gray-400 uppercase font-bold">Nhân viên</p>
                                    <p className="text-gray-800 font-semibold text-lg">{selectedPayslip.name}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-400 uppercase font-bold">Bộ phận</p>
                                    <p className="text-gray-600">{selectedPayslip.dept}</p>
                                </div>
                            </div>

                            {/* Chi tiết lương */}
                            <div className="space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Lương cơ bản</span>
                                    <span className="font-mono font-medium">${selectedPayslip.base.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Thưởng hiệu suất</span>
                                    <span className="font-mono font-medium text-green-600">+{selectedPayslip.bonus.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Khấu trừ (Đi muộn/BHXH)</span>
                                    <span className="font-mono font-medium text-red-500">-{selectedPayslip.deduct.toLocaleString()}</span>
                                </div>
                                <div className="border-t border-dashed border-gray-200 my-2 pt-2 flex justify-between items-center">
                                    <span className="font-bold text-gray-800">TỔNG THỰC NHẬN</span>
                                    <span className="font-mono font-bold text-xl text-green-700">${selectedPayslip.net.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        {/* Footer Ticket */}
                        <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-between gap-3">
                             <button className="flex-1 flex items-center justify-center gap-2 text-gray-600 hover:text-gray-900 font-medium text-sm transition">
                                <Printer size={16}/> In phiếu
                            </button>
                            <button 
                                onClick={() => setSelectedPayslip(null)}
                                className="flex-1 bg-gray-900 text-white py-2 rounded-lg text-sm font-bold hover:bg-black transition"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}