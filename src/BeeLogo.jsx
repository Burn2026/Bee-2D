import React from 'react';

const BeeLogo = ({ className = "w-10 h-10" }) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
        {/* B စာလုံးပုံစံ ပျား Logo */}
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M70 20C70 20 90 10 95 30C100 50 80 50 80 50" stroke="#FFD700" strokeWidth="4" fill="white" fillOpacity="0.8"/>
            <path d="M70 50C70 50 95 50 95 70C95 90 75 80 70 70" stroke="#FFD700" strokeWidth="4" fill="white" fillOpacity="0.8"/>
            <path d="M30 20H50C65 20 65 45 50 45H30V20Z" fill="#FFD700"/>
            <path d="M30 45H55C75 45 75 80 55 80H30V45Z" fill="#FFD700"/>
            <rect x="30" y="30" width="25" height="5" fill="black"/>
            <rect x="30" y="60" width="30" height="5" fill="black"/>
            <circle cx="40" cy="30" r="3" fill="black"/>
        </svg>
        <span className="ml-2 font-bold text-bee-yellow text-xl">Bee 2D</span>
    </div>
  );
};

export default BeeLogo;