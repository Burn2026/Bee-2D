import React, { useState, useEffect } from 'react';

const LiveDisplay = () => {
  const [data, setData] = useState({
    set: "0.00",
    value: "0.00",
    twod: "--",
    time: "Loading..."
  });

  // API မှ Data လှမ်းဆွဲမည့် Function
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Free Public 2D API (စမ်းသပ်ရန်)
        const response = await fetch('https://api.thaistock2d.com/live');
        const result = await response.json();
        
        // API ကပြန်လာတဲ့ Data ကို State ထဲထည့်ခြင်း
        if(result.live) {
            setData({
                set: result.live.set,
                value: result.live.value,
                twod: result.live.twod,
                time: result.live.time
            });
        }
      } catch (error) {
        console.log("Error fetching data:", error);
      }
    };

    // ၁ စက္ကန့်တစ်ခါ Data အသစ်ဆွဲမည်
    const interval = setInterval(fetchData, 1000);
    fetchData(); // ပထမဆုံးအကြိမ် ချက်ချင်းဆွဲမည်

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-gray-800 p-6 rounded-xl border border-bee-yellow/30 max-w-sm w-full text-center shadow-lg shadow-bee-yellow/10 relative overflow-hidden">
        {/* အလှဆင် နောက်ခံစက်ဝန်းများ */}
        <div className="absolute top-0 right-0 w-20 h-20 bg-bee-yellow/10 rounded-full -mr-10 -mt-10 blur-xl"></div>
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-bee-yellow/10 rounded-full -ml-8 -mb-8 blur-xl"></div>

        {/* အချိန်ပြကွက် */}
        <p className="text-bee-yellow mb-4 text-sm font-mono animate-pulse">
            Update: {data.time}
        </p>

        {/* 2D ဂဏန်းအကြီး */}
        <div className="mb-6">
            <span className="text-7xl font-bold text-white tracking-widest drop-shadow-md">
                {data.twod}
            </span>
            <div className="text-gray-400 text-xs mt-2">Live 2D</div>
        </div>

        {/* Set & Value အသေးစိတ် */}
        <div className="flex justify-between bg-black/30 p-3 rounded-lg border border-white/5">
            <div className="text-center">
                <div className="text-xs text-gray-500">SET</div>
                <div className="text-bee-yellow font-bold">{data.set}</div>
            </div>
            <div className="text-center">
                <div className="text-xs text-gray-500">VALUE</div>
                <div className="text-bee-yellow font-bold">{data.value}</div>
            </div>
        </div>
    </div>
  );
};

export default LiveDisplay;