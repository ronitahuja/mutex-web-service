import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import type { PracticeUser, RecruiterUser } from '../../types';
import { BrandLogo } from '../BrandLogo';

export const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const displayName = user
    ? (user as PracticeUser).name || (user as RecruiterUser).name
    : '';

  const dashboardPath =
    user?.role === 'RECRUITER' ? '/recruiter' : '/practice';

  return (
    <nav className="navbar" role="navigation" aria-label="Main navigation">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" aria-label="Mutex home">
          <div className="navbar-logo">
            <BrandLogo />
          </div>
          <span className="navbar-brand-name">mutex</span>
        </Link>

        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <Link to={dashboardPath} className="navbar-link">
                Dashboard
              </Link>
              <div className="navbar-user">
                <div className="navbar-avatar" aria-label={`User: ${displayName}`}>
                  <User size={16} />
                </div>
                <span className="navbar-username">{displayName}</span>
              </div>
              <button
                className="navbar-logout"
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/signup/practice" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};
