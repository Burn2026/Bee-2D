import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, doc, runTransaction, serverTimestamp, onSnapshot, query, where } from "firebase/firestore"; // where ကို ထပ်ထည့်ထားပါတယ်
import { ArrowLeft, Wallet, RefreshCw, Send, Clock, Zap, XCircle, CalendarX } from 'lucide-react'; 
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';

const BettingPage = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  
  // --- States ---
  const [baseSelection, setBaseSelection] = useState([]); 
  const [selectedNumbers, setSelectedNumbers] = useState([]); 
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [isReverseMode, setIsReverseMode] = useState(false);
  const [soldAmounts, setSoldAmounts] = useState({});
  
  // Market Time States
  const [isMarketOpen, setIsMarketOpen] = useState(false);
  const [sessionName, setSessionName] = useState('');
  const [isWeekend, setIsWeekend] = useState(false);

  // ★ Display Session State (For Progress Bars)
  // ၁၂ နာရီမတိုင်ခင်ဆို Morning, ကျော်ရင် Evening လို့ သတ်မှတ်ဖို့ State
  const [viewSession, setViewSession] = useState('Morning');

  const MAX_LIMIT_PER_NUMBER = 15000; 

  // --- Helper: Dialog Styles ---
  const showDialog = (icon, title, text) => {
    return Swal.fire({
      icon: icon,
      title: title,
      text: text,
      background: '#1f2937',
      color: '#fff',
      confirmButtonColor: '#FACC15',
      confirmButtonText: '<span style="color:black; font-weight:bold;">ကောင်းပြီ</span>',
    });
  };

  // --- Time Checking Function ---
  const checkMarketStatus = () => {
    const now = new Date();
    const day = now.getDay(); // 0=Sun, 6=Sat
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const totalMinutes = (currentHour * 60) + currentMinute;

    // ★ Determine View Session (မနက်/ညနေ ခွဲခြားခြင်း)
    // ၁၂ နာရီ မတိုင်ခင်ဆိုရင် 'Morning' data ကိုပြမယ်၊ ၁၂ ကျော်ရင် 'Evening' data ကိုပြမယ်
    if (currentHour < 12) {
        setViewSession('Morning');
    } else {
        setViewSession('Evening');
    }

    // ★ Weekend Check (Saturday or Sunday)
    if (day === 0 || day === 6) {
        setIsWeekend(true);
        setIsMarketOpen(false);
        setSessionName('Holiday');
        return { isOpen: false, session: 'Holiday', isDayOver: true, isWeekend: true };
    } else {
        setIsWeekend(false);
    }

    // အချိန်သတ်မှတ်ချက်များ (မိနစ်ဖြင့်)
    const morningStart = 7 * 60;        // 7:00 AM
    const morningEnd = 11 * 60 + 30;    // 11:30 AM
    const eveningStart = 12 * 60 + 30;  // 12:30 PM
    const eveningEnd = 16 * 60;         // 4:00 PM
    const dayEnd = 16 * 60 + 30;        // 4:30 PM

    let isOpen = false;
    let session = ''; // Betting Session
    let isDayOver = false;

    if (totalMinutes >= morningStart && totalMinutes <= morningEnd) {
        isOpen = true;
        session = 'Morning';
    } else if (totalMinutes >= eveningStart && totalMinutes <= eveningEnd) {
        isOpen = true;
        session = 'Evening';
    }

    if (totalMinutes >= dayEnd) {
        isDayOver = true;
    }

    setIsMarketOpen(isOpen);
    setSessionName(session);
    
    return { isOpen, session, isDayOver, isWeekend: false };
  };

  // --- Real-time Effects (Modified for Session Logic) ---
  useEffect(() => {
    // Check Status first
    checkMarketStatus();
    
    // Get Today Date String (YYYY-MM-DD)
    const todayDate = new Date().toISOString().split('T')[0];

    // ★ Query Modification: Filter by Date AND Session
    // ဒီနေ့ရက်စွဲ နဲ့ လက်ရှိ Session (viewSession) တူတာကိုပဲ ဆွဲထုတ်ပါမယ်
    const q = query(
        collection(db, "bets"), 
        where("date", "==", todayDate),
        where("session", "==", viewSession) // viewSession က 'Morning' or 'Evening'
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const counts = {};
      snapshot.forEach((doc) => {
        const data = doc.data();
        if(data.number && data.amount) {
           counts[data.number] = (counts[data.number] || 0) + data.amount;
        }
      });
      setSoldAmounts(counts);
    }, (error) => {
        console.error("Snapshot Error:", error);
        // Note: ပထမဆုံးအကြိမ်မှာ Index error တက်ပါက Console တွင်ပါသော Link ကိုနှိပ်ပြီး Index create လုပ်ပေးရပါမည်
    });

    // Time Checker Interval
    const timer = setInterval(() => {
        checkMarketStatus();
    }, 10000);

    return () => {
        unsubscribe();
        clearInterval(timer);
    };
  }, [viewSession]); // viewSession ပြောင်းလဲတိုင်း (မနက်မှ ညနေကူးတိုင်း) Effect ပြန် run မည်

  // --- Logic: Selection Calculation ---
  useEffect(() => {
    let finalSelection = new Set(baseSelection);
    if (isReverseMode) {
        baseSelection.forEach(num => {
            const reversed = num.split('').reverse().join('');
            if ((soldAmounts[reversed] || 0) < MAX_LIMIT_PER_NUMBER) {
                finalSelection.add(reversed);
            }
        });
    }
    setSelectedNumbers(Array.from(finalSelection).sort());
  }, [baseSelection, isReverseMode, soldAmounts]);

  // --- Helper: Progress Styles ---
  const getProgressStyles = (num) => {
    const totalSold = soldAmounts[num] || 0;
    const isFull = totalSold >= MAX_LIMIT_PER_NUMBER;
    let percentage = (totalSold / MAX_LIMIT_PER_NUMBER) * 100;
    if (percentage > 100) percentage = 100;

    let colorClass = 'bg-green-500'; 
    if (percentage >= 50) colorClass = 'bg-orange-500'; 
    if (percentage >= 90 || isFull) colorClass = 'bg-red-600';

    return { width: `${percentage}%`, colorClass, totalSold, isFull };
  };

  // --- Actions ---
  const toggleReverseMode = () => setIsReverseMode(!isReverseMode);

  const toggleNumber = (num) => {
    // ★ Block on Weekend
    if (isWeekend || !isMarketOpen) return;

    if ((soldAmounts[num] || 0) >= MAX_LIMIT_PER_NUMBER) return;
    let newBase = [...baseSelection];
    if (isReverseMode) {
        const reversed = num.split('').reverse().join('');
        if (newBase.includes(num) || newBase.includes(reversed)) {
            newBase = newBase.filter(n => n !== num && n !== reversed);
        } else {
            newBase.push(num);
        }
    } else {
        if (newBase.includes(num)) newBase = newBase.filter(n => n !== num);
        else newBase.push(num);
    }
    setBaseSelection(newBase);
  };

  const handleQuickSelect = (type) => {
    let newNumbers = [];
    for (let i = 0; i < 100; i++) {
        const numStr = i.toString().padStart(2, '0');
        const d1 = parseInt(numStr[0]);
        const d2 = parseInt(numStr[1]);
        if ((soldAmounts[numStr] || 0) >= MAX_LIMIT_PER_NUMBER) continue;

        switch (type) {
            case 'double': if (d1 === d2) newNumbers.push(numStr); break;
            case 'power': 
                if (Math.abs(d1 - d2) === 5 || (d1 === 0 && d2 === 5) || (d1 === 5 && d2 === 0)) {
                    const powerMap = ['05','50','16','61','27','72','38','83','49','94'];
                    if(powerMap.includes(numStr)) newNumbers.push(numStr);
                }
                break;
            case 'nakat': 
                const nakatMap = ['07','70','18','81','24','42','35','53','69','96'];
                if (nakatMap.includes(numStr)) newNumbers.push(numStr);
                break;
            case 'brother': 
                if (Math.abs(d1 - d2) === 1 || (d1 === 0 && d2 === 9) || (d1 === 9 && d2 === 0)) newNumbers.push(numStr);
                break;
            default: break;
        }
    }
    setBaseSelection(newNumbers);
  };

  // --- Betting Logic (Main) ---
  const handleBet = async () => {
    // (၁) အချိန်စစ်ဆေးခြင်း (Time Check)
    const { isOpen, isDayOver, session, isWeekend } = checkMarketStatus();

    // ★ Weekend Check First
    if (isWeekend) {
        return Swal.fire({
            icon: 'info',
            title: 'ပိတ်ရက်ဖြစ်ပါသည်',
            html: `
                <div style="font-size: 14px; color: #d1d5db;">
                    စနေ၊ တနင်္ဂနွေနေ့များတွင် ဈေးကွက်ပိတ်ပါသည်။<br/>
                    <span style="color: #FACC15; font-weight: bold;">တနင်္လာနေ့မှ ပြန်လည်လာရောက်ပေးပါ။</span>
                </div>
            `,
            background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15', confirmButtonText: 'ပိတ်မည်'
        });
    }

    if (!isOpen) {
        if (isDayOver) {
            return Swal.fire({
                icon: 'info',
                title: 'ပွဲချိန်ကုန်ဆုံး',
                html: `
                    <div style="font-size: 14px; color: #d1d5db;">
                        တစ်နေ့တာပွဲချိန်ပြီးဆုံးသွားပါပြီ။<br/>
                        <span style="color: #FACC15; font-weight: bold;">မနက်ဖြန်မှ ပြန်လည်လာရောက်ပေးပါ။</span>
                    </div>
                `,
                background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15', confirmButtonText: 'ပိတ်မည်'
            });
        } else {
            return Swal.fire({
                icon: 'warning',
                title: 'ထိုးကြေးပိတ်ပါပြီ',
                html: `
                    <div style="font-size: 14px; color: #d1d5db;">
                        ယခုအချိန်တွင် ထိုးကြေးလက်မခံပါ။<br/>
                        <span style="color: #FACC15; font-size: 12px;">(မနက် 7:00-11:30 နှင့် ညနေ 12:30-4:00 အတွင်းသာ)</span>
                    </div>
                `,
                background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15', confirmButtonText: 'နားလည်ပါပြီ'
            });
        }
    }

    // (၂) ပုံမှန် Validation များ
    if (selectedNumbers.length === 0) return showDialog('warning', 'သတိပြုရန်', 'ကျေးဇူးပြု၍ ဂဏန်းရွေးချယ်ပါ။');
    if (!amount || amount < 100) return showDialog('warning', 'သတိပြုရန်', 'အနည်းဆုံး ၁၀၀ ကျပ် ထိုးရပါမည်။');
    
    const totalCost = selectedNumbers.length * parseInt(amount);
    const currentBalance = userData?.balance || 0;
    
    if (currentBalance < totalCost) return showDialog('error', 'မအောင်မြင်ပါ', 'လက်ကျန်ငွေ မလုံလောက်ပါ။');

    // Limit Check
    for (let num of selectedNumbers) {
        const currentSold = soldAmounts[num] || 0;
        if (currentSold + parseInt(amount) > MAX_LIMIT_PER_NUMBER) {
            return showDialog('error', 'Limit ပြည့်နေသည်', `ဂဏန်း ${num} သည် ကန့်သတ်ပမာဏ ပြည့်သွားပါသဖြင့် ထိုး၍မရတော့ပါ။`);
        }
    }

    // Confirmation Dialog
    const result = await Swal.fire({
      title: 'အတည်ပြုပါ',
      html: `
        <div style="text-align: left; font-size: 14px;">
          <p>ရွေးချယ်ထားသော ဂဏန်း: <b>${selectedNumbers.length}</b> ကွက်</p>
          <p>ထိုးကြေးတစ်ကွက်: <b>${parseInt(amount).toLocaleString()}</b> ကျပ်</p>
          <hr style="border-color: #444; margin: 10px 0;">
          <p style="font-size: 18px; color: #FACC15;">ကျသင့်ငွေ: <b>${totalCost.toLocaleString()}</b> ကျပ်</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      background: '#1f2937', color: '#fff',
      confirmButtonColor: '#FACC15', cancelButtonColor: '#d33',
      confirmButtonText: '<span style="color:black; font-weight:bold;">ထိုးမည်</span>',
      cancelButtonText: 'မလုပ်တော့ပါ'
    });

    if (!result.isConfirmed) return;

    setLoading(true);

    try {
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, "users", user.uid);
        const userDoc = await transaction.get(userRef);
        
        if (!userDoc.exists()) throw "User error";
        const dbBalance = userDoc.data().balance || 0;
        if (dbBalance < totalCost) throw "Money error";

        transaction.update(userRef, { balance: dbBalance - totalCost });

        const betsRef = collection(db, "bets");
        
        // ★ ဒီနေ့ရက်စွဲ string ကို ယူခြင်း
        const todayDate = new Date().toISOString().split('T')[0];

        selectedNumbers.forEach((num) => {
            const newBetRef = doc(betsRef);
            transaction.set(newBetRef, {
                userId: user.uid,
                username: userData.username || 'Unknown',
                number: num,
                amount: parseInt(amount),
                status: "pending",
                session: session, // Morning or Evening (Database အတွက်)
                date: todayDate,  // ★ Filter လုပ်ရန်အတွက် Date ထည့်ခြင်း
                createdAt: serverTimestamp()
            });
        });
      });

      await Swal.fire({
        icon: 'success', title: 'အောင်မြင်ပါသည်', text: `ဂဏန်း ${selectedNumbers.length} ကွက် တင်ပြီးပါပြီ။`,
        background: '#1f2937', color: '#fff', confirmButtonColor: '#FACC15',
        confirmButtonText: '<span style="color:black; font-weight:bold;">မှတ်တမ်းကြည့်မည်</span>',
      });

      setBaseSelection([]); 
      setAmount(''); 
      navigate('/history'); 
    } catch (err) {
      console.error(err);
      showDialog('error', 'စနစ်ပိုင်းဆိုင်ရာ အမှား', 'ပြန်လည်ကြိုးစားပေးပါ။');
    } finally {
      setLoading(false);
    }
  };

  const numbers = Array.from({ length: 100 }, (_, i) => i.toString().padStart(2, '0'));

  return (
    <div className="flex flex-col min-h-screen bg-bee-black text-white p-4 pb-40">
      
      <div className="w-full max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-bee-black/95 backdrop-blur-sm z-30 py-3 border-b border-gray-800">
            <div className="flex items-center gap-4">
                <Link to="/" className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700">
                    <ArrowLeft size={20} />
                </Link>
                <div>
                    <h2 className="text-xl font-bold">ထိုးမည်</h2>
                    {/* Time Status Badge */}
                    <div className={`text-[10px] font-bold flex items-center gap-1 ${isMarketOpen ? 'text-green-500' : 'text-red-500'}`}>
                        {isWeekend ? (
                            <><CalendarX size={10} /> Market Closed (Weekend)</>
                        ) : isMarketOpen ? (
                            <><Zap size={10} fill="currentColor"/> Market Open ({sessionName})</>
                        ) : (
                            <><XCircle size={10} /> Market Closed</>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-2 bg-gray-800 px-3 py-1.5 rounded-full border border-bee-yellow/20">
                <Wallet size={14} className="text-bee-yellow" />
                <span className="text-sm font-bold">{userData?.balance?.toLocaleString() || 0} Ks</span>
            </div>
        </div>

        {/* Controls */}
        <div className="sticky top-[75px] z-20 space-y-3 bg-bee-black pb-2">
            <div className="grid grid-cols-5 gap-2">
                {['nakat', 'power', 'double', 'brother'].map(type => (
                    <button 
                        key={type}
                        onClick={() => handleQuickSelect(type)} 
                        disabled={!isMarketOpen || isWeekend}
                        className={`text-[10px] sm:text-xs font-bold py-2 rounded-lg border active:scale-95 transition-transform uppercase ${
                            !isMarketOpen || isWeekend 
                            ? 'bg-gray-800 text-gray-600 border-gray-800 cursor-not-allowed'
                            : 'bg-gray-800 text-gray-300 hover:bg-bee-yellow hover:text-black border-gray-700'
                        }`}
                    >
                        {type === 'nakat' ? 'နက္ခတ်' : type === 'power' ? 'ပါဝါ' : type === 'double' ? 'အပူး' : 'ညီအကို'}
                    </button>
                ))}
                
                <button 
                    onClick={toggleReverseMode} 
                    disabled={!isMarketOpen || isWeekend}
                    className={`
                        text-xs font-black py-2 rounded-lg border flex items-center justify-center gap-1 active:scale-95 transition-all
                        ${(!isMarketOpen || isWeekend) ? 'bg-gray-800 text-gray-600 border-gray-800 cursor-not-allowed' : 
                          isReverseMode 
                            ? 'bg-bee-yellow text-bee-black border-bee-yellow shadow-[0_0_8px_rgba(255,215,0,0.6)] ring-1 ring-bee-yellow' 
                            : 'bg-gray-800 text-gray-400 border-gray-700'}
                    `}
                >
                    <RefreshCw size={12} className={isReverseMode ? 'rotate-180 transition-transform' : ''} /> R
                </button>
            </div>

            {/* Input & Bet Button (Updated for Responsive) */}
            <div className="flex items-center gap-2 h-14">
                
                {/* Input Area */}
                <div className={`bg-gray-900 p-1.5 sm:p-2 rounded-xl flex-1 flex items-center justify-between border shadow-lg h-full ${(!isMarketOpen || isWeekend) ? 'border-red-900/30 opacity-70' : 'border-gray-800'}`}>
                    
                    {/* Left: Label & Input */}
                    <div className="flex items-center gap-2 flex-1 mr-2">
                        <label className="text-[10px] text-gray-500 font-bold uppercase whitespace-nowrap pl-1 hidden sm:block">
                            ထိုးကြေး:
                        </label>
                        <input 
                            type="number" 
                            placeholder="Amount"
                            value={amount}
                            disabled={!isMarketOpen || isWeekend}
                            onChange={(e) => setAmount(e.target.value)}
                            // ★ ပြင်ဆင်ထားသော Class (w-24 ကိုဖြုတ်ပြီး w-full ထည့်သည်, text-sm for mobile)
                            className="w-full min-w-[80px] bg-black border border-gray-700 py-2 px-1 rounded-lg text-bee-yellow font-bold text-base sm:text-lg outline-none focus:border-bee-yellow placeholder:text-gray-600 text-center disabled:cursor-not-allowed"
                        />
                    </div>

                    {/* Right: Total Calculation */}
                    <div className="text-right pr-1 sm:pr-2 min-w-fit">
                        <p className="text-[9px] sm:text-[10px] text-gray-500 font-bold uppercase">စုစုပေါင်း</p>
                        <p className="text-xs sm:text-sm font-black text-white">
                            {(selectedNumbers.length * (parseInt(amount) || 0)).toLocaleString()}
                        </p>
                    </div>
                </div>

                {/* Submit Button */}
                <button 
                    onClick={handleBet}
                    // Button ကို Always Enable ထားပြီး နှိပ်မှ Dialog ပြမည် (User Experience ပိုကောင်းအောင်)
                    className={`
                        h-full px-4 sm:px-6 rounded-xl font-black text-sm shadow-lg flex flex-col items-center justify-center gap-0 active:scale-95 transition-all
                        ${(!isMarketOpen || isWeekend)
                            ? 'bg-red-500/20 text-red-500 border border-red-500/50 hover:bg-red-500/30' // ပိတ်ချိန်ဒီဇိုင်း
                            : (loading || selectedNumbers.length === 0 || !amount)
                                ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
                                : 'bg-bee-yellow text-bee-black hover:bg-yellow-400 border border-bee-yellow'}
                    `}
                >
                    {isWeekend ? (
                          <>
                            <span className="text-lg leading-none"><CalendarX size={20} /></span>
                            <span className="text-[9px] sm:text-[10px]">ပိတ်ရက်</span>
                        </>
                    ) : !isMarketOpen ? (
                        <>
                            <span className="text-lg leading-none"><Clock size={20} /></span>
                            <span className="text-[9px] sm:text-[10px]">ပိတ်ပြီ</span>
                        </>
                    ) : (
                        <>
                            <span className="text-lg leading-none"><Send size={20} /></span>
                            <span className="text-[9px] sm:text-[10px]">ထိုးမည်</span>
                        </>
                    )}
                </button>
            </div>
            
            {/* Selected Count */}
            {selectedNumbers.length > 0 && (
                <div className="flex justify-between items-center px-1">
                    <span className="text-xs text-gray-400">ရွေးချယ်ထားသည်: <b className="text-white">{selectedNumbers.length}</b> ကွက်</span>
                    <button onClick={() => setBaseSelection([])} className="text-xs text-red-500 font-bold hover:underline">အားလုံးဖျက်မည်</button>
                </div>
            )}
        </div>

        {/* Number Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 sm:gap-3 md:gap-4 mt-2">
            {numbers.map((num) => {
                const isSelected = selectedNumbers.includes(num);
                const { width, colorClass, totalSold, isFull } = getProgressStyles(num);

                return (
                    <button
                        key={num}
                        onClick={() => toggleNumber(num)}
                        disabled={isFull || !isMarketOpen || isWeekend} // ပိတ်ချိန်တွင် ဂဏန်းရွေးမရ
                        className={`
                            relative flex flex-col items-center justify-center h-14 rounded-xl font-bold text-xl transition-all duration-100 select-none overflow-hidden border-2
                            ${(!isMarketOpen || isWeekend)
                                ? 'bg-gray-900 border-gray-800 text-gray-700 cursor-not-allowed' // ပိတ်ချိန်ဒီဇိုင်း
                                : isFull 
                                    ? 'bg-gray-900/40 border-gray-800 text-gray-600 cursor-not-allowed opacity-70'
                                    : isSelected 
                                        ? 'bg-gray-800 border-bee-yellow text-white z-10' 
                                        : 'bg-gray-900 text-gray-500 border-transparent hover:bg-gray-800'
                            }
                        `}
                    >
                        <span className="z-10 relative">{num}</span>
                        {!isFull && isSelected && <span className="absolute top-0.5 right-1 text-[8px] text-bee-yellow">✓</span>}
                        
                        {/* Progress Bar (Only show when market is open or has history) */}
                        {totalSold > 0 && (
                            <div className="absolute bottom-0 left-0 right-0 h-1.5 w-full bg-gray-800/50">
                                <div className={`h-full ${colorClass} transition-all duration-500 ease-out`} style={{ width: width }}></div>
                            </div>
                        )}
                    </button>
                );
            })}
        </div>
      </div>
    </div>
  );
};

export default BettingPage;