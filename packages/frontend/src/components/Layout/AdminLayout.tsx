import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '../../contexts/AuthContext';
import { NAVIGATION } from '../../constants';

export const AdminLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSidebarToggle = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header 
          onSidebarToggle={handleSidebarToggle}
          onLogout={handleLogout}
          user={user || undefined}
        />
        
        {/* Main Content Area */}
        <main 
          className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6"
          style={{
            marginLeft: sidebarCollapsed ? '64px' : `${NAVIGATION.SIDEBAR_WIDTH}px`,
            transition: 'margin-left 0.3s ease',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};
