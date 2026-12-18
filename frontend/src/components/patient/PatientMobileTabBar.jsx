import React from 'react';
import { Home, Search, Star, Calendar, User, IdCard } from 'lucide-react';

const PatientMobileTabBar = ({ currentView, onNavigate, isLoggedIn, isRTL, t }) => {
  const tabClass = (view, accent = 'blue') => {
    const isActive = currentView === view;
    const activeColor =
      accent === 'amber' && isActive
        ? 'text-amber-500'
        : isActive
          ? 'text-[#4e9e2f]'
          : 'text-slate-400';

    return `patient-bottom-tab-bar__tab ${isActive ? 'is-active' : ''} ${activeColor}`;
  };

  return (
    <nav
      className={`patient-bottom-tab-bar lg:hidden ${isRTL ? 'rtl' : ''}`}
      aria-label="Patient navigation"
    >
      <div className="patient-bottom-tab-bar__track">
        <div className={`patient-bottom-tab-bar__inner ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={tabClass('home')}
            aria-current={currentView === 'home' ? 'page' : undefined}
          >
            <Home className="patient-bottom-tab-bar__icon" strokeWidth={currentView === 'home' ? 2.5 : 2} />
            <span className="patient-bottom-tab-bar__label">{t.home}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('doctors')}
            className={tabClass('doctors')}
            aria-current={currentView === 'doctors' ? 'page' : undefined}
          >
            <Search className="patient-bottom-tab-bar__icon" strokeWidth={currentView === 'doctors' ? 2.5 : 2} />
            <span className="patient-bottom-tab-bar__label">{t.doctors}</span>
          </button>

          {!isLoggedIn && (
            <button
              type="button"
              onClick={() => onNavigate('top-rated')}
              className={tabClass('top-rated', 'amber')}
              aria-current={currentView === 'top-rated' ? 'page' : undefined}
            >
              <Star className="patient-bottom-tab-bar__icon" strokeWidth={currentView === 'top-rated' ? 2.5 : 2} />
              <span className="patient-bottom-tab-bar__label">{t.eliteMobile}</span>
            </button>
          )}

          {isLoggedIn && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('appointments')}
                className={tabClass('appointments')}
                aria-current={currentView === 'appointments' ? 'page' : undefined}
              >
                <Calendar className="patient-bottom-tab-bar__icon" strokeWidth={currentView === 'appointments' ? 2.5 : 2} />
                <span className="patient-bottom-tab-bar__label">{t.appointments}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('passport')}
                className={tabClass('passport')}
                aria-current={currentView === 'passport' ? 'page' : undefined}
              >
                <IdCard className="patient-bottom-tab-bar__icon" strokeWidth={currentView === 'passport' ? 2.5 : 2} />
                <span className="patient-bottom-tab-bar__label">{t.passport}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className={tabClass('profile')}
                aria-current={currentView === 'profile' ? 'page' : undefined}
              >
                <User className="patient-bottom-tab-bar__icon" strokeWidth={currentView === 'profile' ? 2.5 : 2} />
                <span className="patient-bottom-tab-bar__label">{t.profile}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default PatientMobileTabBar;
