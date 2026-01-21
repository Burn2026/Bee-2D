import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
// AuthProvider ကို import လုပ်ပါ
import { AuthProvider } from './context/AuthContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* App တစ်ခုလုံးကို AuthProvider နှင့် ပတ်ထားခြင်း */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>,
)