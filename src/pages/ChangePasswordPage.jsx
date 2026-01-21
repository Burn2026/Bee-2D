import React, { useState } from 'react';
import { auth } from '../firebase';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Save, Eye, EyeOff } from 'lucide-react';
import Swal from 'sweetalert2';

const ChangePasswordPage = () => {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // မျက်လုံးဖွင့်/ပိတ်
  const navigate = useNavigate();

  // Helper: Show Dialog
  const showDialog = (icon, title, text) => {
    Swal.fire({
      icon: icon,
      title: title,
      text: text,
      background: '#1f2937',
      color: '#fff',
      confirmButtonColor: '#FACC15',
      confirmButtonText: '<span style="color:black; font-weight:bold;">ကောင်းပြီ</span>',
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = formData;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
        return showDialog('warning', 'ဖြည့်စွက်ရန်လိုသည်', 'အကွက်အားလုံး ဖြည့်ပေးပါ။');
    }
    if (newPassword.length < 6) {
        return showDialog('warning', 'စကားဝှက် အားနည်းသည်', 'စကားဝှက်အသစ်သည် အနည်းဆုံး ၆ လုံး ရှိရပါမည်။');
    }
    if (newPassword !== confirmPassword) {
        return showDialog('error', 'မကိုက်ညီပါ', 'စကားဝှက်အသစ်နှင့် အတည်ပြုစကားဝှက် မတူညီပါ။');
    }
    if (currentPassword === newPassword) {
        return showDialog('warning', 'ထပ်နေသည်', 'စကားဝှက်အဟောင်းနှင့် အသစ် တူနေပါသည်။');
    }

    setLoading(true);
    const user = auth.currentUser;

    try {
      // ၁။ လက်ရှိစကားဝှက် မှန်/မမှန် စစ်ဆေးခြင်း (Re-authenticate)
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // ၂။ မှန်ကန်ပါက စကားဝှက်အသစ် ပြောင်းလဲခြင်း
      await updatePassword(user, newPassword);

      await Swal.fire({
        icon: 'success',
        title: 'အောင်မြင်ပါသည်',
        text: 'စကားဝှက် ပြောင်းလဲပြီးပါပြီ။',
        background: '#1f2937',
        color: '#fff',
        confirmButtonColor: '#FACC15',
        confirmButtonText: '<span style="color:black; font-weight:bold;">ကောင်းပြီ</span>',
      });

      navigate('/profile'); // Profile သို့ ပြန်ပို့မည်

    } catch (error) {
      console.error(error);
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        showDialog('error', 'မှားယွင်းနေသည်', 'လက်ရှိစကားဝှက် မှားယွင်းနေပါသည်။');
      } else if (error.code === 'auth/too-many-requests') {
        showDialog('error', 'ခေတ္တစောင့်ပါ', 'ကြိုးစားမှုများလွန်းနေပါသည်။ ခဏစောင့်ပြီးမှ ပြန်ကြိုးစားပါ။');
      } else {
        showDialog('error', 'Error', error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-bee-black text-white p-4 pb-24">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link to="/profile" className="p-2 bg-gray-800 rounded-full text-bee-yellow transition-colors hover:bg-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-xl font-bold">စကားဝှက် ပြောင်းမည်</h2>
      </div>

      <div className="max-w-md mx-auto w-full">
        <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-3xl shadow-xl">
            <div className="flex justify-center mb-6">
                <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center border border-bee-yellow/20 shadow-[0_0_15px_rgba(250,204,21,0.1)]">
                    <Lock size={32} className="text-bee-yellow" />
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                
                {/* Current Password */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">လက်ရှိ စကားဝှက်</label>
                    <div className="relative">
                        <input 
                            type={showPassword ? "text" : "password"}
                            name="currentPassword"
                            value={formData.currentPassword}
                            onChange={handleChange}
                            className="w-full bg-gray-900 border border-gray-700 p-4 rounded-2xl outline-none focus:border-bee-yellow transition-colors text-white font-bold tracking-widest"
                            placeholder="••••••"
                        />
                         <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-gray-500 hover:text-white">
                            {showPassword ? <EyeOff size={20}/> : <Eye size={20}/>}
                        </button>
                    </div>
                </div>

                <hr className="border-gray-800 my-2" />

                {/* New Password */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">စကားဝှက် အသစ်</label>
                    <input 
                        type="password" // အသစ်ကိုတော့ အမြဲဖျောက်ထားပါမယ်
                        name="newPassword"
                        value={formData.newPassword}
                        onChange={handleChange}
                        className="w-full bg-gray-900 border border-gray-700 p-4 rounded-2xl outline-none focus:border-bee-yellow transition-colors text-white font-bold tracking-widest"
                        placeholder="••••••"
                    />
                </div>

                {/* Confirm Password */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">အတည်ပြု စကားဝှက်</label>
                    <input 
                        type="password"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full bg-gray-900 border border-gray-700 p-4 rounded-2xl outline-none focus:border-bee-yellow transition-colors text-white font-bold tracking-widest"
                        placeholder="••••••"
                    />
                </div>

                <button 
                    disabled={loading}
                    className="w-full bg-bee-yellow text-bee-black font-black py-4 rounded-2xl shadow-xl shadow-bee-yellow/20 active:scale-95 transition-all flex items-center justify-center gap-2 mt-4"
                >
                    {loading ? "စစ်ဆေးနေသည်..." : <><Save size={20}/> ပြောင်းလဲမည်</>}
                </button>

            </form>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordPage;