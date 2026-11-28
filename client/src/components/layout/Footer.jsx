import React from 'react';
import { MapPin, Phone } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Footer = () => {
  const { setActiveTab, setSelectedCategory, setSelectedStore, setIsEmergencyModalOpen, selectedVillage } =
    useApp();

  const navigateCategory = (cat) => {
    setSelectedCategory(cat);
    setSelectedStore(null);
    setActiveTab('marketplace');
  };

  return (
    <footer className="bg-slate-900 text-slate-300 pt-14 pb-8 border-t border-slate-800 mt-16">
      <div className="container">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <img src="/logo.svg" alt="CommunityCart" className="w-9 h-9 rounded-lg" />
              <span className="text-xl font-extrabold text-white">CommunityCart</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              A unified digital platform for rural and semi-urban communities connecting local
              commerce, healthcare access, civic grievance tracking, and emergency assistance.
            </p>
          </div>

          {/* Commerce */}
          <div>
            <h4 className="text-white text-sm font-bold mb-4 uppercase tracking-wider">
              Commerce &amp; Essentials
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigateCategory('food')}
                  className="hover:text-white transition-colors text-left"
                >
                  Food &amp; Daily Mess Meals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateCategory('grocery')}
                  className="hover:text-white transition-colors text-left"
                >
                  Kirana Provisions &amp; Produce
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateCategory('pharmacy')}
                  className="hover:text-white transition-colors text-left"
                >
                  Medicines &amp; Pharmacy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="hover:text-white transition-colors text-left"
                >
                  Track Active Orders
                </button>
              </li>
            </ul>
          </div>

          {/* Civic Engagement */}
          <div>
            <h4 className="text-white text-sm font-bold mb-4 uppercase tracking-wider">
              Civic Engagement
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('complaints')}
                  className="hover:text-white transition-colors text-left"
                >
                  Panchayat Grievance Tracker
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('events')}
                  className="hover:text-white transition-colors text-left"
                >
                  Health Camps &amp; Outreach Drives
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsEmergencyModalOpen(true)}
                  className="hover:text-white transition-colors text-left"
                >
                  Emergency SOS Helpdesk
                </button>
              </li>
            </ul>
          </div>

          {/* Emergency Helplines */}
          <div>
            <h4 className="text-white text-sm font-bold mb-4 uppercase tracking-wider">
              Emergency Helplines
            </h4>
            <div className="flex flex-col gap-3 text-sm">
              <a
                href="tel:108"
                className="flex items-center gap-2 text-red-400 hover:text-red-300 font-semibold"
              >
                <Phone size={15} />
                <span>National Ambulance: 108</span>
              </a>
              <a
                href="tel:112"
                className="flex items-center gap-2 text-red-300 hover:text-red-200 font-semibold"
              >
                <Phone size={15} />
                <span>Police &amp; Law Helpline: 112</span>
              </a>
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin size={15} />
                <span>{selectedVillage || 'All Connected Panchayats'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex items-center justify-between flex-wrap gap-3 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} CommunityCart.</div>
          <div>Unified Rural Commerce &amp; Civic Platform</div>
        </div>
      </div>
    </footer>
  );
};
