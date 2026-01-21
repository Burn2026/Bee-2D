import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, auth } from '../firebase';
import { collection, doc, serverTimestamp, runTransaction } from "firebase/firestore"; // runTransaction ထပ်ဖြည့်ထားသည်
import { EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Wallet, Phone, Check, User, Lock, Eye, EyeOff, Loader } from 'lucide-react';
import Swal from 'sweetalert2';

// ဓာတ်ပုံများကို Import လုပ်ပါ
import kpayImg from '../assets/kpay.png';
import waveImg from '../assets/wavepay.png';
import ayaImg from '../assets/ayapay.png';

const WithdrawPage = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  
  // States
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('kpay');
  const [phone, setPhone] = useState('');
  const [accountName, setAccountName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Payment Methods Data
  const paymentMethods = [
    { id: 'kpay', name: 'KBZ Pay', img: kpayImg },
    { id: 'wave', name: 'Wave Pay', img: waveImg },
    { id: 'aya', name: 'AYA Pay', img: ayaImg },
  ];

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const withdrawAmount = parseInt(amount);

    // Validation
    if (!withdrawAmount || withdrawAmount < 1000) {
        return Swal.fire({ icon: 'warning', text: 'အနည်းဆုံး ၁,၀၀၀ ကျပ် ထုတ်ရပါမည်။', confirmButtonColor: '#FACC15' });
    }
    // Frontend မှာ Balance စစ်ပေမယ့် Transaction ထဲမှာ ထပ်စစ်ပါမယ်
    if (withdrawAmount > userData.balance) {
        return Swal.fire({ icon: 'error', text: 'လက်ကျန်ငွေ မလုံလောက်ပါ။', confirmButtonColor: '#FACC15' });
    }
    if (phone.length < 9) {
        return Swal.fire({ icon: 'warning', text: 'ဖုန်းနံပါတ် မှန်ကန်စွာထည့်ပါ။', confirmButtonColor: '#FACC15' });
    }
    if (!accountName.trim()) {
        return Swal.fire({ icon: 'warning', text: 'အကောင့်ပိုင်ရှင်အမည် ထည့်ပေးပါ။', confirmButtonColor: '#FACC15' });
    }
    if (!password) {
        return Swal.fire({ icon: 'warning', text: 'လုံခြုံရေးစကားဝှက် ထည့်ပေးပါ။', confirmButtonColor: '#FACC15' });
    }

    setLoading(true);

    try {
      // ၁။ စကားဝှက် အရင်စစ်ဆေးခြင်း
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // ၂။ Transaction ဖြင့် ငွေဖြတ်ခြင်း + Request တင်ခြင်း (တပြိုင်နက်လုပ်မည်)
      await runTransaction(db, async (transaction) => {
          
          // (A) User ၏ လက်ရှိ Balance ကို Database မှ တိုက်ရိုက်လှမ်းဖတ်မည် (တိကျအောင်)
          const userRef = doc(db, "users", user.uid);
          const userSnap = await transaction.get(userRef);

          if (!userSnap.exists()) {
              throw "UserNotFound";
          }

          const currentBalance = userSnap.data().balance;
          const newBalance = currentBalance - withdrawAmount;

          // (B) Balance လုံလောက်မှု ရှိမရှိ Database အဆင့်ထပ်စစ်မည်
          if (newBalance < 0) {
              throw "InsufficientFunds";
          }

          // (C) Withdrawal Request အသစ်ဖန်တီးမည်
          const newWithdrawRef = doc(collection(db, "withdrawals"));
          transaction.set(newWithdrawRef, {
            userId: user.uid,
            username: userData.username,
            amount: withdrawAmount,
            method: paymentMethod,
            phone: phone,
            accountName: accountName,
            status: 'pending', // စောင့်ဆိုင်းဆဲ အခြေအနေ
            createdAt: serverTimestamp()
          });

          // (D) User ၏ Balance ကို ချက်ချင်း နှုတ်ယူမည် ★★★
          transaction.update(userRef, { 
              balance: newBalance 
          });
      });

      await Swal.fire({
        icon: 'success',
        title: 'အောင်မြင်ပါသည်',
        text: 'ငွေထုတ်ယူမှု တင်ပြပြီးပါပြီ။ သင့်အကောင့်မှ ငွေပမာဏကို နှုတ်ယူထားပါသည်။',
        background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15'
      });
      navigate('/wallet');

    } catch (error) {
      console.error(error);
      if (error === "InsufficientFunds") {
        Swal.fire({ icon: 'error', text: 'လက်ကျန်ငွေ မလုံလောက်ပါ။', confirmButtonColor: '#FACC15' });
      } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        Swal.fire({ icon: 'error', title: 'စကားဝှက်မှားယွင်းနေပါသည်', text: 'ကျေးဇူးပြု၍ စကားဝှက်အမှန်ကို ထည့်သွင်းပါ။', background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15' });
      } else {
        Swal.fire({ icon: 'error', text: 'Error: ' + error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bee-black text-white p-4 pb-24">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/wallet" className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-xl font-bold">ငွေထုတ်မည်</h2>
      </div>

      <div className="max-w-md mx-auto space-y-6">
        
        {/* Balance Show */}
        <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-5 rounded-2xl border border-gray-700 flex justify-between items-center">
            <div>
                <span className="text-xs text-gray-400 font-bold uppercase">လက်ကျန်ငွေ</span>
                <h3 className="text-2xl font-black text-bee-yellow">{userData?.balance?.toLocaleString() || 0} Ks</h3>
            </div>
            <div className="p-3 bg-bee-yellow/10 rounded-full text-bee-yellow">
                <Wallet size={24} />
            </div>
        </div>

        {/* Step 1: Payment Method Selection */}
        <div>
            <label className="text-xs text-gray-500 font-bold uppercase mb-3 block ml-1">ငွေလက်ခံမည့် နည်းလမ်း</label>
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

        {/* Step 2: Input Form */}
        <form onSubmit={handleWithdraw} className="space-y-4">
            
            {/* Amount */}
            <div className="space-y-2">
                <label className="text-xs text-gray-500 font-bold uppercase ml-1">ထုတ်ယူမည့် ပမာဏ</label>
                <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="အနည်းဆုံး ၁,၀၀၀ ကျပ်"
                    className="w-full bg-gray-900 border border-gray-800 p-4 rounded-2xl outline-none focus:border-bee-yellow text-white font-bold"
                />
            </div>

            {/* Account Info Group */}
            <div className="space-y-4 pt-2 border-t border-gray-800">
                <div className="space-y-2">
                    <label className="text-xs text-gray-500 font-bold uppercase ml-1">အကောင့်ပိုင်ရှင် အမည်</label>
                    <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                        <input 
                            type="text" 
                            value={accountName}
                            onChange={(e) => setAccountName(e.target.value)}
                            placeholder="ဥပမာ - U Mya"
                            className="w-full bg-gray-900 border border-gray-800 pl-12 pr-4 p-4 rounded-2xl outline-none focus:border-bee-yellow text-white font-bold"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-xs text-gray-500 font-bold uppercase ml-1">လက်ခံမည့် ဖုန်းနံပါတ်</label>
                    <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                        <input 
                            type="tel" 
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="09xxxxxxxxx"
                            className="w-full bg-gray-900 border border-gray-800 pl-12 pr-4 p-4 rounded-2xl outline-none focus:border-bee-yellow text-white font-bold"
                        />
                    </div>
                </div>
            </div>

            {/* Password Verification */}
            <div className="space-y-2 pt-2">
                <label className="text-xs text-bee-yellow font-bold uppercase ml-1 flex items-center gap-1">
                    <Lock size={12}/> လုံခြုံရေး စကားဝှက်
                </label>
                <div className="relative">
                    <input 
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="အကောင့်စကားဝှက် ထည့်ပါ"
                        className="w-full bg-gray-900 border border-gray-700 pl-4 pr-12 p-4 rounded-2xl outline-none focus:border-bee-yellow text-white font-bold placeholder:font-normal transition-colors"
                    />
                    <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>
                <p className="text-[10px] text-gray-500 ml-1">
                    * ငွေထုတ်ယူမှု လုံခြုံစေရန် စကားဝှက်ဖြင့် အတည်ပြုရန်လိုပါသည်။
                </p>
            </div>

            <button 
                disabled={loading}
                className="w-full bg-bee-yellow text-bee-black font-black py-4 rounded-2xl shadow-xl shadow-bee-yellow/20 active:scale-95 transition-all flex items-center justify-center gap-2 mt-4"
            >
                {loading ? (
                    <><Loader size={20} className="animate-spin" /> စစ်ဆေးနေသည်...</>
                ) : (
                    <><Download size={20}/> ငွေထုတ်မည်</>
                )}
            </button>
        </form>

      </div>
    </div>
  );
};

export default WithdrawPage;