"use client";

import React, { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
// Import các icon để giao diện trực quan hơn
import { User, Lock, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
    // Tự động điền sẵn user/pass
    const [username, setUsername] = useState('admin'); 
    const [password, setPassword] = useState('123');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false); // Thêm trạng thái loading
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true); // Bắt đầu loading
        
        try {
            const res = await axios.post('http://localhost:8000/api/login', {
                username,
                password
            });

            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            
            router.push('/dashboard'); 
            
        } catch (err) {
            console.error(err);
            setError('Đăng nhập thất bại! Vui lòng kiểm tra lại tài khoản.');
            setLoading(false); // Tắt loading nếu lỗi
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* --- CỘT TRÁI: FORM ĐĂNG NHẬP --- */}
            <div className="w-full md:w-1/2 flex items-center justify-center p-8 animate-in fade-in slide-in-from-left-8 duration-500">
                <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
                    
                    {/* Header Form */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 text-blue-600 mb-4">
                            <User size={24} />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-800">Chào mừng trở lại!</h1>
                        <p className="text-gray-500 mt-2 text-sm">Vui lòng đăng nhập để truy cập hệ thống quản trị.</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        
                        {/* Input: Username */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 block ml-1">
                                Tên tài khoản
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <User className="h-5 w-5 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Nhập tên đăng nhập (ví dụ: admin)"
                                    value={username} 
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all duration-200 text-gray-700 placeholder-gray-400"
                                />
                            </div>
                        </div>

                        {/* Input: Password */}
                        <div className="space-y-2">
                            <div className="flex justify-between items-center ml-1">
                                <label className="text-sm font-semibold text-gray-700 block">
                                    Mật khẩu
                                </label>
                                <a href="#" className="text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline">
                                    Quên mật khẩu?
                                </a>
                            </div>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                                </div>
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all duration-200 text-gray-700 placeholder-gray-400"
                                />
                            </div>
                        </div>

                        {/* Thông báo lỗi */}
                        {error && (
                            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100 animate-pulse">
                                <AlertCircle size={16} />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Button Submit */}
                        <button 
                            type="submit"
                            disabled={loading}
                            className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-white shadow-lg shadow-blue-500/30 transition-all transform active:scale-[0.98] 
                            ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:to-blue-800 hover:shadow-blue-600/40'}`}
                        >
                            {loading ? (
                                <>Đang xử lý...</>
                            ) : (
                                <>
                                    Đăng nhập hệ thống <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                        
                        {/* Auto-fill hint */}
                        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400 bg-gray-50 p-2 rounded border border-gray-100">
                           <CheckCircle2 size={12} className="text-green-500"/>
                           <span>Mặc định: admin / 123</span>
                        </div>
                    </form>
                </div>
            </div>

            {/* --- CỘT PHẢI: BANNER --- */}
            <div className="hidden md:flex md:w-1/2 relative overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white flex-col items-center justify-center p-12 text-center">
                {/* Decorative circles */}
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-blue-500 opacity-10 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-purple-500 opacity-10 blur-3xl"></div>
                
                <div className="relative z-10 max-w-lg">
                    <div className="mb-6 inline-block p-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
                         {/* Logo hoặc Icon lớn */}
                         <svg className="w-12 h-12 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                    </div>
                    <h2 className="text-4xl font-bold mb-6 leading-tight">Quản lý nhân sự <br/>chuyên nghiệp & hiệu quả</h2>
                    <p className="text-lg text-blue-100 font-light mb-8">
                        Hệ thống HR Dashboard tích hợp giúp tối ưu hóa quy trình quản lý nhân sự, chấm công và tính lương tự động.
                    </p>
                    
                    {/* Stats mini (Trang trí) */}
                    <div className="grid grid-cols-2 gap-4 text-left">
                        <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                            <div className="text-2xl font-bold">150+</div>
                            <div className="text-xs text-blue-200">Nhân sự</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                            <div className="text-2xl font-bold">99.9%</div>
                            <div className="text-xs text-blue-200">Uptime</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}