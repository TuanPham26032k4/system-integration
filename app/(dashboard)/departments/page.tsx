'use client';

import { useEffect, useState, useRef } from 'react';
import { 
    Plus, 
    MoreHorizontal, // Dùng icon ngang thay vì dọc cho hiện đại
    Users, 
    MapPin, 
    Building, 
    User, 
    X, 
    Save, 
    Edit, 
    Trash2,
    Briefcase
} from 'lucide-react';
import api from '@/services/api';

// --- TYPES ---
interface Department {
    id: number;
    name: string;
    manager: string;
    location: string;
    count: number;
    // Thêm trường color để UI đẹp hơn (Frontend tự random nếu DB không có)
    color?: string; 
}

interface EmployeeOption {
    id: number;
    name: string;
}

interface NewDepartment {
    DepartmentName: string;
    ManagerID: number | ''; 
}

// Bảng màu ngẫu nhiên cho các phòng ban
const DEPT_COLORS = [
    'bg-blue-50 text-blue-600 border-blue-100',
    'bg-purple-50 text-purple-600 border-purple-100',
    'bg-green-50 text-green-600 border-green-100',
    'bg-orange-50 text-orange-600 border-orange-100',
    'bg-pink-50 text-pink-600 border-pink-100',
    'bg-indigo-50 text-indigo-600 border-indigo-100',
];

export default function DepartmentsPage() {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [openMenuId, setOpenMenuId] = useState<number | null>(null);

    const [formData, setFormData] = useState<NewDepartment>({
        DepartmentName: '', ManagerID: ''
    });
    const [editingId, setEditingId] = useState<number | null>(null);

    // --- API CALLS ---
    const fetchData = async () => {
        try {
            const [resDepts, resEmps] = await Promise.all([
                api.get('/departments'),
                api.get('/employees')
            ]);
            
            // Map thêm màu sắc cho đẹp
            const coloredDepts = resDepts.data.map((dept: Department, index: number) => ({
                ...dept,
                color: DEPT_COLORS[index % DEPT_COLORS.length]
            }));

            setDepartments(coloredDepts);
            setEmployees(resEmps.data.map((e: any) => ({ id: e.id, name: e.name })));
        } catch (err) { console.error(err); } 
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    // Click outside để đóng menu
    useEffect(() => {
        const handleClickOutside = () => setOpenMenuId(null);
        window.addEventListener('click', handleClickOutside);
        return () => window.removeEventListener('click', handleClickOutside);
    }, []);

    // --- HANDLERS ---
    const handleOpenCreate = () => {
        setEditingId(null);
        setFormData({ DepartmentName: '', ManagerID: '' });
        setIsModalOpen(true);
    }

    const handleOpenEdit = (dept: Department) => {
        setEditingId(dept.id);
        setFormData({ 
            DepartmentName: dept.name, 
            ManagerID: '' // Thực tế nên lấy ID manager từ dept nếu có
        });
        setIsModalOpen(true);
        setOpenMenuId(null);
    }

    const handleDelete = async (id: number, name: string) => {
        setOpenMenuId(null);
        if(!confirm(`⚠️ CẢNH BÁO XÓA:\n\nBạn có chắc chắn muốn xóa phòng "${name}"?\nHành động này sẽ ảnh hưởng đến nhân sự thuộc phòng này.`)) return;
        
        try {
            await api.delete(`/departments/${id}`);
            fetchData(); // Reload lại danh sách
        } catch (error: any) {
            alert("Lỗi: " + (error.response?.data?.detail || "Không thể xóa phòng ban này."));
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = { ...formData, ManagerID: formData.ManagerID === '' ? null : Number(formData.ManagerID) };
        try {
            if (editingId) {
                await api.put(`/departments/${editingId}`, payload);
            } else {
                await api.post('/departments', payload);
            }
            setIsModalOpen(false);
            fetchData();
        } catch (error: any) {
            alert("Lỗi: " + (error.response?.data?.detail || "Có lỗi xảy ra"));
        }
    }

    if(loading) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            
            {/* --- HEADER --- */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Briefcase className="text-blue-600"/> Quản lý Phòng ban
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Quản lý cơ cấu tổ chức và phân bổ nhân sự.
                    </p>
                </div>
                <button 
                    onClick={handleOpenCreate} 
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-blue-200 transition-all transform active:scale-95 font-medium"
                >
                    <Plus size={20} /> Tạo phòng mới
                </button>
            </div>

            {/* --- GRID CARDS --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {departments.map((dept) => (
                    <div key={dept.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all relative group">
                        
                        {/* Header Card: Icon & Menu */}
                        <div className="flex justify-between items-start mb-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${dept.color}`}>
                                <Building size={28} />
                            </div>
                            
                            {/* Menu 3 chấm */}
                            <div className="relative">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(openMenuId === dept.id ? null : dept.id);
                                    }}
                                    className={`p-2 rounded-lg transition-colors ${openMenuId === dept.id ? 'bg-gray-100 text-gray-900' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'}`}
                                >
                                    <MoreHorizontal size={20} />
                                </button>

                                {/* Dropdown */}
                                {openMenuId === dept.id && (
                                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-20 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                                        <button 
                                            onClick={() => handleOpenEdit(dept)}
                                            className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                                        >
                                            <Edit size={16} className="text-blue-500"/> Chỉnh sửa
                                        </button>
                                        <div className="h-px bg-gray-100 mx-3"></div>
                                        <button 
                                            onClick={() => handleDelete(dept.id, dept.name)}
                                            className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                                        >
                                            <Trash2 size={16} /> Xóa phòng ban
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Thông tin chính */}
                        <div>
                            <h3 className="text-lg font-bold text-gray-800 mb-1 truncate" title={dept.name}>{dept.name}</h3>
                            <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                                <MapPin size={14} className="text-gray-400"/> 
                                {dept.location || 'Trụ sở chính'}
                            </div>
                        </div>

                        {/* Divider */}
                        <div className="h-px bg-gray-50 my-4"></div>

                        {/* Footer Card: Manager & Count */}
                        <div className="flex justify-between items-center">
                            {/* Manager Info */}
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 border border-white shadow-sm">
                                    {dept.manager ? dept.manager.charAt(0) : '?'}
                                </div>
                                <div className="text-xs">
                                    <p className="text-gray-400">Quản lý</p>
                                    <p className="font-medium text-gray-700 max-w-[100px] truncate">
                                        {dept.manager || 'Chưa có'}
                                    </p>
                                </div>
                            </div>

                            {/* Employee Count Badge */}
                            <div className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                                <Users size={14} className="text-blue-500"/>
                                <span className="text-sm font-bold text-gray-700">{dept.count}</span>
                            </div>
                        </div>
                    </div>
                ))}

                {/* Card Thêm mới (Placeholder để kích thích hành động) */}
                <button 
                    onClick={handleOpenCreate}
                    className="border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/30 transition-all group min-h-[200px]"
                >
                    <div className="w-14 h-14 rounded-full bg-gray-50 group-hover:bg-blue-100 flex items-center justify-center mb-4 transition-colors">
                        <Plus size={24} />
                    </div>
                    <span className="font-medium">Thêm phòng ban mới</span>
                </button>
            </div>

            {/* --- MODAL FORM --- */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)}></div>
                    
                    <div className="relative bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in-95 duration-300 overflow-hidden transform transition-all">
                        {/* Header Modal */}
                        <div className="bg-white px-6 py-5 border-b border-gray-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">
                                    {editingId ? 'Cập nhật thông tin' : 'Tạo phòng ban mới'}
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">Điền thông tin chi tiết bên dưới</p>
                            </div>
                            <button 
                                onClick={() => setIsModalOpen(false)}
                                className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X size={20}/>
                            </button>
                        </div>
                        
                        {/* Body Form */}
                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            {/* Input: Tên phòng */}
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">Tên phòng ban <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Building className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input 
                                        required 
                                        type="text" 
                                        placeholder="Ví dụ: Phòng Kinh Doanh"
                                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-gray-800 placeholder-gray-400"
                                        value={formData.DepartmentName} 
                                        onChange={e => setFormData({...formData, DepartmentName: e.target.value})} 
                                    />
                                </div>
                            </div>

                            {/* Select: Trưởng phòng */}
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">Trưởng phòng</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <User className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <select 
                                        className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-gray-800 appearance-none cursor-pointer"
                                        value={formData.ManagerID} 
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setFormData({...formData, ManagerID: val === "" ? "" : Number(val)});
                                        }}
                                    >
                                        <option value="">-- Chọn nhân sự bổ nhiệm --</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.name}</option>
                                        ))}
                                    </select>
                                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-500">
                                        <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/></svg>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 italic ml-1">
                                    * Người được chọn sẽ có quyền quản lý nhân viên trong phòng.
                                </p>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-4 flex gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsModalOpen(false)} 
                                    className="flex-1 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium flex justify-center items-center gap-2 shadow-lg shadow-blue-500/30 transition-all transform active:scale-[0.98]"
                                >
                                    <Save size={18}/> 
                                    {editingId ? 'Lưu thay đổi' : 'Tạo phòng ban'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}