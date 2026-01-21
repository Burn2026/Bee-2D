import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { Bell, Calendar, Info, AlertTriangle, CheckCircle, ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Firebase မှ 'notifications' collection ကို ရက်စွဲအလိုက် ဆွဲယူမည်
    const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Icon ရွေးချယ်ပေးသော Function
  const getIcon = (type) => {
    switch(type) {
        case 'warning': return <AlertTriangle size={24} className="text-red-500" />;
        case 'success': return <CheckCircle size={24} className="text-green-500" />;
        default: return <Info size={24} className="text-blue-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-bee-black text-white pb-24">
      {/* Header */}
      <div className="bg-gray-900/90 backdrop-blur-md border-b border-gray-800 p-4 sticky top-0 z-40 flex items-center gap-4">
        <Link to="/" className="p-2 bg-gray-800 rounded-full hover:bg-gray-700">
            <ChevronLeft size={20} />
        </Link>
        <h2 className="text-lg font-bold flex items-center gap-2">
            <Bell size={20} className="text-bee-yellow" /> အသိပေးချက်များ
        </h2>
      </div>

      {/* Content */}
      <div className="p-4 max-w-2xl mx-auto">
        {loading ? (
            <div className="text-center py-20 animate-pulse text-gray-500">ဒေတာများ ဆွဲယူနေသည်...</div>
        ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <Bell size={48} className="mb-4 opacity-20" />
                <p>လောလောဆယ် အသိပေးချက် မရှိသေးပါ</p>
            </div>
        ) : (
            <div className="space-y-4">
                {notifications.map((noti) => (
                    <div key={noti.id} className="bg-gray-900 border border-gray-800 p-4 rounded-2xl flex gap-4 hover:border-bee-yellow/30 transition-all">
                        <div className="bg-gray-800 p-3 h-fit rounded-full">
                            {getIcon(noti.type)}
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-start mb-1">
                                <h3 className="font-bold text-gray-200 text-sm md:text-base">{noti.title}</h3>
                                <span className="text-[10px] text-gray-500 flex items-center gap-1 bg-gray-800 px-2 py-1 rounded-full whitespace-nowrap">
                                    <Calendar size={10} />
                                    {noti.createdAt?.toDate().toLocaleDateString()}
                                </span>
                            </div>
                            <p className="text-xs md:text-sm text-gray-400 leading-relaxed">
                                {noti.message}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;