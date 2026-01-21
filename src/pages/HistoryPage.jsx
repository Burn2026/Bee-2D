import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Calendar, CheckCircle, XCircle, Loader, Trophy, Filter, List, Wallet } from 'lucide-react';

const HistoryPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // --- States ---
  const [bets, setBets] = useState([]);      // ပြသပေးမည့် စာရင်း (Filter လုပ်ပြီးသား)
  const [allBets, setAllBets] = useState([]); // Database မှ လာသော စာရင်းအားလုံး
  const [loading, setLoading] = useState(true);
  
  // --- Filters ---
  // Local Timezone အလိုက် ဒီနေ့ရက်စွဲကို ယူခြင်း
  const getTodayDate = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now - offset).toISOString().slice(0, 10);
  }

  const [selectedDate, setSelectedDate] = useState(getTodayDate()); 
  const [session, setSession] = useState('Morning');
  const [showAll, setShowAll] = useState(false);

  // --- Live Results State ---
  const [results, setResults] = useState({
    morning: '--',
    evening: '--'
  });

  // (၁) API မှ ဒီကနေ့ ထွက်ဂဏန်းများ လှမ်းယူခြင်း
  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await fetch('https://api.thaistock2d.com/live');
        const data = await response.json();
        const resultList = data.result || [];
        
        // --- မနက်ပိုင်း (12:01) ---
        const morningClose = resultList.find(r => r.open_time === "12:01:00");
        const morningOpen = resultList.find(r => r.open_time === "11:00:00");
        let morningTwod = '--';
        if (morningClose && morningClose.twod !== '--') morningTwod = morningClose.twod;
        else if (morningOpen && morningOpen.twod !== '--') morningTwod = morningOpen.twod;

        // --- ညနေပိုင်း (16:30) ---
        const eveningClose = resultList.find(r => r.open_time === "16:30:00");
        const eveningOpen = resultList.find(r => r.open_time === "15:00:00"); // or 15:30:00 depending on API
        let eveningTwod = '--';
        if (eveningClose && eveningClose.twod !== '--') eveningTwod = eveningClose.twod;
        else if (eveningOpen && eveningOpen.twod !== '--') eveningTwod = eveningOpen.twod;

        setResults({ morning: morningTwod, evening: eveningTwod });

      } catch (error) {
        console.error("Error fetching results:", error);
      }
    };

    fetchResults();
    const interval = setInterval(fetchResults, 60000); // 1 မိနစ်တစ်ခါ Update
    return () => clearInterval(interval);
  }, []);

  // (၂) Firestore မှ Betting History ကို ယူခြင်း
  useEffect(() => {
    if (!user) return;

    // Data အားလုံးကို အရင်ယူထားလိုက်သည် (Client-side filter လုပ်ရန်)
    const q = query(
      collection(db, "bets"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const betList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAllBets(betList);
      setLoading(false);
    }, (error) => {
        console.error("History fetch error:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // (၃) Filter Logic (ရက်စွဲနှင့် Session အလိုက် စစ်ထုတ်ခြင်း)
  useEffect(() => {
    if (showAll) {
        setBets(allBets);
    } else {
        const filtered = allBets.filter(bet => {
            // BettingPage တွင် ထည့်ခဲ့သော bet.date (YYYY-MM-DD) ကို ဦးစားပေးသုံးသည်
            // အဟောင်းများအတွက် createdAt ကို convert လုပ်သည်
            let betDateString = bet.date; 
            if (!betDateString && bet.createdAt) {
                 betDateString = bet.createdAt.toDate().toISOString().slice(0, 10);
            }

            const betSession = bet.session || 'Morning'; 
            
            return betDateString === selectedDate && betSession === session;
        });
        setBets(filtered);
    }
  }, [selectedDate, session, allBets, showAll]);

  // (၄) စုစုပေါင်း ပမာဏ တွက်ချက်ခြင်း
  const totalAmount = useMemo(() => {
    return bets.reduce((sum, bet) => sum + (parseInt(bet.amount) || 0), 0);
  }, [bets]);

  // (၅) နိုင်/ရှုံး ဆုံးဖြတ်ပေးမည့် Function
  const checkStatus = (bet) => {
    // bet.date သည် ဒီနေ့မဟုတ်ရင် (သို့) Result မထွက်သေးရင် Pending/Check
    // ဒီနေရာမှာ ရိုးရှင်းစေရန် Session အလိုက် Result နှင့် တိုက်ပေးပါမည်
    
    // မှတ်ချက်: API က ဒီနေ့ result ပဲပေးတာမို့ ရက်စွဲဟောင်းတွေအတွက် Result ကို တိုက်စစ်လို့မရနိုင်ပါ (API limitation)
    // ဒါကြောင့် ဒီနေ့ရက်စွဲနဲ့တူမှသာ Live Result နဲ့ တိုက်ပါမယ်။
    
    const todayStr = getTodayDate();
    let betDateString = bet.date;
    if (!betDateString && bet.createdAt) betDateString = bet.createdAt.toDate().toISOString().slice(0, 10);

    if (betDateString !== todayStr) {
        // ပြီးဆုံးပြီးသား ရက်စွဲများ (Status ကို DB က win/lose အတိုင်းပြမယ်)
        if(bet.status === 'win') return { status: 'WIN', label: 'ပေါက်', color: 'text-green-500', bg: 'bg-green-500/10' };
        if(bet.status === 'lose') return { status: 'LOSE', label: 'မပေါက်', color: 'text-red-500', bg: 'bg-red-500/10' };
        return { status: 'PENDING', label: 'စောင့်ဆိုင်း', color: 'text-gray-500', bg: 'bg-gray-500/10' };
    }

    // ဒီနေ့အတွက် Result တိုက်စစ်ခြင်း
    const resultNumber = bet.session === 'Morning' ? results.morning : results.evening;

    if (!resultNumber || resultNumber === '--') {
        return { status: 'PENDING', label: 'စောင့်ဆိုင်း', color: 'text-yellow-500', bg: 'bg-yellow-500/10' };
    }

    if (bet.number === resultNumber) {
        return { status: 'WIN', label: 'ထီပေါက်', color: 'text-green-500', bg: 'bg-green-500/10' };
    } else {
        return { status: 'LOSE', label: 'လွဲ', color: 'text-red-500', bg: 'bg-red-500/10' };
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toDate().toLocaleDateString('en-GB');
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-bee-black text-white p-4 pb-24">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4 sticky top-0 bg-bee-black z-10 py-2 border-b border-gray-800">
        <button 
            onClick={() => navigate(-1)} 
            className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-xl font-bold">ထိုးကြေးမှတ်တမ်း</h2>
        
        {/* Filter Toggle */}
        <button 
            onClick={() => setShowAll(!showAll)}
            className={`ml-auto px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 border transition-all ${
                showAll 
                ? 'bg-bee-yellow text-black border-bee-yellow' 
                : 'bg-gray-800 text-gray-400 border-gray-700'
            }`}
        >
            <List size={14}/> {showAll ? 'All' : 'Filter'}
        </button>
      </div>

      {/* Result Board (Live from API) */}
      {!showAll && (
          <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gray-900 border border-gray-800 p-3 rounded-2xl flex flex-col items-center shadow-lg">
                  <span className="text-[10px] text-gray-400 font-bold uppercase mb-1">Morning (12:01)</span>
                  <span className="text-3xl font-black text-bee-yellow tracking-widest">{results.morning}</span>
              </div>
              <div className="bg-gray-900 border border-gray-800 p-3 rounded-2xl flex flex-col items-center shadow-lg">
                  <span className="text-[10px] text-gray-400 font-bold uppercase mb-1">Evening (4:30)</span>
                  <span className="text-3xl font-black text-bee-yellow tracking-widest">{results.evening}</span>
              </div>
          </div>
      )}

      {/* Filters Area */}
      {!showAll && (
        <div className="space-y-3 mb-6">
            <div className="flex bg-gray-900 p-2 rounded-xl gap-2 border border-gray-800 shadow-sm">
                <div className="relative flex-1">
                    <input 
                        type="date" 
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full bg-black border border-gray-700 text-white pl-8 pr-3 py-2 rounded-lg text-xs outline-none focus:border-bee-yellow font-bold uppercase"
                    />
                    <Calendar className="absolute left-2.5 top-2.5 text-gray-500" size={14} />
                </div>
                <div className="relative">
                    <select 
                        value={session}
                        onChange={(e) => setSession(e.target.value)}
                        className="bg-black border border-gray-700 text-white pl-8 pr-3 py-2 rounded-lg text-xs outline-none focus:border-bee-yellow appearance-none font-bold"
                    >
                        <option value="Morning">Morning</option>
                        <option value="Evening">Evening</option>
                    </select>
                    <Clock className="absolute left-2.5 top-2.5 text-gray-500" size={14} />
                </div>
            </div>

            {/* Total Summary Badge (New) */}
            <div className="flex items-center justify-between bg-gray-800 px-4 py-3 rounded-xl border border-gray-700">
                <div className="flex items-center gap-2 text-gray-400">
                    <Wallet size={16} className="text-bee-yellow"/>
                    <span className="text-xs font-bold">စုစုပေါင်းထိုးကြေး</span>
                </div>
                <span className="text-lg font-black text-white tracking-wide">
                    {totalAmount.toLocaleString()} <span className="text-xs text-gray-500 font-normal">Ks</span>
                </span>
            </div>
        </div>
      )}

      {/* History List */}
      <div className="space-y-3">
        {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <Loader size={30} className="animate-spin mb-3 text-bee-yellow" />
                <p className="text-xs font-bold animate-pulse">မှတ်တမ်းများကို ရယူနေပါသည်...</p>
            </div>
        ) : bets.length === 0 ? (
            <div className="text-center py-20 bg-gray-900/30 rounded-3xl border border-gray-800/50 dashed">
                <Filter size={40} className="mx-auto text-gray-700 mb-3" />
                <p className="text-gray-500 text-sm font-bold">မှတ်တမ်းမရှိသေးပါ</p>
                <p className="text-gray-600 text-xs mt-1">နေ့ရက် သို့မဟုတ် အချိန် ပြောင်းလဲကြည့်ပါ</p>
            </div>
        ) : (
            bets.map((bet) => {
                const { status, label, color, bg } = checkStatus(bet);

                return (
                    <div key={bet.id} className="bg-gray-900 border border-gray-800 p-3 rounded-2xl shadow-md relative overflow-hidden flex items-center justify-between group hover:border-gray-700 transition-all">
                        
                        {/* Status Line Indicator */}
                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${status === 'WIN' ? 'bg-green-500' : status === 'LOSE' ? 'bg-red-500' : 'bg-yellow-500'}`}></div>

                        {/* Left Side: Number & Info */}
                        <div className="flex items-center gap-4 pl-3">
                            {/* Number Circle */}
                            <div className="w-12 h-12 rounded-full bg-black border border-gray-800 flex items-center justify-center shadow-inner">
                                <span className="text-2xl font-black text-white">{bet.number}</span>
                            </div>

                            <div>
                                <div className="text-sm font-bold text-white mb-0.5">
                                    {bet.amount.toLocaleString()} Ks
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-gray-500 font-medium">
                                    <span>{formatDate(bet.createdAt)}</span>
                                    <span className="w-1 h-1 rounded-full bg-gray-700"></span>
                                    <span>{bet.session === 'Morning' ? 'မနက်' : 'ညနေ'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Side: Status Badge */}
                        <div className="pr-1">
                            {status === 'WIN' ? (
                                <div className="flex flex-col items-end">
                                    <Trophy size={18} className="text-green-500 mb-1 animate-bounce" />
                                    <span className="text-[10px] font-bold text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full">ပေါက်သည်</span>
                                </div>
                            ) : status === 'LOSE' ? (
                                <div className="flex flex-col items-end">
                                    <XCircle size={18} className="text-red-500 mb-1" />
                                    <span className="text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full">မပေါက်ပါ</span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-end">
                                    <Loader size={18} className="text-yellow-500 mb-1 animate-spin" />
                                    <span className="text-[10px] font-bold text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded-full">စောင့်ဆိုင်း</span>
                                </div>
                            )}
                        </div>

                    </div>
                );
            })
        )}
      </div>
    </div>
  );
};

export default HistoryPage;