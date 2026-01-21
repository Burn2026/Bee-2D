import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { 
  Wifi, WifiOff, Clock, Sun, Moon, BarChart3, 
  Calendar, AlertTriangle, CheckCircle, Bell
} from 'lucide-react';
import logoImg from '../assets/logo.png';

// ★ သတိပြုရန်: ဒီဖိုင်ထဲမှာ Layout ကို Import မလုပ်ရပါ၊ <Layout> နဲ့ မအုပ်ရပါ။

const HomePage = () => {
  const { userData, user } = useAuth();
  
  // --- 2D Data States ---
  const [liveData, setLiveData] = useState({
    set: '0.00', value: '0.00', twod: '--', 
    time: 'Loading...', date: '', status: 'Waiting', isConfirmed: false 
  });
  const [historyResults, setHistoryResults] = useState([]);
  const [apiStatus, setApiStatus] = useState(true);
  const [ping, setPing] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const today = new Date();
  const dayOfWeek = today.getDay(); 
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const API_URL = 'https://api.thaistock2d.com/live'; 

  // --- Notification Listener ---
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "notifications"), where("read", "==", false));
    const unsubscribe = onSnapshot(q, (snapshot) => setUnreadCount(snapshot.size), (e) => console.log(e));
    return () => unsubscribe();
  }, [user]);

  // --- Fetch Data Logic ---
  const fetch2DData = async () => {
    const startTime = Date.now();
    try {
      const response = await fetch(API_URL);
      setPing(Date.now() - startTime);
      if (!response.ok) throw new Error('Error');
      const data = await response.json();
      setApiStatus(true);
      
      const apiTimeFull = data.live?.time || ''; 
      const timeOnly = apiTimeFull.split(' ')[1] || ''; 
      const results = data.result || [];
      const morningClose = results.find(r => r.open_time === "12:01:00");
      const eveningClose = results.find(r => r.open_time === "16:30:00");

      let isConfirmed = false;
      if (morningClose?.twod !== '--' && timeOnly >= "12:01:00" && timeOnly < "14:00:00" && data.live?.twod === morningClose.twod) isConfirmed = true;
      if (eveningClose?.twod !== '--' && timeOnly >= "16:30:00" && data.live?.twod === eveningClose.twod) isConfirmed = true;

      setLiveData({
        set: data.live?.set || '0.00', value: data.live?.value || '0.00',
        twod: data.live?.twod || '--', time: apiTimeFull, date: data.live?.date,
        status: isWeekend ? 'Closed' : 'Live', isConfirmed
      });

      const morningRes = results.find(r => r.open_time === "12:01:00") || results.find(r => r.open_time === "11:00:00");
      const eveningRes = results.find(r => r.open_time === "16:30:00") || results.find(r => r.open_time === "15:00:00");

      setHistoryResults([
        { session: 'morning', time: '12:01 PM', date: formatDate(morningRes?.stock_date), result: morningRes?.twod !== '--' ? morningRes?.twod : '--', isClosed: morningClose?.twod !== '--' },
        { session: 'evening', time: '04:30 PM', date: formatDate(eveningRes?.stock_date), result: eveningRes?.twod !== '--' ? eveningRes?.twod : '--', isClosed: eveningClose?.twod !== '--' }
      ]);
    } catch { setApiStatus(false); setPing(999); }
  };

  const formatDate = (d) => d ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(d)) : '';

  useEffect(() => { fetch2DData(); const i = setInterval(fetch2DData, 5000); return () => clearInterval(i); }, []);

  // ★ ဒီ Page မှာ Navbar (Bottom Bar) ကုဒ်တွေ လုံးဝ မပါရတော့ပါ ★
  // ★ "Bee 2D" Header အဝါရောင် ကုဒ်တွေ လုံးဝ မပါရတော့ပါ ★

  return (
    <div className="flex flex-col text-white pb-6 safe-area-top">
      <div className="w-full max-w-7xl mx-auto">
        
        {/* --- ★ HEADER အသစ် (Member ID Bar) ★ --- */}
        {/* ဒီ Header က User ID နဲ့ Ping ကိုပြတဲ့ Header ပါ။ အပေါ်ဆုံးမှာ ကပ်နေပါလိမ့်မယ် */}
        <div className="p-4 sticky top-0 z-30 lg:static">
            <div className="flex items-center justify-between bg-gray-900 border border-gray-800 p-3 rounded-2xl shadow-lg relative overflow-hidden">
                {/* Background Glow */}
                <div className="absolute top-0 right-0 w-20 h-20 bg-bee-yellow/10 blur-3xl rounded-full pointer-events-none"></div>

                {/* Left Side: User Profile & ID */}
                <div className="flex items-center gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-bee-yellow to-yellow-600 shadow-lg shadow-bee-yellow/20">
                         <img 
                            src={userData?.photoURL || logoImg} 
                            alt="User" 
                            className="w-full h-full object-cover rounded-full bg-black" 
                            onError={(e) => e.target.style.display = 'none'} 
                         />
                    </div>
                    
                    <div className="flex flex-col justify-center">
                        <span className="text-[9px] text-gray-500 font-bold tracking-widest uppercase mb-0.5">Member ID</span>
                        <div className="flex items-center gap-2">
                            <h2 className="text-white font-bold text-base tracking-wide font-mono leading-none">
                                {userData?.memberId || 'GUEST'}
                            </h2>
                            {/* Ping Badge */}
                            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded border ${apiStatus ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${apiStatus ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                                <span className={`text-[8px] font-mono font-bold ${apiStatus ? 'text-green-500' : 'text-red-500'}`}>
                                    {apiStatus ? `${ping}ms` : 'OFF'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side: Notification Bell */}
                <Link to="/notifications" className="relative p-2.5 bg-gray-800 hover:bg-gray-700 rounded-xl border border-gray-700 transition-all active:scale-95 group z-10">
                    <Bell size={20} className="text-gray-400 group-hover:text-bee-yellow transition-colors" />
                    {unreadCount > 0 && (
                        <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border border-gray-800 animate-pulse"></span>
                    )}
                </Link>
            </div>
        </div>
        
        {/* --- Main Content (2D Body) --- */}
        <div className="p-4 pt-2 flex flex-col gap-6">
            {/* Live 2D Card */}
            <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-[2.5rem] p-1 border border-gray-700 shadow-2xl relative overflow-hidden min-h-[400px]">
                <div className="bg-bee-black/60 backdrop-blur-md rounded-[2.3rem] p-6 text-center h-full flex flex-col justify-center items-center relative z-10">
                    
                    {/* Status Badge */}
                    <div className="mb-8">
                        {isWeekend ? (
                            <span className="bg-red-500/10 text-red-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-red-500/20 flex items-center gap-2">
                                <AlertTriangle size={12}/> Closed
                            </span>
                        ) : (
                            <span className="bg-green-500/10 text-green-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-green-500/20 flex items-center gap-2 animate-pulse">
                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Live Market
                            </span>
                        )}
                    </div>

                    {/* Big Number */}
                    <h1 className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-bee-yellow to-yellow-700 drop-shadow-2xl mb-8">
                        {liveData.twod}
                    </h1>

                    {/* Set/Value Grid */}
                    <div className="grid grid-cols-2 gap-4 w-full max-w-xs mb-6">
                        <div className="bg-gray-800/50 p-3 rounded-2xl border border-gray-700/50">
                            <p className="text-[9px] text-gray-500 font-bold uppercase">Set Index</p>
                            <p className="text-xl font-bold text-green-400 font-mono">{liveData.set}</p>
                        </div>
                        <div className="bg-gray-800/50 p-3 rounded-2xl border border-gray-700/50">
                            <p className="text-[9px] text-gray-500 font-bold uppercase">Value</p>
                            <p className="text-xl font-bold text-blue-400 font-mono">{liveData.value}</p>
                        </div>
                    </div>
                    
                    <p className="text-[10px] text-gray-500 flex items-center gap-1.5">
                        {liveData.isConfirmed ? <CheckCircle size={12} className="text-green-500"/> : <Clock size={12}/>}
                        Updated: {liveData.time}
                    </p>
                </div>
            </div>

            {/* History List */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 px-2">
                    <BarChart3 size={18} className="text-bee-yellow"/>
                    <h3 className="font-bold text-gray-300 text-sm">ဒီကနေ့ မှတ်တမ်းများ</h3>
                </div>
                {historyResults.map((item, index) => (
                    <div key={index} className="bg-gray-900 border border-gray-800 p-4 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${item.session === 'morning' ? 'bg-orange-500/10 border-orange-500/20 text-orange-500' : 'bg-purple-500/10 border-purple-500/20 text-purple-500'}`}>
                                {item.session === 'morning' ? <Sun size={18} /> : <Moon size={18} />}
                            </div>
                            <div>
                                <p className="font-bold text-sm text-gray-200">{item.session === 'morning' ? 'မနက်ပိုင်း' : 'ညနေပိုင်း'}</p>
                                <p className="text-[10px] text-gray-500 flex items-center gap-2 mt-0.5">
                                    <span><Calendar size={10} className="inline mr-1"/>{item.date}</span>
                                    <span><Clock size={10} className="inline mr-1"/>{item.time}</span>
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className={`text-2xl font-black tabular-nums ${item.isClosed ? 'text-bee-yellow' : 'text-gray-700'}`}>{item.result}</span>
                            {item.isClosed && <p className="text-[8px] text-green-500 font-bold uppercase">Confirmed</p>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;