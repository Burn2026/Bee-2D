import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './Layout';

// ★ (၁) Firebase နှင့် Capacitor Plugin များ Import လုပ်ခြင်း
import { App as CapacitorApp } from '@capacitor/app';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase'; 

// ★ (၂) Back Button Handler Component ကို Import လုပ်ခြင်း
// (ဒီ Component ဖိုင်ကို src/components/BackButtonHandler.jsx တွင် ဆောက်ထားရမည်)
import BackButtonHandler from './components/BackButtonHandler';

// Pages
import HomePage from './pages/HomePage';
import BettingPage from './pages/BettingPage';
import WalletPage from './pages/WalletPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DepositPage from './pages/DepositPage';
import WithdrawPage from './pages/WithdrawPage';
import HistoryPage from './pages/HistoryPage';
import WalletHistoryPage from './pages/WalletHistoryPage';
import ProfilePage from './pages/ProfilePage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import CustomerServicePage from './pages/CustomerServicePage';
import ChangeNamePage from './pages/ChangeNamePage';
import NotificationsPage from './pages/NotificationsPage';

// ★ (၃) Update Dialog Component (သီးသန့်ဒီဇိုင်း)
const UpdateDialog = ({ url, force }) => {
  return (
    <div className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-gray-900 border-2 border-bee-yellow p-6 rounded-3xl w-full max-w-sm text-center shadow-[0_0_50px_rgba(250,204,21,0.2)]">
        
        {/* Rocket Icon Animation */}
        <div className="w-20 h-20 bg-bee-yellow/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-bee-yellow/50">
           <span className="text-4xl animate-bounce">🚀</span>
        </div>

        <h2 className="text-2xl font-black text-white mb-2 tracking-wide">UPDATE AVAILABLE</h2>
        <p className="text-gray-400 text-sm mb-8 leading-relaxed">
          Bee 2D ၏ ဗားရှင်းအသစ်ထွက်ရှိနေပါပြီ။<br/>
          ပိုမိုကောင်းမွန်သော ဝန်ဆောင်မှုရယူရန်<br/>
          ယခုပဲ Update ပြုလုပ်လိုက်ပါ။
        </p>
        
        <div className="flex flex-col gap-3">
            <a 
              href={url} 
              target="_blank" 
              rel="noreferrer" 
              className="bg-bee-yellow text-black font-bold py-3.5 rounded-xl hover:bg-yellow-400 transition-all active:scale-95 shadow-lg shadow-bee-yellow/20 flex items-center justify-center gap-2"
            >
                Download Update
            </a>
            
            {/* Force Update မဟုတ်မှသာ 'Not Now' ခလုတ်ပြမည် */}
            {!force && (
                <button 
                  onClick={() => window.location.reload()} 
                  className="text-gray-500 text-xs font-bold py-2 hover:text-white transition-colors"
                >
                    NOT NOW (နောက်မှလုပ်မည်)
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

function App() {
  // ★ (၄) Update State များ
  const [showUpdate, setShowUpdate] = useState(false);
  const [updateUrl, setUpdateUrl] = useState('');
  const [isForce, setIsForce] = useState(false);

  // ★ (၅) Version Check Logic
  useEffect(() => {
    const checkAppVersion = async () => {
        try {
            // ၁။ ဖုန်းထဲက App Version ကိုယူမယ် (Capacitor)
            let currentVersion = "1.0"; 
            try {
                const appInfo = await CapacitorApp.getInfo();
                currentVersion = appInfo.version; 
            } catch (e) {
                console.log("Web Mode: Skipping Capacitor check");
            }

            console.log("Current App Version:", currentVersion);

            // ၂။ Firebase Firestore ထဲက Version ကိုလှမ်းကြည့်မယ်
            // Collection: app_config, Doc: android_update
            const docRef = doc(db, "app_config", "android_update");
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                const latestVersion = data.version; // e.g., "1.0.1"
                
                // ၃။ Version မတူရင် Update Dialog ပြမယ်
                if (currentVersion !== latestVersion) {
                    setUpdateUrl(data.download_url);
                    setIsForce(data.force_update);
                    setShowUpdate(true);
                }
            } else {
                console.log("No update config found in Firestore");
            }
        } catch (error) {
            console.error("Version Check Error:", error);
        }
    };

    checkAppVersion();
  }, []);

  return (
    <BrowserRouter>
      
      {/* ★ (၆) Back Button Logic ထည့်သွင်းခြင်း */}
      {/* ဒီနေရာမှာ ထည့်မှ Router က အလုပ်လုပ်မှာပါ */}
      <BackButtonHandler />

      {/* Update Dialog ကို App အပေါ်ဆုံးမှာ တင်ထားခြင်း */}
      {showUpdate && <UpdateDialog url={updateUrl} force={isForce} />}

      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/bet" element={<BettingPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/deposit" element={<DepositPage />} />
          <Route path="/withdraw" element={<WithdrawPage />} />
          
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/transactions" element={<WalletHistoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/service" element={<CustomerServicePage />} />

          <Route path="/change-name" element={<ChangeNamePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;