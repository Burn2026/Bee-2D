import React from 'react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, Phone, LogOut, ChevronRight, 
  ShieldCheck, HelpCircle, Wallet, Crown, FileSignature 
} from 'lucide-react';
import Swal from 'sweetalert2';
// ★ Logo ကို Import လုပ်ပါ
import logoImg from '../assets/logo.png';

const ProfilePage = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    Swal.fire({
      title: 'အကောင့်မှထွက်မည်', text: "သေချာပါသလား?", icon: 'warning',
      showCancelButton: true, background: '#1f2937', color: '#fff',
      confirmButtonColor: '#FACC15', cancelButtonColor: '#d33',
      confirmButtonText: '<span style="color:black; font-weight:bold;">ထွက်မည်</span>',
      cancelButtonText: 'မလုပ်တော့ပါ'
    }).then((result) => {
      if (result.isConfirmed) {
        auth.signOut();
        navigate('/login');
      }
    });
  };

  const menuItems = [
    { icon: Wallet, label: 'ငွေသွင်း/ငွေထုတ် မှတ်တမ်း', path: '/transactions' },
    { icon: FileSignature, label: 'အမည် ပြောင်းမည်', path: '/change-name' },
    { icon: ShieldCheck, label: 'စကားဝှက် ပြောင်းမည်', path: '/change-password' },
    { icon: HelpCircle, label: 'Admin နှင့် စကားပြောရန်', path: '/service' },
  ];

  return (
    <div className="min-h-screen bg-bee-black text-white pb-32">
      <div className="h-48 bg-gradient-to-b from-gray-800 to-bee-black relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-bee-yellow blur-[80px] opacity-20 rounded-full"></div>
      </div>

      <div className="px-4 -mt-20 relative z-10">
        <div className="bg-gray-900/80 backdrop-blur-md border border-gray-800 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center">
            
            {/* ★ 3. Center Profile ပုံနေရာ (ပြင်ဆင်ထားသည်) */}
            <div className="relative mb-4">
                <div className="w-24 h-24 rounded-full border-4 border-bee-black bg-gray-800 flex items-center justify-center shadow-lg overflow-hidden">
                    <img 
                        src={userData?.photoURL || logoImg} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                    />
                </div>
                <div className="absolute bottom-0 right-0 bg-bee-yellow text-black p-1.5 rounded-full border-2 border-bee-black">
                    <Crown size={14} fill="black" />
                </div>
            </div>

            <h2 className="text-2xl font-black text-white mb-1">{userData?.username || 'အမည်မသိ User'}</h2>
            <div className="flex items-center gap-2 bg-gray-800 px-4 py-1.5 rounded-full border border-gray-700">
                <Phone size={14} className="text-bee-yellow" />
                <span className="text-sm font-bold text-gray-300 tracking-wider">{userData?.phone || '09xxxxxxxxx'}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full mt-8">
                <div className="bg-black/40 p-4 rounded-2xl border border-gray-800 flex flex-col items-center">
                    <span className="text-xs text-gray-500 font-bold uppercase mb-1">လက်ကျန်ငွေ</span>
                    <span className="text-xl font-black text-bee-yellow">
                        {userData?.balance ? userData.balance.toLocaleString() : 0} <span className="text-xs">Ks</span>
                    </span>
                </div>
                <div className="bg-black/40 p-4 rounded-2xl border border-gray-800 flex flex-col items-center">
                    <span className="text-xs text-gray-500 font-bold uppercase mb-1">Member ID</span>
                    <span className="text-lg font-bold text-gray-300">
                        {userData?.memberId || '---'}
                    </span>
                </div>
            </div>
        </div>
      </div>

      <div className="px-4 mt-6 space-y-3">
        <h3 className="text-sm font-bold text-gray-500 ml-2 mb-2">ဆက်တင်များ</h3>
        {menuItems.map((item, index) => (
            item.path ? (
                <Link key={index} to={item.path} className="flex items-center justify-between bg-gray-900 p-4 rounded-2xl border border-gray-800 hover:border-bee-yellow/50 transition-all active:scale-[0.98]">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-gray-800 rounded-lg text-bee-yellow">
                            <item.icon size={20} />
                        </div>
                        <span className="font-bold text-sm text-gray-200">{item.label}</span>
                    </div>
                    <ChevronRight size={18} className="text-gray-600" />
                </Link>
            ) : (
                <button key={index} onClick={item.action} className="w-full flex items-center justify-between bg-gray-900 p-4 rounded-2xl border border-gray-800 hover:border-bee-yellow/50 transition-all active:scale-[0.98]">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-gray-800 rounded-lg text-bee-yellow">
                            <item.icon size={20} />
                        </div>
                        <span className="font-bold text-sm text-gray-200">{item.label}</span>
                    </div>
                    <ChevronRight size={18} className="text-gray-600" />
                </button>
            )
        ))}
      </div>

      <div className="px-4 mt-8">
        <button onClick={handleLogout} className="w-full bg-red-500/10 text-red-500 border border-red-500/20 p-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-red-500 hover:text-white transition-all active:scale-95">
            <LogOut size={20} /> အကောင့်မှ ထွက်မည်
        </button>
        <p className="text-center text-[10px] text-gray-600 mt-4 font-mono">Bee 2D App v1.0.0</p>
      </div>
    </div>
  );
};

export default ProfilePage;