import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, ShieldCheck, AlertCircle, Copy, Check } from 'lucide-react';
import Swal from 'sweetalert2';

// ဓာတ်ပုံများကို Import လုပ်ပါ
import kpayImg from '../assets/kpay.png';
import waveImg from '../assets/wavepay.png';
import ayaImg from '../assets/ayapay.png';

const DepositPage = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  
  // State
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('kpay');
  const [transId, setTransId] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const adminPhones = {
    kpay: { name: 'Daw Mya Mya', phone: '09123456789' },
    wave: { name: 'U Hla Maung', phone: '09987654321' },
    aya: { name: 'Daw Hla Hla', phone: '09456789123' }
  };

  const paymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', img: kpayImg },
    { id: 'wave', name: 'Wave Pay', img: waveImg },
    { id: 'aya', name: 'AYA Pay', img: ayaImg },
  ];

  const handleCopy = () => {
    navigator.clipboard.writeText(adminPhones[paymentMethod].phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeposit = async (e) => {
    e.preventDefault();

    // ★ (၁) User Login ဝင်ထားခြင်း ရှိ/မရှိ အရင်စစ်ပါ
    if (!user) {
        return Swal.fire({
            icon: 'error',
            title: 'အကောင့်ဝင်ရန်လိုသည်',
            text: 'ကျေးဇူးပြု၍ Login အရင်ဝင်ပေးပါ။',
            background: '#1f2937',
            color: '#fff',
            confirmButtonColor: '#FACC15',
            confirmButtonText: '<span style="color:black">Login ဝင်မည်</span>'
        }).then(() => {
            navigate('/login');
        });
    }

    if (parseInt(amount) < 1000) {
        return Swal.fire({ icon: 'error', title: 'မှားယွင်းနေသည်', text: 'အနည်းဆုံး ၁,၀၀၀ ကျပ် ဖြည့်ရပါမည်။', background: '#1f2937', color: '#fff' });
    }
    if (transId.length < 4) {
        return Swal.fire({ icon: 'error', title: 'မှားယွင်းနေသည်', text: 'လုပ်ဆောင်မှုနံပါတ် (နောက်ဆုံးဂဏန်းများ) ထည့်ပါ', background: '#1f2937', color: '#fff' });
    }

    setLoading(true);

    try {
      await addDoc(collection(db, "deposits"), {
        userId: user.uid, // User မရှိရင် ဒီနေရာမှာ Error တက်တတ်ပါတယ်
        username: userData?.username || 'Unknown User', 
        amount: parseInt(amount),
        method: paymentMethod,
        transactionId: transId,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      await Swal.fire({
        icon: 'success',
        title: 'တင်ပြပြီးပါပြီ',
        text: 'ငွေဖြည့်သွင်းမှု တင်ပြခြင်း အောင်မြင်ပါသည်။ Admin အတည်ပြုမှုကို စောင့်ဆိုင်းပေးပါ။',
        background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15', confirmButtonText: '<span style="color:black">ကောင်းပြီ</span>'
      });
      navigate('/wallet');

    } catch (error) {
      console.error(error);
      Swal.fire({ 
          icon: 'error', 
          title: 'Error', 
          text: error.message, // Error အစစ်အမှန်ကို ဖော်ပြရန်
          background: '#1f2937', color: '#fff' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bee-black text-white p-4 pb-24">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/wallet" className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-xl font-bold">ငွေဖြည့်မည်</h2>
      </div>

      <div className="max-w-md mx-auto space-y-6">
        {/* Payment Method Selection */}
        <div>
            <label className="text-xs text-gray-500 font-bold uppercase mb-3 block ml-1">ငွေပေးချေမှု နည်းလမ်းရွေးပါ</label>
            <div className="grid grid-cols-3 gap-3">
                {paymentMethods.map((method) => (
                    <div 
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className={`relative cursor-pointer rounded-2xl border-2 p-3 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${
                            paymentMethod === method.id 
                            ? 'bg-bee-yellow/10 border-bee-yellow shadow-[0_0_15px_rgba(250,204,21,0.2)]' 
                            : 'bg-gray-900 border-gray-800 hover:border-gray-600'
                        }`}
                    >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-white p-1">
                            <img src={method.img} alt={method.name} className="w-full h-full object-contain" />
                        </div>
                        <span className={`text-[10px] font-bold ${paymentMethod === method.id ? 'text-bee-yellow' : 'text-gray-400'}`}>
                            {method.name}
                        </span>
                        {paymentMethod === method.id && (
                            <div className="absolute top-2 right-2 bg-bee-yellow text-black rounded-full p-0.5">
                                <Check size={10} strokeWidth={4} />
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>

        {/* Admin Info Card */}
        <div className="bg-gray-900/50 border border-gray-800 p-5 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-xs">ငွေလွှဲရမည့် ဖုန်းနံပါတ်</span>
                <span className="text-bee-yellow text-xs font-bold">{paymentMethods.find(p => p.id === paymentMethod)?.name}</span>
            </div>
            <div className="flex items-center justify-between bg-black p-3 rounded-xl border border-gray-800 mb-2">
                <div>
                    <h3 className="text-lg font-mono font-bold text-white tracking-wider">{adminPhones[paymentMethod].phone}</h3>
                    <p className="text-xs text-gray-500">{adminPhones[paymentMethod].name}</p>
                </div>
                <button onClick={handleCopy} className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 text-bee-yellow active:scale-90 transition-transform">
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
            </div>
            <p className="text-[10px] text-red-400 flex items-center gap-1">
                <AlertCircle size={10} /> ငွေလွှဲပြီးပါက လုပ်ဆောင်မှုနံပါတ် (နောက်ဆုံးဂဏန်း ၆ လုံး) ကို အောက်တွင်ထည့်ပါ။
            </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleDeposit} className="space-y-4">
            <div className="space-y-2">
                <label className="text-xs text-gray-500 font-bold uppercase ml-1">ငွေပမာဏ (ကျပ်)</label>
                <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="အနည်းဆုံး ၁,၀၀၀ ကျပ်"
                    className="w-full bg-gray-900 border border-gray-800 p-4 rounded-2xl outline-none focus:border-bee-yellow text-white font-bold placeholder:font-normal"
                />
            </div>

            <div className="space-y-2">
                <label className="text-xs text-gray-500 font-bold uppercase ml-1">လုပ်ဆောင်မှုနံပါတ် (Transaction ID)</label>
                <div className="relative">
                    <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                        type="text" 
                        value={transId}
                        onChange={(e) => setTransId(e.target.value)}
                        placeholder="ဥပမာ - 738201 (နောက်ဆုံး ၆ လုံး)"
                        className="w-full bg-gray-900 border border-gray-800 pl-12 pr-4 p-4 rounded-2xl outline-none focus:border-bee-yellow text-white font-bold placeholder:font-normal"
                    />
                </div>
            </div>

            <button 
                disabled={loading}
                className="w-full bg-bee-yellow text-bee-black font-black py-4 rounded-2xl shadow-xl shadow-bee-yellow/20 active:scale-95 transition-all flex items-center justify-center gap-2 mt-4"
            >
                {loading ? "စစ်ဆေးနေသည်..." : <><Upload size={20}/> ငွေသွင်းမည်</>}
            </button>
        </form>

      </div>
    </div>
  );
};

export default DepositPage;