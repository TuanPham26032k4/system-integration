'use client';

import { useEffect, useState } from 'react';
import { 
    Edit, Trash2, Plus, Briefcase, DollarSign, X, Save, 
    MoreVertical, TrendingUp, Search
} from 'lucide-react';
import api from '@/services/api';

// --- TYPES ---
interface Position {
    id: number;
    title: string;
    min_salary: number;
    max_salary: number;
}

interface NewPosition {
    JobTitle: string;
    MinSalary: number;
    MaxSalary: number;
}

export default function PositionsPage() {
    const [positions, setPositions] = useState<Position[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    const [openMenuId, setOpenMenuId] = useState<number | null>(null);

    const [formData, setFormData] = useState<NewPosition>({
        JobTitle: '', MinSalary: 1000, MaxSalary: 2000
    });
    const [editingId, setEditingId] = useState<number | null>(null);

    const fetchPositions = async () => {
        try {
            const res = await api.get('/positions');
            setPositions(res.data);
        } catch (err) { console.error(err); } 
        finally { setLoading(false); }
    };

    useEffect(() => { fetchPositions(); }, []);

    useEffect(() => {
        const handleClickOutside = () => setOpenMenuId(null);
        window.addEventListener('click', handleClickOutside);
        return () => window.removeEventListener('click', handleClickOutside);
    }, []);

    const filteredPositions = positions.filter(pos => 
        pos.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleOpenCreate = () => {
        setEditingId(null);
        setFormData({ JobTitle: '', MinSalary: 1000, MaxSalary: 2000 });
        setIsModalOpen(true);
    }

    const handleOpenEdit = (pos: Position) => {
        setEditingId(pos.id);
        setFormData({
            JobTitle: pos.title,
            MinSalary: pos.min_salary || 0, // Fallback nếu null
            MaxSalary: pos.max_salary || 0 
        });
        setIsModalOpen(true);
        setOpenMenuId(null);
    }

    const handleDelete = async (id: number) => {
        setOpenMenuId(null);
        if(!confirm("⚠️ CẢNH BÁO: Bạn có chắc chắn muốn xóa chức vụ này?")) return;
        try {
            await api.delete(`/positions/${id}`);
            fetchPositions();
        } catch (error: any) {
            alert("Lỗi: " + (error.response?.data?.detail || "Không thể xóa"));
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (Number(formData.MinSalary) > Number(formData.MaxSalary)) {
            alert("Lương tối đa phải lớn hơn lương tối thiểu!");
            return;
        }

        try {
            if (editingId) {
                await api.put(`/positions/${editingId}`, formData);
            } else {
                await api.post('/positions', formData);
            }
            setIsModalOpen(false);
            fetchPositions();
        } catch (error: any) {
            alert("Lỗi: " + (error.response?.data?.detail || "Có lỗi xảy ra"));
        }
    }

    const getSalaryWidth = (max: number) => {
        // Fix lỗi: max có thể undefined/null
        const val = max || 0;
        const highestSalary = Math.max(...positions.map(p => p.max_salary || 0), 5000);
        if (highestSalary === 0) return 0;
        return Math.min(100, Math.round((val / highestSalary) * 100));
    };

    if(loading) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
    );

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Briefcase className="text-indigo-600"/> Quản lý Chức vụ
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">Thiết lập chức danh và khung lương tiêu chuẩn.</p>
                </div>
                
                <div className="flex gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Tìm chức vụ..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition shadow-sm"
                        />
                    </div>
                    <button 
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl transition shadow-lg shadow-indigo-200 font-medium whitespace-nowrap transform active:scale-95"
                    >
                        <Plus size={20} /> Thêm mới
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPositions.map((pos) => (
                    <div key={pos.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all relative group">
                        
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                                <Briefcase size={24} />
                            </div>
                            
                            <div className="relative">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(openMenuId === pos.id ? null : pos.id);
                                    }}
                                    className={`p-2 rounded-lg transition ${openMenuId === pos.id ? 'bg-gray-100' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'}`}
                                >
                                    <MoreVertical size={20} />
                                </button>

                                {openMenuId === pos.id && (
                                    <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 z-10 animate-in fade-in zoom-in-95 duration-100 overflow-hidden">
                                        <button onClick={() => handleOpenEdit(pos)} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                            <Edit size={16} className="text-blue-500"/> Sửa
                                        </button>
                                        <button onClick={() => handleDelete(pos.id)} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                                            <Trash2 size={16} /> Xóa
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <h3 className="text-lg font-bold text-gray-800 mb-6 truncate" title={pos.title}>{pos.title}</h3>

                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                            <div className="flex justify-between items-end mb-2">
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Min</p>
                                    {/* FIX LỖI Ở ĐÂY: Thêm || 0 */}
                                    <p className="font-mono font-bold text-gray-700">${(pos.min_salary || 0).toLocaleString()}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Max</p>
                                    {/* FIX LỖI Ở ĐÂY: Thêm || 0 */}
                                    <p className="font-mono font-bold text-indigo-600">${(pos.max_salary || 0).toLocaleString()}</p>
                                </div>
                            </div>
                            
                            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-blue-400 to-indigo-600 rounded-full" 
                                    style={{ width: `${getSalaryWidth(pos.max_salary)}%` }}
                                ></div>
                            </div>
                        </div>

                        <div className="mt-4 flex items-center gap-1 text-xs text-green-600 font-medium">
                            <TrendingUp size={14}/> Mức lương cạnh tranh
                        </div>
                    </div>
                ))}

                <button 
                    onClick={handleOpenCreate}
                    className="border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-indigo-400 hover:text-indigo-500 hover:bg-indigo-50/30 transition-all min-h-[200px]"
                >
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-3">
                        <Plus size={24} />
                    </div>
                    <span className="font-medium">Tạo chức vụ mới</span>
                </button>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)}></div>
                    
                    <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-300 overflow-hidden transform transition-all">
                        <div className="bg-white px-6 py-5 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-800">
                                {editingId ? 'Cập nhật chức vụ' : 'Thêm chức vụ mới'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition">
                                <X size={20}/>
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">Tên chức vụ <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <Briefcase className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input required type="text" placeholder="Ví dụ: Senior Developer"
                                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition text-gray-800"
                                        value={formData.JobTitle} 
                                        onChange={e => setFormData({...formData, JobTitle: e.target.value})} 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-gray-700">Lương tối thiểu ($)</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input required type="number" 
                                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition font-mono"
                                            value={formData.MinSalary} 
                                            onChange={e => setFormData({...formData, MinSalary: Number(e.target.value)})} 
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-gray-700">Lương tối đa ($)</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-3 top-3 text-green-600" size={18} />
                                        <input required type="number" 
                                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-green-100 focus:border-green-500 outline-none transition font-mono font-bold text-gray-800"
                                            value={formData.MaxSalary} 
                                            onChange={e => setFormData({...formData, MaxSalary: Number(e.target.value)})} 
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsModalOpen(false)} 
                                    className="flex-1 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition"
                                >
                                    Hủy bỏ
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium flex justify-center items-center gap-2 shadow-lg shadow-indigo-200 transition transform active:scale-95"
                                >
                                    <Save size={18}/> {editingId ? 'Lưu thay đổi' : 'Tạo chức vụ'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}