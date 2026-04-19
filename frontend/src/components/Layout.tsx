import React from 'react';
import { Link, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, UserPlus, LogOut, Activity, Plus, FileText } from 'lucide-react';

const Header = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-white border-b border-gray-200 p-4 sticky top-0 z-50 flex justify-between items-center md:hidden">
      <h1 className="text-xl font-bold text-brand-600 flex items-center gap-2">
        <FileText className="text-brand-600" /> 
        EquiSplit
      </h1>
      <button onClick={() => { logout(); navigate('/login'); }} className="text-gray-500 hover:text-red-600">
        <LogOut size={20} />
      </button>
    </header>
  );
};

const Sidebar = () => {
  const location = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const menu = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Friends', path: '/friends', icon: <UserPlus size={20} /> },
    { name: 'Groups', path: '/groups', icon: <Users size={20} /> },
    { name: 'Activity', path: '/activity', icon: <Activity size={20} /> },
  ];

  return (
    <div className="hidden md:flex w-64 bg-white border-r border-gray-200 flex-col h-screen fixed">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-brand-600 flex items-center gap-2">
          <FileText className="text-brand-600" /> 
          EquiSplit
        </h1>
      </div>
      <div className="flex-1 py-4">
        <ul>
          {menu.map((item) => (
            <li key={item.path} className="px-4 mb-2">
              <Link
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  location.pathname === item.path
                    ? 'bg-brand-50 text-brand-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {item.icon}
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="p-4 border-t border-gray-200">
        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg w-full transition-colors font-medium"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
};

const BottomNav = () => {
  const location = useLocation();

  const menu = [
    { name: 'Home', path: '/', icon: <LayoutDashboard size={24} /> },
    { name: 'Friends', path: '/friends', icon: <UserPlus size={24} /> },
    { name: 'Groups', path: '/groups', icon: <Users size={24} /> },
    { name: 'Activity', path: '/activity', icon: <Activity size={24} /> },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe z-50">
      <div className="flex justify-around items-center h-16">
        {menu.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
                isActive ? 'text-brand-600' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className={`${isActive ? 'bg-brand-50 p-1.5 rounded-xl' : ''} transition-all`}>
                {item.icon}
              </div>
              <span className={`text-[10px] font-medium ${isActive ? 'font-bold' : ''}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

const FloatingActionButton = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  if (location.pathname === '/add-expense') return null;

  return (
    <button
      onClick={() => navigate('/add-expense')}
      className="md:hidden fixed bottom-20 right-4 w-14 h-14 bg-brand-600 text-white rounded-full shadow-lg shadow-brand-500/30 flex items-center justify-center hover:bg-brand-700 active:scale-95 transition-all z-40"
    >
      <Plus size={28} />
    </button>
  );
};

const Layout = () => {
  return (
    <div className="flex min-h-screen bg-gray-50 flex-col md:flex-row">
      <Header />
      <Sidebar />
      <div className="flex-1 md:ml-64 w-full">
        {/* Padding bottom is needed on mobile for the bottom nav bar */}
        <div className="w-full max-w-5xl mx-auto p-4 md:p-8 pb-24 md:pb-8 min-h-screen">
          <Outlet />
        </div>
      </div>
      <FloatingActionButton />
      <BottomNav />
    </div>
  );
};

export default Layout;
