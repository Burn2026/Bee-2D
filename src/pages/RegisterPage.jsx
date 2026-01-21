import React, { useState } from 'react';
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp, runTransaction } from "firebase/firestore"; // runTransaction ထပ်ဖြည့်ထားသည်
import { auth, db } from '../firebase';
import { Link, useNavigate } from 'react-router-dom';
import { User, Phone, Lock, Eye, EyeOff, Loader, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  
  const [usernameStatus, setUsernameStatus] = useState('neutral');
  const [usernameMessage, setUsernameMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const finalValue = name === 'username' ? value.replace(/\s/g, '').toLowerCase() : value;
    
    setFormData({ ...formData, [name]: finalValue });
    setError('');

    if (name === 'username') {
        setUsernameStatus('neutral');
        setUsernameMessage('');
    }
  };

  const checkUsernameAvailability = async () => {
    const username = formData.username;
    if (username.length < 3) {
        setUsernameStatus('taken'); 
        setUsernameMessage('အနည်းဆုံး ၃ လုံး ရှိရပါမည်');
        return;
    }
    setUsernameStatus('checking'); 
    
    try {
        const docRef = doc(db, "usernames", username);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            setUsernameStatus('taken');
            setUsernameMessage('⛔ ဤအမည်ကို သူများယူထားပါသည်');
        } else {
            setUsernameStatus('available');
            setUsernameMessage('✅ ဤအမည်ကို အသုံးပြုနိုင်ပါသည်');
        }
    } catch (err) {
        console.error("Check failed:", err);
        setUsernameStatus('error'); 
        setUsernameMessage('စစ်ဆေး၍မရပါ (Internet/Rules Error)');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const { username, phone, password, confirmPassword } = formData;

    if (password !== confirmPassword) return setError("စကားဝှက်များ မကိုက်ညီပါ။");
    if (password.length < 6) return setError("စကားဝှက်သည် အနည်းဆုံး ၆ လုံး ရှိရမည်။");
    if (phone.length < 7) return setError("ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပါ။");
    
    if (usernameStatus === 'neutral' || usernameStatus === 'error') {
         await checkUsernameAvailability();
         if (usernameStatus === 'taken') return;
    }
    if (usernameStatus === 'taken') return setError("အသုံးပြုသူအမည် ပြောင်းလဲပေးပါ။");

    setLoading(true);

    try {
      // ၁။ Auth User အရင်ဆောက်မည်
      const fakeEmail = `${phone}@bee2d.com`;
      const userCredential = await createUserWithEmailAndPassword(auth, fakeEmail, password);
      const user = userCredential.user;

      // ၂။ Transaction သုံးပြီး ID ထုတ်ခြင်း နှင့် Data သိမ်းခြင်း (Atomic Operation)
      await runTransaction(db, async (transaction) => {
          
          // (A) Username ထပ်မထပ် နောက်ဆုံးတစ်ခေါက် ထပ်စစ် (Double Check inside transaction)
          const usernameRef = doc(db, "usernames", username);
          const usernameSnap = await transaction.get(usernameRef);
          if (usernameSnap.exists()) {
            throw "UsernameAlreadyTaken";
          }

          // (B) Member ID အတွက် Counter ကို ဖတ်မည်
          const counterRef = doc(db, "counters", "memberCounter");
          const counterSnap = await transaction.get(counterRef);

          let newCount = 1;
          if (counterSnap.exists()) {
              newCount = counterSnap.data().count + 1;
          }

          // (C) ID Format လုပ်မည် (ဥပမာ: #BEE_2D0001)
          const formattedMemberId = `#BEE_2D${String(newCount).padStart(4, '0')}`;

          // (D) User Data သိမ်းမည်
          const userRef = doc(db, "users", user.uid);
          transaction.set(userRef, {
            username: username,
            phone: phone,
            balance: 0,
            memberId: formattedMemberId, // ★ ID အသစ်ထည့်လိုက်ပြီ
            createdAt: serverTimestamp()
          });

          // (E) Username Lock ချမည်
          transaction.set(usernameRef, {
            uid: user.uid,
            createdAt: serverTimestamp()
          });

          // (F) Counter ကို တိုးပြီး ပြန်သိမ်းမည်
          transaction.set(counterRef, { count: newCount }, { merge: true });
      });

      await Swal.fire({
        icon: 'success',
        title: 'အောင်မြင်ပါသည်',
        text: 'အကောင့်ဖွင့်ခြင်း အောင်မြင်ပါသည်။',
        background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15',
        timer: 1500
      });
      navigate('/');

    } catch (err) {
      console.error(err);
      if (err === "UsernameAlreadyTaken") {
         setError("ဤအသုံးပြုသူအမည်ကို အခြားသူယူသွားပါပြီ။");
      } else if (err.code === 'auth/email-already-in-use') {
         setError("ဤဖုန်းနံပါတ်ဖြင့် အကောင့်ရှိပြီးသား ဖြစ်ပါသည်။");
      } else {
         setError("အကောင့်ဖွင့်မရပါ: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-bee-black">
      <div className="w-full max-w-md bg-gray-900 p-8 rounded-[2rem] border border-bee-yellow/10 shadow-2xl">
        <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-bee-yellow">အကောင့်သစ်ဖွင့်ရန်</h2>
        </div>
        
        {error && <p className="bg-red-500/10 text-red-500 p-3 rounded-xl mb-4 text-xs text-center border border-red-500/20">{error}</p>}
        
        <form onSubmit={handleRegister} className="space-y-5">
          <div className="space-y-2">
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input 
                  name="username"
                  type="text" 
                  placeholder="အသုံးပြုသူအမည် (English)"
                  className={`w-full pl-12 pr-10 py-4 bg-black border rounded-2xl text-white outline-none transition-all ${
                      usernameStatus === 'taken' ? 'border-red-500 text-red-500' :
                      usernameStatus === 'available' ? 'border-green-500 text-green-500' :
                      'border-gray-800 focus:border-bee-yellow'
                  }`}
                  value={formData.username}
                  onChange={handleInputChange}
                  onBlur={checkUsernameAvailability}
                  required 
                />
                
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {usernameStatus === 'checking' && <Loader size={18} className="animate-spin text-bee-yellow"/>}
                    {usernameStatus === 'available' && <CheckCircle size={18} className="text-green-500"/>}
                    {usernameStatus === 'taken' && <XCircle size={18} className="text-red-500"/>}
                    {usernameStatus === 'error' && <AlertCircle size={18} className="text-yellow-500"/>}
                </div>
              </div>
              
              {usernameMessage && (
                  <div className={`text-[11px] font-bold ml-3 flex items-center gap-1 ${
                      usernameStatus === 'taken' ? 'text-red-500' : 
                      usernameStatus === 'available' ? 'text-green-400' : 
                      'text-yellow-500'
                  }`}>
                      {usernameMessage}
                  </div>
              )}
          </div>

          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input name="phone" type="tel" placeholder="ဖုန်းနံပါတ်" className="w-full pl-12 pr-4 py-4 bg-black border border-gray-800 rounded-2xl text-white focus:border-bee-yellow outline-none" onChange={handleInputChange} required />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input name="password" type={showPassword ? "text" : "password"} placeholder="စကားဝှက်" className="w-full pl-12 pr-12 py-4 bg-black border border-gray-800 rounded-2xl text-white focus:border-bee-yellow outline-none" onChange={handleInputChange} required />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input name="confirmPassword" type={showPassword ? "text" : "password"} placeholder="စကားဝှက်ကိုအတည်ပြုခြင်း" className="w-full pl-12 pr-4 py-4 bg-black border border-gray-800 rounded-2xl text-white focus:border-bee-yellow outline-none" onChange={handleInputChange} required />
          </div>

          <button disabled={loading} className="w-full bg-bee-yellow text-bee-black font-black py-4 rounded-2xl hover:bg-yellow-400 transition-all mt-4 flex items-center justify-center gap-2">
            {loading ? <><Loader size={20} className="animate-spin" /> လုပ်ဆောင်နေသည်...</> : "အကောင့်ဖွင့်မည်"}
          </button>
        </form>
        
        <p className="mt-8 text-center text-gray-500 text-sm">အကောင့်ရှိပြီးသားလား? <Link to="/login" className="text-bee-yellow font-bold hover:underline">ဝင်ရန်</Link></p>
      </div>
    </div>
  );
};

export default RegisterPage;