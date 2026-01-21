import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, updateDoc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Save, Edit3, Clock, CheckCircle, XCircle, Loader, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2';

const ChangeNamePage = () => {
  const { user, userData } = useAuth();
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Status Logic
  const [status, setStatus] = useState('neutral'); 
  const [msg, setMsg] = useState('');

  const [daysRemaining, setDaysRemaining] = useState(0);
  const [canChange, setCanChange] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (userData?.username) setNewName(userData.username);
    
    // ၁၅ ရက် Cooldown စစ်ဆေးခြင်း
    if (userData?.lastUsernameChange) {
      const diffTime = Math.abs(new Date() - userData.lastUsernameChange.toDate());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      if (diffDays < 15) {
        setCanChange(false);
        setDaysRemaining(15 - diffDays);
      }
    }
  }, [userData]);

  // Username စစ်ဆေးခြင်း Function
  const checkAvailability = async (val) => {
    // လက်ရှိနာမည်နဲ့တူနေရင် ဘာမှမလုပ်ဘူး
    if (val === userData.username) {
        setStatus('neutral'); setMsg(''); return;
    }
    
    // Space ဖြတ်ပြီး အသေးပြောင်းမယ်
    const cleanName = val.replace(/\s/g, '').toLowerCase(); 
    if (cleanName.length < 3) {
        setStatus('taken'); setMsg('အနည်းဆုံး ၃ လုံး ရှိရပါမည်'); return;
    }

    setStatus('checking');
    try {
        const docRef = doc(db, "usernames", cleanName);
        const snap = await getDoc(docRef);

        if (snap.exists()) {
            // ★ အရေးကြီးသော အပိုင်း ★
            // နာမည်ရှိနေပေမယ့် ပိုင်ရှင်က ကိုယ်တိုင်ဖြစ်နေရင် (မိမိနာမည်ဟောင်းပြန်ယူချင်ရင်) ခွင့်ပြုမယ်
            if (snap.data().uid === user.uid) {
                setStatus('available');
                setMsg('✅ သင်၏ နာမည်ဟောင်း ဖြစ်သဖြင့် ပြန်ယူနိုင်ပါသည်');
            } else {
                // တခြားသူပိုင်ရင် လုံးဝပေးမသုံးဘူး
                setStatus('taken');
                setMsg('⛔ ဤအမည်ကို သူများယူထားပါသည် (သို့) သမိုင်းကြောင်းရှိသည်');
            }
        } else {
            setStatus('available');
            setMsg('✅ ဤအသုံးပြုသူအမည်ကို အသုံးပြုနိုင်ပါသည်');
        }
    } catch (e) {
        console.error(e);
        setStatus('error'); setMsg('Error checking username');
    }
  };

  const handleUpdateName = async (e) => {
    e.preventDefault();
    if (!canChange || status === 'taken') return;
    if (newName === userData.username) return;

    const finalName = newName.replace(/\s/g, '').toLowerCase();

    setLoading(true);
    try {
      // ၁။ နောက်ဆုံးအကြိမ် ထပ်စစ်မယ်
      const docRef = doc(db, "usernames", finalName);
      const snap = await getDoc(docRef);
      
      // ရှိပြီးသားဖြစ်နေပြီး ကိုယ်ပိုင်မဟုတ်ရင် Error ပြမယ်
      if (snap.exists() && snap.data().uid !== user.uid) {
        setStatus('taken'); setMsg('⛔ ဤအမည်ကို သူများယူထားပါသည်');
        setLoading(false);
        return;
      }

      // ၂။ အကယ်၍ ကိုယ့်နာမည်လက်ရှိ (Old Name) က Usernames ထဲမှာမရှိသေးရင် အရင်ထည့်မယ် (History ကျန်အောင်လို့ပါ)
      // (အကောင့်အဟောင်းများအတွက် ကာကွယ်မှု)
      const oldNameRef = doc(db, "usernames", userData.username);
      const oldNameSnap = await getDoc(oldNameRef);
      if (!oldNameSnap.exists()) {
         await setDoc(oldNameRef, { uid: user.uid, createdAt: userData.createdAt || serverTimestamp() });
      }

      // ၃။ နာမည်အသစ်ကို Usernames ထဲထည့်မယ် (Lock ချလိုက်ပြီ)
      await setDoc(docRef, { 
          uid: user.uid, 
          createdAt: serverTimestamp() 
      });

      // ၄။ User Profile မှာ နာမည်ပြောင်းမယ်
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, { 
          username: finalName, 
          lastUsernameChange: serverTimestamp() 
      });

      // ★ မှတ်ချက် - နာမည်အဟောင်း (Old Name) ကို လုံးဝ Delete မလုပ်ပါဘူး။
      // ဒါကြောင့် နာမည်အဟောင်းက Database ထဲမှာ ကျန်နေပြီး သူများယူလို့မရတော့ပါဘူး။

      await Swal.fire({ 
          icon: 'success', 
          title: 'အောင်မြင်ပါသည်', 
          text: 'အမည် ပြောင်းလဲခြင်း အောင်မြင်ပါသည်။', 
          background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15' 
      });
      navigate('/profile'); 

    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-bee-black text-white p-4 pb-24">
      <div className="flex items-center gap-4 mb-8">
        <Link to="/profile" className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700"><ArrowLeft size={20} /></Link>
        <h2 className="text-xl font-bold">အမည် ပြောင်းမည်</h2>
      </div>

      <div className="max-w-md mx-auto w-full">
        <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-3xl shadow-xl">
            
            {!canChange && (
                <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl mb-6 flex items-start gap-3">
                    <Clock className="text-red-500 shrink-0" size={20} />
                    <div>
                        <h3 className="text-red-500 font-bold text-sm">စောင့်ဆိုင်းရန်လိုသည်</h3>
                        <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                            နောက်ထပ် <span className="text-white font-bold">{daysRemaining} ရက်</span> ပြီးမှ ပြန်လည်ပြောင်းလဲနိုင်ပါမည်။
                        </p>
                    </div>
                </div>
            )}

            <div className="flex justify-center mb-6">
                <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center border border-bee-yellow/20">
                    <Edit3 size={32} className="text-bee-yellow" />
                </div>
            </div>

            <form onSubmit={handleUpdateName} className="space-y-5">
                <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">အမည် အသစ်</label>
                    <div className="relative">
                        <div className="absolute left-4 top-4 text-gray-500"><User size={20} /></div>
                        <input 
                            type="text"
                            value={newName}
                            onChange={(e) => {
                                setNewName(e.target.value);
                                setStatus('neutral'); setMsg('');
                            }}
                            onBlur={() => checkAvailability(newName)} 
                            disabled={!canChange}
                            className={`w-full bg-gray-900 border pl-12 pr-10 p-4 rounded-2xl outline-none font-bold transition-colors ${
                                status === 'taken' ? 'border-red-500 text-red-500' :
                                status === 'available' ? 'border-green-500 text-green-500' :
                                'border-gray-700 focus:border-bee-yellow text-white'
                            }`}
                            placeholder="သင့်အမည် ရိုက်ထည့်ပါ"
                        />
                        <div className="absolute right-4 top-4">
                            {status === 'checking' && <Loader size={20} className="animate-spin text-bee-yellow"/>}
                            {status === 'available' && <CheckCircle size={20} className="text-green-500"/>}
                            {status === 'taken' && <XCircle size={20} className="text-red-500"/>}
                            {status === 'error' && <AlertCircle size={20} className="text-yellow-500"/>}
                        </div>
                    </div>
                    {/* Status Message */}
                    {msg && <p className={`text-[10px] ml-1 font-bold ${status === 'taken' ? 'text-red-500' : 'text-green-500'}`}>{msg}</p>}
                </div>

                <button 
                    disabled={loading || !canChange || status === 'taken'}
                    className={`w-full font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 mt-4 ${
                        canChange && status !== 'taken'
                        ? 'bg-bee-yellow text-bee-black shadow-bee-yellow/20 active:scale-95 hover:bg-yellow-400' 
                        : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    }`}
                >
                    {loading ? "စစ်ဆေးနေသည်..." : <><Save size={20}/> သိမ်းဆည်းမည်</>}
                </button>
            </form>
        </div>
      </div>
    </div>
  );
};

export default ChangeNamePage;