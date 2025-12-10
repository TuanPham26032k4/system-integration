'use client';
import { useEffect, useState } from 'react';
import { 
    Eye, Edit, Trash, Plus, X, User, Users, Mail, Phone, 
    Briefcase, Building, DollarSign, Save, Search, Filter 
} from 'lucide-react';
import api from '@/services/api';
import Link from 'next/link';

// --- TYPES ---
interface Employee {
    id: number;
    name: string;
    email: string;
    dept: string;
    role: string;
    status: string;
}

interface NewEmployee {
    FirstName: string;
    LastName: string;
    Email: string;
    Phone: string;
    DepartmentID: number;
    JobID: number;
    Salary: number;
}

export default function EmployeeListPage() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    // State Form
    const [formData, setFormData] = useState<NewEmployee>({
        FirstName: '', LastName: '', Email: '', Phone: '',
        DepartmentID: 1, JobID: 1, Salary: 1000
    });

    // --- API CALLS ---
    const fetchEmployees = async () => {
        try {
            const res = await api.get('/employees');
            setEmployees(res.data);
        } catch (err) { console.error(err); } 
        finally { setLoading(false); }
    };

    useEffect(() => { fetchEmployees(); }, []);

    // Lọc nhân viên theo tìm kiếm
    const filteredEmployees = employees.filter(emp => 
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        emp.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Xử lý mở modal Edit
    const handleEdit = (emp: Employee) => {
        const nameParts = emp.name.split(' ');
        const firstName = nameParts.pop() || '';
        const lastName = nameParts.join(' ');

        setFormData({
            FirstName: firstName,
            LastName: lastName,
            Email: emp.email,
            Phone: '', 
            DepartmentID: 1, 
            JobID: 1,
            Salary: 0, 
        });
        
        api.get(`/employees/${emp.id}`).then(res => {
            const info = res.data.info;
            const nameArr = info.name.split(' ');
            const fName = nameArr.pop() || '';
            const lName = nameArr.join(' ');
            
            setFormData({
                FirstName: fName,
                LastName: lName,
                Email: info.email,
                Phone: info.phone || '',
                DepartmentID: 1, 
                JobID: 1, 
                Salary: info.salary
            });
        }).catch(err => console.log("Không lấy được chi tiết:", err));

        setEditingId(emp.id);
        setIsModalOpen(true);
    }

    // Xử lý Submit
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingId) {
                await api.put(`/employees/${editingId}`, {
                    ...formData,
                    Status: 'Active' 
                });
            } else {
                await api.post('/employees', formData);
            }
            
            setIsModalOpen(false);
            fetchEmployees();
            
            setEditingId(null);
            setFormData({ FirstName: '', LastName: '', Email: '', Phone: '', DepartmentID: 1, JobID: 1, Salary: 1000 });
            
        } catch (error) {
            alert("Có lỗi xảy ra! Vui lòng thử lại.");
            console.error(error);
        }
    }

    // Xử lý Xóa
    const handleDelete = async (id: number) => {
        if(!confirm("⚠️ CẢNH BÁO: Bạn có chắc chắn muốn xóa nhân viên này khỏi hệ thống?")) return;
        try {
            await api.delete(`/employees/${id}`);
            fetchEmployees();
        } catch (error) {
            alert("Lỗi khi xóa nhân viên!");
        }
    }

    // Mở modal tạo mới
    const openCreateModal = () => {
        setEditingId(null);
        setFormData({ FirstName: '', LastName: '', Email: '', Phone: '', DepartmentID: 1, JobID: 1, Salary: 1000 });
        setIsModalOpen(true);
    }

    if (loading) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );

    return (
        <div className="space-y-6 relative h-full animate-in fade-in duration-500 pb-20">
            
            {/* --- HEADER & TOOLBAR --- */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Users className="text-blue-600"/> Quản lý Nhân sự
                    </h2>
                    <p className="text-gray-500 text-sm mt-1">
                        Tổng số: <span className="font-bold text-blue-600">{employees.length}</span> nhân viên chính thức
                    </p>
                </div>

                <div className="flex gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Tìm kiếm theo tên, email..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm text-gray-800"
                        />
                    </div>
                    
                    <button 
                        onClick={openCreateModal}
                        className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-2.5 rounded-xl transition shadow-lg shadow-blue-200 font-medium transform active:scale-95 whitespace-nowrap"
                    >
                        <Plus size={20} /> <span className="hidden sm:inline">Thêm nhân viên</span>
                    </button>
                </div>
            </div>

            {/* --- TABLE --- */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 text-gray-500 text-xs uppercase font-semibold tracking-wider border-b border-gray-100">
                                <th className="p-5 w-16 text-center">ID</th>
                                <th className="p-5">Họ tên nhân viên</th>
                                <th className="p-5">Thông tin liên hệ</th>
                                <th className="p-5">Vị trí & Phòng ban</th>
                                <th className="p-5 text-center">Trạng thái</th>
                                <th className="p-5 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {filteredEmployees.map((emp) => (
                                <tr key={emp.id} className="hover:bg-blue-50/30 transition duration-150 group">
                                    <td className="p-5 text-center font-mono text-gray-400 text-xs">#{emp.id}</td>
                                    
                                    <td className="p-5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center font-bold shadow-sm border border-white">
                                                {emp.name.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">{emp.name}</div>
                                                <div className="text-xs text-gray-400">Full-time</div>
                                            </div>
                                        </div>
                                    </td>
                                    
                                    <td className="p-5">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <Mail size={14} className="text-gray-400"/> {emp.email}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-gray-500">
                                                <Phone size={12} className="text-gray-400"/> 098...
                                            </div>
                                        </div>
                                    </td>
                                    
                                    <td className="p-5">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                                                <Briefcase size={14} className="text-gray-400"/> {emp.role}
                                            </span>
                                            <span className="text-xs text-gray-500 bg-gray-100 w-fit px-2 py-0.5 rounded mt-1">
                                                {emp.dept}
                                            </span>
                                        </div>
                                    </td>
                                    
                                    <td className="p-5 text-center">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                            emp.status === 'Active' 
                                            ? 'bg-green-50 text-green-700 border-green-200' 
                                            : 'bg-gray-50 text-gray-600 border-gray-200'
                                        }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${emp.status === 'Active' ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                                            {emp.status}
                                        </span>
                                    </td>
                                    
                                    <td className="p-5 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                            <button 
                                                onClick={() => handleEdit(emp)}
                                                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" 
                                            >
                                                <Edit size={18} />
                                            </button>

                                            <Link href={`/employees/${emp.id}`}>
                                                <button className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                                                    <Eye size={18} />
                                                </button>
                                            </Link>
                                            
                                            <button 
                                                onClick={() => handleDelete(emp.id)} 
                                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                            >
                                                <Trash size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                {/* Pagination */}
                <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-between items-center text-xs text-gray-500">
                    <span>Hiển thị {filteredEmployees.length} kết quả</span>
                    <div className="flex gap-1">
                        <button disabled className="px-3 py-1 border rounded bg-white hover:bg-gray-50 disabled:opacity-50">Trước</button>
                        <button className="px-3 py-1 border rounded bg-blue-50 text-blue-600 border-blue-200 font-medium">1</button>
                        <button className="px-3 py-1 border rounded bg-white hover:bg-gray-50">Tiếp</button>
                    </div>
                </div>
            </div>

            {/* --- MODAL FORM --- */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
                    <div 
                        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
                        onClick={() => setIsModalOpen(false)}
                    ></div>

                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                        
                        <div className="bg-white px-6 py-5 border-b border-gray-100 flex justify-between items-center sticky top-0 z-10">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                    {editingId ? <Edit size={20} className="text-blue-500"/> : <Plus size={20} className="text-green-500"/>}
                                    {editingId ? 'Cập nhật hồ sơ' : 'Thêm nhân viên mới'}
                                </h3>
                                <p className="text-sm text-gray-500 mt-0.5">Vui lòng điền đầy đủ thông tin bên dưới.</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-2 rounded-full transition">
                                <X size={20} />
                            </button>
                        </div>
                        
                        <div className="p-8 overflow-y-auto custom-scrollbar">
                            <form id="employeeForm" onSubmit={handleSubmit} className="space-y-8">
                                
                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 border-b border-gray-100 pb-2 flex items-center gap-2">
                                        <User size={14}/> 1. Thông tin định danh
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Họ (Last Name) <span className="text-red-500">*</span></label>
                                            {/* CẬP NHẬT: Thêm text-gray-900 và font-medium */}
                                            <div className="relative">
                                                <input required type="text" placeholder="Nguyễn" 
                                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition text-gray-900 font-medium placeholder-gray-400" 
                                                    value={formData.LastName} onChange={e => setFormData({...formData, LastName: e.target.value})} />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Tên (First Name) <span className="text-red-500">*</span></label>
                                            {/* CẬP NHẬT */}
                                            <div className="relative">
                                                <input required type="text" placeholder="Văn A" 
                                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition text-gray-900 font-medium placeholder-gray-400" 
                                                    value={formData.FirstName} onChange={e => setFormData({...formData, FirstName: e.target.value})} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 border-b border-gray-100 pb-2 flex items-center gap-2">
                                        <Mail size={14}/> 2. Thông tin liên hệ
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Email công việc <span className="text-red-500">*</span></label>
                                            <div className="relative">
                                                <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                                                {/* CẬP NHẬT */}
                                                <input required type="email" placeholder="example@company.com" 
                                                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition text-gray-900 font-medium placeholder-gray-400" 
                                                    value={formData.Email} onChange={e => setFormData({...formData, Email: e.target.value})} />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Số điện thoại</label>
                                            <div className="relative">
                                                <Phone className="absolute left-3 top-3 text-gray-400" size={18} />
                                                {/* CẬP NHẬT */}
                                                <input required type="text" placeholder="09xxxxxxx" 
                                                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition text-gray-900 font-medium placeholder-gray-400" 
                                                    value={formData.Phone} onChange={e => setFormData({...formData, Phone: e.target.value})} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-blue-50/50 p-5 rounded-xl border border-blue-100">
                                    <h4 className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                                        <Briefcase size={14}/> 3. Vị trí & Lương
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Phòng ban</label>
                                            <div className="relative">
                                                <Building className="absolute left-3 top-3 text-gray-400" size={18} />
                                                {/* CẬP NHẬT SELECT */}
                                                <select className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none bg-white cursor-pointer appearance-none text-gray-900 font-medium" 
                                                    value={formData.DepartmentID} onChange={e => setFormData({...formData, DepartmentID: Number(e.target.value)})}>
                                                    <option value={1}>Phòng IT</option>
                                                    <option value={2}>Phòng HR</option>
                                                    <option value={3}>Phòng Sales</option>
                                                </select>
                                                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-gray-400"><Filter size={14}/></div>
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Chức vụ</label>
                                            <div className="relative">
                                                <Briefcase className="absolute left-3 top-3 text-gray-400" size={18} />
                                                {/* CẬP NHẬT SELECT */}
                                                <select className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none bg-white cursor-pointer appearance-none text-gray-900 font-medium" 
                                                    value={formData.JobID} onChange={e => setFormData({...formData, JobID: Number(e.target.value)})}>
                                                    <option value={1}>Nhân viên IT</option>
                                                    <option value={2}>Nhân viên HR</option>
                                                    <option value={3}>Kinh doanh</option>
                                                </select>
                                                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-gray-400"><Filter size={14}/></div>
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-semibold text-gray-700">Lương cơ bản</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-3 top-3 text-green-600" size={18} />
                                                {/* CẬP NHẬT */}
                                                <input required type="number" 
                                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-green-50 focus:border-green-500 outline-none font-bold text-gray-900" 
                                                    value={formData.Salary} onChange={e => setFormData({...formData, Salary: Number(e.target.value)})} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>

                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 sticky bottom-0 z-10">
                            <button 
                                type="button" 
                                onClick={() => setIsModalOpen(false)} 
                                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-100 transition"
                            >
                                Hủy bỏ
                            </button>
                            <button 
                                type="submit" 
                                form="employeeForm"
                                className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition transform active:scale-95"
                            >
                                <Save size={18} /> {editingId ? 'Cập nhật hồ sơ' : 'Lưu nhân viên'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}