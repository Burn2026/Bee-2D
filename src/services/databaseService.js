// src/services/databaseService.js
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, setDoc } from "firebase/firestore";

// ငွေသွင်းရန် တောင်းဆိုမှု ပေးပို့ခြင်း
export const submitDeposit = async (userId, data) => {
  return await addDoc(collection(db, "deposits"), {
    userId,
    ...data,
    status: "pending",
    createdAt: serverTimestamp()
  });
};

// User အချက်အလက် အသစ်သိမ်းခြင်း (Register တွင် သုံးရန်)
export const createUserData = async (userId, username, phone) => {
  return await setDoc(doc(db, "users", userId), {
    username,
    phone,
    balance: 0,
    createdAt: serverTimestamp()
  });
};