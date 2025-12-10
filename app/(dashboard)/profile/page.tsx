'use client';

import { useState } from 'react';
import { 
    Save, User, Lock, Bell, Camera, Mail, Phone, Briefcase, 
    CheckCircle, AlertCircle 
} from 'lucide-react';

export default function ProfilePage() {
    const [activeTab, setActiveTab] = useState('general');
    const [loading, setLoading] = useState(false);
    const [notification, setNotification] = useState<{type: 'success'|'error', message: string} | null>(null);

    // Mock data (thực tế sẽ lấy từ API /me hoặc localStorage)
    const [profile, setProfile] = useState({
        fullName: 'Admin User',
        email: 'admin@company.com',
        phone: '0987654321',
        role: 'Administrator',
        avatar: null // null sẽ hiển thị chữ cái đầu
    });

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setNotification(null);

        // Giả lập gọi API
        setTimeout(() => {
            setLoading(false);
            setNotification({ type: 'success', message: 'Cập nhật hồ sơ thành công!' });
            // Tự tắt thông báo sau 3s
            setTimeout(() => setNotification(null), 3000);
        }, 1000);
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
            
            {/* --- HEADER --- */}
            <div>
                <h2 className="text-3xl font-bold text-gray-800">Cài đặt tài khoản</h2>
                <p className="text-gray-500 mt-1">Quản lý thông tin cá nhân và tùy chọn bảo mật của bạn.</p>
            </div>

            {/* --- NOTIFICATION TOAST --- */}
            {notification && (
                <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-in slide-in-from-right-10 duration-300 ${
                    notification.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                    {notification.type === 'success' ? <CheckCircle size={20}/> : <AlertCircle size={20}/>}
                    <span className="font-medium">{notification.message}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                
                {/* --- SIDEBAR MENU --- */}
                <div className="space-y-2 lg:col-span-1">
                    {[
                        { id: 'general', label: 'Thông tin chung', icon: User },
                        { id: 'security', label: 'Mật khẩu & Bảo mật', icon: Lock },
                        { id: 'notifications', label: 'Thông báo', icon: Bell },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`w-full p-3 rounded-xl flex items-center gap-3 font-medium transition-all ${
                                activeTab === tab.id 
                                ? 'bg-blue-50 text-blue-700 shadow-sm border border-blue-100' 
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                        >
                            <tab.icon size={18} /> {tab.label}
                        </button>
                    ))}
                </div>

                {/* --- MAIN CONTENT AREA --- */}
                <div className="lg:col-span-3">
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden">
                        
                        {/* Tab Content: General */}
                        {activeTab === 'general' && (
                            <form onSubmit={handleSave}>
                                {/* Avatar Section */}
                                <div className="flex flex-col sm:flex-row items-center gap-6 mb-10 pb-8 border-b border-gray-100">
                                    <div className="relative group cursor-pointer">
                                        <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center text-3xl font-bold text-blue-600 border-4 border-white shadow-md group-hover:shadow-lg transition-all">
                                            {profile.avatar ? <img src={profile.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover"/> : "A"}
                                        </div>
                                        <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Camera className="text-white" size={24}/>
                                        </div>
                                    </div>
                                    <div className="text-center sm:text-left">
                                        <h3 className="font-bold text-gray-800 text-lg">Ảnh đại diện</h3>
                                        <p className="text-gray-500 text-sm mb-3">Cho phép định dạng JPG, GIF hoặc PNG. Tối đa 800K.</p>
                                        <div className="flex gap-3 justify-center sm:justify-start">
                                            <button type="button" className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition shadow-sm">
                                                Tải ảnh lên
                                            </button>
                                            <button type="button" className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition">
                                                Xóa
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Form Fields */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Họ và tên</label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input 
                                                type="text" 
                                                value={profile.fullName} 
                                                onChange={e => setProfile({...profile, fullName: e.target.value})}
                                                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition" 
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Chức vụ</label>
                                        <div className="relative">
                                            <Briefcase className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input 
                                                type="text" 
                                                value={profile.role} 
                                                disabled 
                                                className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed" 
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Địa chỉ Email</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input 
                                                type="email" 
                                                value={profile.email} 
                                                onChange={e => setProfile({...profile, email: e.target.value})}
                                                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition" 
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-gray-700">Số điện thoại</label>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input 
                                                type="text" 
                                                value={profile.phone} 
                                                onChange={e => setProfile({...profile, phone: e.target.value})}
                                                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition" 
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Footer Actions */}
                                <div className="flex justify-end pt-6 border-t border-gray-100">
                                    <button 
                                        type="submit" 
                                        disabled={loading}
                                        className={`flex items-center gap-2 px-6 py-2.5 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition transform active:scale-95 
                                        ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                                    >
                                        {loading ? 'Đang lưu...' : <><Save size={18} /> Lưu thay đổi</>}
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* Tab Content: Security (Placeholder) */}
                        {activeTab === 'security' && (
                            <div className="text-center py-20">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                                    <Lock size={32}/>
                                </div>
                                <h3 className="text-lg font-bold text-gray-800">Bảo mật tài khoản</h3>
                                <p className="text-gray-500 max-w-md mx-auto mt-2">Tính năng đổi mật khẩu và xác thực 2 lớp (2FA) đang được phát triển.</p>
                            </div>
                        )}

                        {/* Tab Content: Notifications (Placeholder) */}
                        {activeTab === 'notifications' && (
                            <div className="text-center py-20">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                                    <Bell size={32}/>
                                </div>
                                <h3 className="text-lg font-bold text-gray-800">Cài đặt thông báo</h3>
                                <p className="text-gray-500 max-w-md mx-auto mt-2">Tùy chỉnh các thông báo qua Email và SMS sẽ sớm ra mắt.</p>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
}