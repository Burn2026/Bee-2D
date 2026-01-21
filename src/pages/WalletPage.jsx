import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Plus, Send, History, Wallet as WalletIcon, CreditCard, ChevronRight } from 'lucide-react';

// (၁) ဓာတ်ပုံများကို Import လုပ်ပါ (လမ်းကြောင်းမှန်ပါစေ)
import kpayImg from '../assets/kpay.png';
import waveImg from '../assets/wavepay.png';
import ayaImg from '../assets/ayapay.png';

const WalletPage = () => {
  const { userData } = useAuth();

  // ပြသလိုသော ငွေပေးချေမှု ပုံများ
  const paymentMethods = [
    { name: 'KBZ Pay', img: kpayImg },
    { name: 'Wave Pay', img: waveImg },
    { name: 'AYA Pay', img: ayaImg },
  ];

  return (
    <div className="min-h-screen bg-bee-black text-white p-4 pb-24">
      
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <div className="p-2 bg-bee-yellow rounded-full text-black">
            <WalletIcon size={24} />
        </div>
        <h2 className="text-2xl font-black text-white">ပိုက်ဆံအိတ်</h2>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-r from-bee-yellow to-yellow-500 p-6 rounded-3xl shadow-xl shadow-bee-yellow/10 mb-6 text-black relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl -mr-10 -mt-10"></div>
        
        <p className="text-xs font-bold uppercase tracking-wider opacity-70 mb-1">လက်ကျန်ငွေ</p>
        <h1 className="text-4xl font-black tracking-tight">
            {userData?.balance?.toLocaleString() || 0} <span className="text-lg font-bold">Ks</span>
        </h1>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link to="/deposit" className="bg-gray-900 border border-gray-800 hover:border-bee-yellow p-4 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all active:scale-95 group">
            <div className="bg-bee-yellow text-black p-1.5 rounded-full group-hover:scale-110 transition-transform">
                <Plus size={18} />
            </div>
            <span>ငွေသွင်း</span>
        </Link>
        <Link to="/withdraw" className="bg-gray-900 border border-gray-800 hover:border-bee-yellow p-4 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all active:scale-95 group">
            <div className="bg-gray-800 text-white border border-gray-600 p-1.5 rounded-full group-hover:scale-110 transition-transform">
                <Send size={18} />
            </div>
            <span>ငွေထုတ်</span>
        </Link>
      </div>

      {/* History Link */}
      <Link to="/transactions" className="flex items-center justify-between bg-gray-900/50 p-4 rounded-2xl border border-gray-800 mb-8 hover:bg-gray-800 transition-colors">
        <div className="flex items-center gap-3">
            <div className="bg-blue-500/10 text-blue-500 p-2 rounded-xl">
                <History size={20} />
            </div>
            <span className="font-bold text-sm">ငွေပေးချေမှု မှတ်တမ်းများ</span>
        </div>
        <ChevronRight size={18} className="text-gray-500" />
      </Link>

      {/* ★★★ ပြင်ဆင်လိုက်သော အပိုင်း (Accepted Payments) ★★★ */}
      <div>
        <label className="text-xs text-gray-500 font-bold uppercase mb-3 block ml-1">လက်ခံသော ငွေပေးချေမှုများ</label>
        
        {/* Horizontal Scroll List */}
        <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
            {paymentMethods.map((method, index) => (
                <div key={index} className="flex flex-col items-center gap-2 min-w-[70px]">
                    {/* Logo Box */}
                    <div className="w-16 h-16 bg-white rounded-2xl p-2 shadow-lg shadow-black/20 flex items-center justify-center border-2 border-transparent hover:border-bee-yellow transition-colors">
                        <img 
                            src={method.img} 
                            alt={method.name} 
                            className="w-full h-full object-contain" 
                        />
                    </div>
                    {/* Name */}
                    <span className="text-[10px] text-gray-400 font-bold text-center">
                        {method.name}
                    </span>
                </div>
            ))}
        </div>
      </div>

    </div>
  );
};

export default WalletPage;