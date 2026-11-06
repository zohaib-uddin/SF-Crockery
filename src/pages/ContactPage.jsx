import React, { useState } from 'react';
import { Phone, Mail, MapPin, MessageSquare, CheckCircle, Clock, Send } from 'lucide-react';

export const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: '', email: '', subject: '', message: '' });
    }, 4000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Page Header */}
      <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-red-600">
          Get in Touch
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          Contact SM Crockery
        </h1>
        <p className="text-xs sm:text-sm text-gray-600">
          Have an inquiry regarding dinner sets, bulk catering supplies, or order status? We are here to assist.
        </p>
      </div>

      {/* Two-Column Layout on Desktop: Left Contact Form, Right Contact Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Side (Col-span 7): Contact Form */}
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Send Us a Message</h2>
          <p className="text-xs text-gray-500 mb-6">
            Fill out the form below and our customer support desk will respond promptly.
          </p>

          {submitted ? (
            <div className="p-8 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-3 animate-in fade-in">
              <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-base font-bold text-emerald-950">Message Sent Successfully!</h3>
              <p className="text-xs text-emerald-700 max-w-md mx-auto">
                Thank you for contacting SM Crockery, <strong>{formData.name}</strong>. A support executive will reach out to your email shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Tariq Mehmood"
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="tariq@example.com"
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="e.g. Order Delivery Query / Ceramic Dinnerware Inquiry"
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Message *
                </label>
                <textarea
                  required
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Describe your question, request, or feedback in detail..."
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all resize-y"
                />
              </div>

              {/* Send Message Button */}
              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-[0.99]"
              >
                <span>Send Message</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>

        {/* Right Side (Col-span 5): Contact Information with Icons */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 sm:p-7 space-y-6 shadow-2xs">
            <h3 className="text-base font-bold text-gray-950 uppercase tracking-wide border-b border-gray-200 pb-3">
              Contact Information
            </h3>

            {/* Phone Number */}
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center shrink-0 mt-0.5">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Phone Number</h4>
                <a href="tel:02138381018" className="text-sm font-bold text-red-600 hover:underline block mt-0.5">
                  021-38381018
                </a>
                <p className="text-[11px] text-gray-500 mt-0.5">Customer helpline for calls</p>
              </div>
            </div>

            {/* Email Address */}
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center shrink-0 mt-0.5">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Email Address</h4>
                <a href="mailto:support@smcrockery.pk" className="text-sm font-semibold text-gray-900 hover:text-red-600 transition-colors block mt-0.5">
                  support@smcrockery.pk
                </a>
                <p className="text-[11px] text-gray-500 mt-0.5">For corporate quotes and inquiries</p>
              </div>
            </div>

            {/* Physical Address */}
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Physical Address</h4>
                <p className="text-xs text-gray-800 font-medium leading-relaxed mt-0.5">
                  Dhedhi Business Avenue, SITE AREA, Karachi, Sindh, Pakistan
                </p>
              </div>
            </div>

            {/* WhatsApp */}
            <div className="flex items-start gap-3.5 pt-2 border-t border-gray-200">
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">WhatsApp Support</h4>
                <a
                  href="https://wa.me/923057157770"
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-bold text-emerald-700 hover:underline block mt-0.5"
                >
                  +92-305-7157770
                </a>
                <p className="text-[11px] text-gray-500 mt-0.5">Quick order tracking and instant photos</p>
              </div>
            </div>

            {/* Working Hours */}
            <div className="flex items-start gap-3.5 pt-2 border-t border-gray-200">
              <div className="w-9 h-9 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Business Hours</h4>
                <p className="text-xs text-gray-700 mt-0.5">
                  Monday – Saturday: 10:00 AM – 7:00 PM <br />
                  <span className="text-gray-500">Sunday: Closed (Online orders open 24/7)</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ContactPage;
