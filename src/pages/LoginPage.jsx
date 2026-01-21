import React, { useState } from 'react';
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from '../firebase';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, Lock, Eye, EyeOff } from 'lucide-react';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    phone: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const { phone, password } = formData;

    try {
      // Register တုန်းကအတိုင်း Firebase Auth အတွက် Fake Email ပြန်ပြောင်းခြင်း
      const fakeEmail = `${phone}@bee2d.com`;
      await signInWithEmailAndPassword(auth, fakeEmail, password);
      navigate('/'); 
    } catch (err) {
      setError("ဖုန်းနံပါတ် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်။");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-bee-black">
      <div className="w-full max-w-md bg-gray-900 p-8 rounded-[2rem] border border-bee-yellow/10 shadow-2xl">
        <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-bee-yellow uppercase tracking-tighter">BEE 2D LOGIN</h2>
            <p className="text-gray-500 text-xs mt-2 uppercase tracking-widest">Welcome back, member</p>
        </div>
        
        {error && <p className="bg-red-500/10 text-red-500 p-4 rounded-xl mb-6 text-sm text-center border border-red-500/20">{error}</p>}
        
        <form onSubmit={handleLogin} className="space-y-5">
          {/* ဖုန်းနံပါတ် */}
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              name="phone"
              type="tel" 
              placeholder="ဖုန်းနံပါတ်"
              className="w-full pl-12 pr-4 py-4 bg-black border border-gray-800 rounded-2xl text-white focus:border-bee-yellow outline-none transition-all"
              onChange={handleInputChange}
              required 
            />
          </div>

          {/* စကားဝှက် */}
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="စကားဝှက်"
              className="w-full pl-12 pr-12 py-4 bg-black border border-gray-800 rounded-2xl text-white focus:border-bee-yellow outline-none transition-all"
              onChange={handleInputChange}
              required 
            />
            <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
            >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button className="w-full bg-bee-yellow text-bee-black font-black py-4 rounded-2xl hover:bg-yellow-400 transition-all shadow-lg shadow-bee-yellow/10 active:scale-[0.98] mt-4">
            အကောင့်ဝင်မည်
          </button>
        </form>
        
        <p className="mt-8 text-center text-gray-500 text-sm">
          အကောင့်မရှိသေးဘူးလား? <Link to="/register" className="text-bee-yellow font-bold hover:underline">အသစ်ဖွင့်ရန်</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;