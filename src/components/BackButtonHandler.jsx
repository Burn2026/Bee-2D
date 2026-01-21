import React, { useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { useNavigate, useLocation } from 'react-router-dom';
import Swal from 'sweetalert2'; // သင်သုံးနေကျ SweetAlert ကိုပဲ သုံးထားပါတယ်

const BackButtonHandler = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let backButtonListener;

    const setupBackButton = async () => {
      // ရှိပြီးသား Listener များကို ရှင်းလင်းခြင်း (ထပ်မံမဖြစ်ပေါ်စေရန်)
      await CapacitorApp.removeAllListeners();

      // Back Button နှိပ်ခြင်းကို နားထောင်ခြင်း
      backButtonListener = await CapacitorApp.addListener('backButton', async () => {
        
        // (၁) အကယ်၍ လက်ရှိရောက်နေတာ Home Page ('/') ဖြစ်နေလျှင်
        if (location.pathname === '/' || location.pathname === '/home') {
          
          // Exit Dialog ပြသခြင်း
          const result = await Swal.fire({
            title: 'ထွက်ခွာမည်',
            text: "App မှ ထွက်ခွာမှာ သေချာပါသလား?",
            icon: 'question',
            showCancelButton: true,
            background: '#1f2937', // Dark Theme Background
            color: '#fff',
            confirmButtonColor: '#d33',
            cancelButtonColor: '#374151',
            confirmButtonText: 'ထွက်မည်',
            cancelButtonText: 'မထွက်ပါ'
          });

          // 'ထွက်မည်' နှိပ်လိုက်ရင် App ကို ပိတ်မယ်
          if (result.isConfirmed) {
            CapacitorApp.exitApp();
          }

        } else {
          // (၂) Home Page မဟုတ်သော အခြား Page များတွင် ရှိနေလျှင်
          // History ကို မမှတ်ဘဲ Home သို့ တန်းသွားမည် (replace: true)
          navigate('/', { replace: true });
        }
      });
    };

    setupBackButton();

    // Component ပျက်သွားရင် Listener ကို ပြန်ဖြုတ်မယ်
    return () => {
      if (backButtonListener) {
        backButtonListener.remove();
      }
    };
  }, [location, navigate]); // location ပြောင်းတိုင်း effect အလုပ်လုပ်မယ်

  return null; // UI ဘာမှ ပြစရာမလိုပါ (Logic သက်သက်ဖြစ်လို့)
};

export default BackButtonHandler;