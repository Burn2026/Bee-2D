import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Wallet, User, History, LogIn, PlayCircle, Bell, Loader } from 'lucide-react';
// Path ကို App.jsx အတိုင်း ချိန်ညှိထားပါသည်
import { useAuth } from './context/AuthContext'; 
import logoImg from './assets/logo.png';

const SplashScreen = () => {
  return (
    <div className="fixed inset-0 z-[100] bg-bee-black flex flex-col items-center justify-center">
      <div className="relative mb-8">
        <div className="w-24 h-24 rounded-full border-4 border-bee-yellow bg-gray-900 p-2 shadow-[0_0_30px_rgba(250,204,21,0.4)] animate-bounce">
           <img src={logoImg} alt="Loading" className="w-full h-full object-cover rounded-full" />
        </div>
      </div>
      <h1 className="text-3xl font-black text-white tracking-widest mb-2">BEE 2D</h1>
      <div className="flex items-center gap-2 text-bee-yellow">
        <Loader size={24} className="animate-spin" />
        <span className="font-bold text-sm">Loading System...</span>
      </div>
    </div>
  );
};

const Layout = ({ children }) => {
  const { user, userData, loading } = useAuth();
  const location = useLocation();
  const [isAppLoading, setIsAppLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsAppLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (isAppLoading || loading) return <SplashScreen />;

  const fullScreenRoutes = ['/service', '/login', '/register'];
  if (fullScreenRoutes.includes(location.pathname)) return <>{children}</>;

  const navItems = [
    { icon: Home, label: 'ပင်မ', path: '/' },
    { icon: Wallet, label: 'ပိုက်ဆံအိတ်', path: '/wallet' },
    // ★ isSpecial: true ဖြစ်တဲ့အတွက် label 'ထိုးမည်' ကို အဝိုင်းအောက်မှာ ပြပါမယ်
    { icon: PlayCircle, label: 'ထိုးမည်', path: '/bet', isSpecial: true },
    { icon: History, label: 'မှတ်တမ်း', path: '/history' },
    { icon: user ? User : LogIn, label: user ? 'အကောင့်' : 'ဝင်ရန်', path: user ? '/profile' : '/login' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-bee-black text-white font-sans flex">
      
      {/* 🟢 (1) DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex flex-col w-64 bg-gray-900 border-r border-gray-800 fixed h-full z-50">
        <div className="p-6 border-b border-gray-800 flex items-center gap-3">
           <div className="w-10 h-10 rounded-full border border-bee-yellow/50 overflow-hidden bg-black p-0.5">
             <img src={logoImg} alt="Bee 2D" className="w-full h-full object-cover rounded-full" />
           </div>
           <h1 className="text-2xl font-black text-white tracking-tighter">Bee 2D</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
           {navItems.map((item) => (
             <Link key={item.path} to={item.path} className={`flex items-center gap-4 p-4 rounded-xl transition-all ${isActive(item.path) ? 'bg-bee-yellow text-black font-bold' : 'text-gray-400 hover:bg-gray-800'}`}>
                <item.icon size={24} />
                <span>{item.label}</span>
             </Link>
           ))}
        </nav>
      </aside>

      {/* 🟢 (2) MAIN CONTENT AREA */}
      <main className="flex-1 w-full lg:ml-64 flex flex-col min-h-screen relative">
         
         {/* Desktop Header Only */}
         <header className="hidden lg:flex items-center justify-between h-16 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 px-8 sticky top-0 z-40">
            <h2 className="font-bold text-gray-400">Welcome back!</h2>
            <div className="flex items-center gap-4">
               <Link to="/notifications" className="bg-gray-800 p-2 rounded-full text-gray-400 hover:text-bee-yellow relative">
                  <Bell size={20} />
               </Link>
            </div>
         </header>

         <div className="flex-1 pb-24 w-full animate-in fade-in zoom-in duration-500"> 
            {children}
         </div>
      </main>

      {/* 🟢 (3) MOBILE BOTTOM NAV (ပြင်ဆင်ထားသောအပိုင်း) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
        <div className="bg-gray-900/95 backdrop-blur-md border-t border-gray-800 h-16">
            <div className="grid grid-cols-5 h-full items-end max-w-7xl mx-auto">
                {navItems.map((item) => {
                  const active = location.pathname === item.path;
                  
                  // ★ အလယ်က အဝိုင်း (Special Item) အတွက် ကုဒ် ★
                  if (item.isSpecial) {
                    return (
                        <div key={item.path} className="relative flex justify-center h-full z-10">
                            {/* အဝိုင်းခလုတ် */}
                            <Link 
                                to={item.path} 
                                className="w-14 h-14 bg-bee-yellow rounded-full flex items-center justify-center border-[4px] border-gray-900 -mt-6 shadow-lg transform active:scale-95 transition-all relative z-20"
                            >
                                <item.icon size={26} className="text-black ml-0.5" fill="black" />
                            </Link>
                            {/* ★ "ထိုးမည်" စာတန်း (ပြန်ထည့်ထားသည်) ★ */}
                            <span className="absolute bottom-2 text-[10px] font-bold text-bee-yellow tracking-wider">
                                {item.label}
                            </span>
                        </div>
                    );
                  }

                  // ကျန်တဲ့ ရိုးရိုး Icon များ
                  return (
                    <Link key={item.path} to={item.path} className={`flex flex-col items-center justify-center h-full pb-2 transition-colors ${active ? 'text-bee-yellow' : 'text-gray-500'}`}>
                      <item.icon size={22} strokeWidth={active ? 2.5 : 2} />
                      <span className="text-[10px] mt-1 font-medium">{item.label}</span>
                    </Link>
                  );
                })}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;