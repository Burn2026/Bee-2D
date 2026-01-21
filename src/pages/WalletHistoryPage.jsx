import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Calendar, Filter, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const WalletHistoryPage = () => {
  const { user } = useAuth();
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // ၁။ Deposits နှင့် Withdrawals ကို Real-time ဆွဲယူခြင်း
  useEffect(() => {
    if (!user) return;

    // Deposits ဆွဲမည်
    const q1 = query(collection(db, "deposits"), where("userId", "==", user.uid));
    const unsubscribe1 = onSnapshot(q1, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), type: 'deposit' }));
      setDeposits(data);
    });

    // Withdrawals ဆွဲမည်
    const q2 = query(collection(db, "withdrawals"), where("userId", "==", user.uid));
    const unsubscribe2 = onSnapshot(q2, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), type: 'withdraw' }));
      setWithdrawals(data);
    });

    return () => {
      unsubscribe1();
      unsubscribe2();
    };
  }, [user]);

  // ၂။ Data ၂ ခုကို ပေါင်းပြီး ရက်စွဲအလိုက် ပြန်စီခြင်း (Sort)
  useEffect(() => {
    const combined = [...deposits, ...withdrawals];
    // အသစ်ဆုံးကို အပေါ်မှာထားမည်
    combined.sort((a, b) => {
      const dateA = a.createdAt?.seconds || 0;
      const dateB = b.createdAt?.seconds || 0;
      return dateB - dateA;
    });
    setTransactions(combined);
    setLoading(false);
  }, [deposits, withdrawals]);

  // ရက်စွဲ Format ပြောင်းသည့် Function
  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bee-black text-gray-500 animate-pulse text-sm">
        စာရင်းများကို ရယူနေပါသည်...
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-bee-black text-white p-4 pb-24">
      
      {/* Header */}
      <div className="flex items-center gap-4 mb-6 sticky top-0 bg-bee-black/95 backdrop-blur-sm z-10 py-2">
        <Link to="/wallet" className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-xl font-bold">ငွေစာရင်းမှတ်တမ်း</h2>
        <div className="ml-auto bg-gray-800 p-2 rounded-full text-gray-400">
             <Filter size={16} />
        </div>
      </div>

      {/* Transactions List */}
      <div className="space-y-3">
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-600">
             <AlertCircle size={48} className="mb-4 opacity-50"/>
             <p>ငွေသွင်း/ငွေထုတ် မှတ်တမ်း မရှိသေးပါ။</p>
          </div>
        ) : (
          transactions.map((item) => (
            <div key={item.id} className="bg-gray-900 border border-gray-800 p-4 rounded-2xl flex items-center justify-between hover:border-gray-700 transition-colors">
              
              <div className="flex items-center gap-4">
                {/* Icon: ငွေသွင်း (အစိမ်း/မြှားတက်)၊ ငွေထုတ် (အနီ/မြှားဆင်း) */}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border border-opacity-20 ${
                    item.type === 'deposit' 
                    ? 'bg-green-500/10 border-green-500 text-green-500' 
                    : 'bg-red-500/10 border-red-500 text-red-500'
                }`}>
                    {item.type === 'deposit' ? <ArrowDownLeft size={24} /> : <ArrowUpRight size={24} />}
                </div>
                
                <div>
                    <p className="font-bold text-sm text-gray-200">
                        {item.type === 'deposit' ? 'ငွေဖြည့်သွင်းခြင်း' : 'ငွေထုတ်ယူခြင်း'}
                    </p>
                    <div className="flex items-center gap-2 text-gray-500 text-[10px] mt-1">
                        <Calendar size={10} />
                        <span>{formatDate(item.createdAt)}</span>
                        <span>• {item.method}</span>
                    </div>
                </div>
              </div>

              <div className="text-right">
                <p className={`font-black text-sm ${item.type === 'deposit' ? 'text-green-500' : 'text-red-500'}`}>
                    {item.type === 'deposit' ? '+' : '-'}{parseInt(item.amount).toLocaleString()} Ks
                </p>
                
                {/* Status Badge */}
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${
                    item.status === 'success' ? 'bg-green-500/20 text-green-400' :
                    item.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                    'bg-orange-500/20 text-orange-400'
                }`}>
                    {item.status === 'success' ? 'အောင်မြင်' : item.status === 'rejected' ? 'ပယ်ချ' : 'စောင့်ဆိုင်း'}
                </span>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
};

export default WalletHistoryPage;