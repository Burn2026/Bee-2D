import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, setDoc, deleteDoc, updateDoc, getDocs, limit } from "firebase/firestore";
import { Link } from 'react-router-dom';
import { ArrowLeft, Send, Headphones, Image as ImageIcon, Loader, X, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2'; 

const CustomerServicePage = () => {
  const { user, userData } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showActionId, setShowActionId] = useState(null);

  const scrollRef = useRef(); 
  const fileInputRef = useRef();

  const emojis = ["👍", "❤️", "😂", "😢"];
  const CLOUD_NAME = 'domur49qq'; 
  const UPLOAD_PRESET = 'burn2001'; 

  useEffect(() => {
    if (!user) return;
    const chatRef = collection(db, "support_chats", user.uid, "messages");
    const q = query(chatRef, orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });
    return () => unsubscribe();
  }, [user]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    await sendMessageToFirestore(newMessage, 'text');
    setNewMessage('');
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return Swal.fire({icon: 'warning', title: 'File too large'});

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET); 

    try {
        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: formData });
        const data = await response.json();
        if (data.secure_url) await sendMessageToFirestore(data.secure_url, 'image');
    } catch (error) { console.error(error); } 
    finally { setUploading(false); e.target.value = null; }
  };

  const sendMessageToFirestore = async (content, type) => {
    try {
      await addDoc(collection(db, "support_chats", user.uid, "messages"), {
        text: content, type: type, senderId: user.uid, isAdmin: false, createdAt: serverTimestamp()
      });
      await setDoc(doc(db, "support_chats", user.uid), {
        userId: user.uid, username: userData?.username || 'User',
        lastMessage: type === 'image' ? 'Sent a photo' : content,
        lastMessageTime: serverTimestamp(), unreadByAdmin: true 
      }, { merge: true });
    } catch (error) { console.error("Error sending:", error); }
  };

  const handleDelete = async (msgId) => {
    Swal.fire({
        title: 'ပြန်ဖျက်မည်', text: "သေချာပါသလား?", icon: 'question',
        showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'ဖျက်မည်', background: '#1f2937', color: '#fff'
    }).then(async (result) => {
        if (result.isConfirmed) {
            await deleteDoc(doc(db, "support_chats", user.uid, "messages", msgId));
            setShowActionId(null);

            const messagesRef = collection(db, "support_chats", user.uid, "messages");
            const q = query(messagesRef, orderBy("createdAt", "desc"), limit(1));
            const querySnapshot = await getDocs(q);
            const roomRef = doc(db, "support_chats", user.uid);

            if (!querySnapshot.empty) {
                const lastMsg = querySnapshot.docs[0].data();
                await updateDoc(roomRef, {
                    lastMessage: lastMsg.type === 'image' ? 'Sent a photo' : lastMsg.text,
                    lastMessageTime: lastMsg.createdAt,
                    unreadByAdmin: lastMsg.senderId === user.uid 
                });
            } else {
                await updateDoc(roomRef, {
                    lastMessage: '',
                    unreadByAdmin: false 
                });
            }
        }
    });
  };

  const handleReact = async (msgId, emoji, currentReaction) => {
    const newReaction = currentReaction === emoji ? null : emoji;
    await updateDoc(doc(db, "support_chats", user.uid, "messages", msgId), { reaction: newReaction });
    setShowActionId(null);
  };

  const formatTime = (timestamp) => timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    // ★ FIX 1: h-[100dvh] (Dynamic Height) and fixed inset-0 to force full screen match
    <div className="bg-gray-900 h-[100dvh] w-full flex justify-center items-center fixed inset-0 overflow-hidden">
      
      <div className="w-full max-w-lg h-full bg-bee-black lg:rounded-3xl lg:border lg:border-gray-800 shadow-2xl flex flex-col relative">
        
        {/* ★ Sticky Header (shrink-0 prevents shrinking) */}
        <div className="bg-gray-900/95 backdrop-blur-md border-b border-gray-800 p-4 flex items-center gap-4 z-20 shrink-0">
            <Link to="/profile" className="p-2 bg-gray-800 rounded-full text-bee-yellow hover:bg-gray-700 transition-colors"><ArrowLeft size={20} /></Link>
            <div className="relative">
                <div className="w-10 h-10 rounded-full bg-bee-yellow flex items-center justify-center border-2 border-gray-800 shadow-lg"><Headphones size={20} className="text-black" /></div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900 animate-pulse"></div>
            </div>
            <div><h2 className="font-bold text-lg text-white">Bee 2D Support</h2><p className="text-[10px] text-green-500 font-bold flex items-center gap-1">Online ●</p></div>
        </div>

        {/* ★ Scrollable Message Area (flex-1 takes remaining space) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/20 custom-scrollbar scroll-smooth">
            {loading ? <div className="flex justify-center py-10"><p className="text-xs text-gray-500 animate-pulse">ချိတ်ဆက်နေသည်...</p></div> : messages.map((msg) => {
                const isMe = msg.senderId === user.uid;
                return (
                    <div key={msg.id} className={`flex items-end gap-2 relative ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        
                        {showActionId === msg.id && (
                            <div className={`absolute top-full mt-2 ${isMe ? 'right-0' : 'left-0'} bg-gray-800 border border-gray-700 rounded-lg p-2 shadow-2xl flex items-center gap-3 z-30 animate-in zoom-in duration-200`}>
                                {emojis.map(e => (
                                    <button key={e} onClick={() => handleReact(msg.id, e, msg.reaction)} className={`hover:scale-125 transition-transform text-lg ${msg.reaction === e ? 'bg-white/10 rounded px-1' : ''}`}>{e}</button>
                                ))}
                                {isMe && <button onClick={() => handleDelete(msg.id)} className="text-red-500 bg-red-500/10 p-1.5 rounded-full hover:bg-red-500/20"><Trash2 size={14}/></button>}
                                <button onClick={() => setShowActionId(null)} className="text-gray-500 text-xs px-1">X</button>
                            </div>
                        )}

                        {!isMe && <div className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center border border-gray-700 shadow-sm"><Headphones size={12} className="text-bee-yellow" /></div>}
                        
                        <div 
                            onClick={() => setShowActionId(showActionId === msg.id ? null : msg.id)}
                            className={`cursor-pointer p-3 rounded-2xl text-sm leading-relaxed relative group shadow-md transition-all max-w-[80%] ${
                                isMe ? 'bg-bee-yellow text-black rounded-tr-none' : 'bg-gray-800 text-gray-200 rounded-tl-none border border-gray-700'
                            }`}
                        >
                            {msg.type === 'image' ? (
                                <img src={msg.text} alt="sent" onClick={(e) => { e.stopPropagation(); setSelectedImage(msg.text); }} className="w-full h-auto max-h-60 object-cover rounded-lg" loading="lazy"/>
                            ) : ( <span>{msg.text}</span> )}
                            
                            {msg.reaction && <div className="absolute -bottom-2 -right-1 bg-white border border-gray-200 rounded-full px-1 py-0.5 text-[10px] shadow-sm z-10 scale-110">{msg.reaction}</div>}
                            <span className={`text-[9px] block text-right mt-1 opacity-70 font-bold ${isMe ? 'text-black/60' : 'text-gray-500'}`}>{formatTime(msg.createdAt)}</span>
                        </div>
                    </div>
                );
            })}
            <div ref={scrollRef} />
        </div>

        {/* ★ FIX 2: Sticky Input Area (shrink-0) */}
        <form onSubmit={handleSendMessage} className="bg-gray-900 border-t border-gray-800 p-3 shrink-0 z-20 w-full">
            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
            <div className="flex items-center gap-2">
                <button type="button" onClick={() => fileInputRef.current.click()} disabled={uploading} className="bg-gray-800 text-gray-400 p-3 rounded-full hover:bg-gray-700 border border-gray-700 transition-colors shrink-0">
                    {uploading ? <Loader size={20} className="animate-spin text-bee-yellow" /> : <ImageIcon size={20} />}
                </button>
                <input 
                    type="text" 
                    placeholder="စာ ရေးပါ..." 
                    className="flex-1 bg-black border border-gray-700 text-white rounded-full px-5 py-3 outline-none focus:border-bee-yellow transition-all min-w-0" // min-w-0 ensures flex child shrinks properly
                    value={newMessage} 
                    onChange={(e) => setNewMessage(e.target.value)} 
                />
                <button type="submit" disabled={!newMessage.trim()} className="bg-bee-yellow text-black p-3 rounded-full hover:bg-yellow-400 shadow-lg shadow-bee-yellow/20 shrink-0"><Send size={20} /></button>
            </div>
        </form>

        {selectedImage && (
            <div className="absolute inset-0 z-50 bg-black/95 flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedImage(null)}>
                <button className="absolute top-4 right-4 bg-gray-800 text-white p-2 rounded-full border border-gray-600"><X size={24} /></button>
                <img src={selectedImage} alt="Full View" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" onClick={(e) => e.stopPropagation()} />
            </div>
        )}
      </div>
    </div>
  );
};

export default CustomerServicePage;