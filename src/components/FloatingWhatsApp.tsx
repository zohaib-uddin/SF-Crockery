import React, { useState } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';

export const FloatingWhatsApp: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const encoded = encodeURIComponent(message || 'Hello SM Crockery! I have a question about your kitchenware products.');
    window.open(`https://wa.me/923057157770?text=${encoded}`, '_blank');
    setMessage('');
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {/* Chat Popover */}
      {isOpen && (
        <div className="mb-3 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden animate-in slide-in-from-bottom-3 duration-200">
          {/* Header */}
          <div className="bg-[#075E54] text-white p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm">
                SM
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight">SM Crockery Support</h4>
                <p className="text-[10px] text-emerald-200">Usually replies in minutes</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white p-1"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Chat Body */}
          <div className="p-3.5 bg-[#ECE5DD]/40 text-xs text-gray-800 space-y-2.5">
            <div className="bg-white p-2.5 rounded-lg shadow-xs max-w-[90%] leading-relaxed">
              Hello! 👋 Welcome to SM Crockery. How can we help you find the best kitchen & dining accessories today?
            </div>
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-gray-100 flex gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 text-xs px-3 py-1.5 border border-gray-200 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="bg-[#25D366] hover:bg-[#20ba5a] text-white p-2 rounded-full transition-colors cursor-pointer"
              aria-label="Send WhatsApp Message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-13 h-13 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer relative"
        aria-label="Chat with SM Crockery on WhatsApp"
        title="WhatsApp Support: +92-305-7157770"
      >
        <MessageCircle className="w-7 h-7 fill-white" />
        <span className="sr-only">WhatsApp Support</span>
      </button>
    </div>
  );
};
