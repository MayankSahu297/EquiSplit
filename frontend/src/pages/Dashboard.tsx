import React, { useEffect, useState } from 'react';
import api from '../api';
import { ArrowUpRight, ArrowDownLeft, DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR } from '../utils/currency';

export const Dashboard = () => {
  const [data, setData] = useState({ totalBalance: 0, iOwe: 0, owedToMe: 0 });
  const [balances, setBalances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, balRes] = await Promise.all([
          api.get('/dashboard'),
          api.get('/balances')
        ]);
        setData(dashRes.data);
        setBalances(balRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-4 flex justify-center text-gray-500">Loading dashboard...</div>;

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Dashboard</h1>
        <div className="hidden md:flex gap-4">
          <Link to="/add-expense" className="btn-primary flex items-center gap-2">
            <DollarSign size={18} /> Add an Expense
          </Link>
          <Link to="/settle-up" className="btn-secondary flex items-center gap-2">
            Settle Up
          </Link>
        </div>
        <div className="md:hidden">
          <Link to="/settle-up" className="btn-secondary text-sm px-3 py-1.5 flex items-center gap-1">
            Settle Up
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6 mb-6">
        <div className="card p-4 md:p-6 col-span-2 md:col-span-1 border-t-4 border-t-brand-500">
          <h3 className="text-gray-500 font-medium text-xs md:text-sm mb-1 md:mb-2 uppercase tracking-wider">Total Balance</h3>
          <div className={`text-2xl md:text-3xl font-bold ${data.totalBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatINR(Math.abs(data.totalBalance))}
            <span className="text-xs md:text-sm font-normal ml-2 text-gray-500 block md:inline mt-1 md:mt-0">
              {data.totalBalance >= 0 ? 'in positive' : 'in negative'}
            </span>
          </div>
        </div>
        
        <div className="card p-4 md:p-6 border-l-4 border-red-500">
          <div className="flex items-center gap-1 md:gap-2 text-gray-500 font-medium text-xs md:text-sm mb-1 md:mb-2 uppercase tracking-wider">
            <ArrowDownLeft className="text-red-500" size={16} />
            You Owe
          </div>
          <div className="text-xl md:text-3xl font-bold text-gray-900">
            {formatINR(data.iOwe)}
          </div>
        </div>

        <div className="card p-4 md:p-6 border-l-4 border-green-500">
          <div className="flex items-center gap-1 md:gap-2 text-gray-500 font-medium text-xs md:text-sm mb-1 md:mb-2 uppercase tracking-wider">
            <ArrowUpRight className="text-green-500" size={16} />
            You are Owed
          </div>
          <div className="text-xl md:text-3xl font-bold text-gray-900">
            {formatINR(data.owedToMe)}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-4 md:p-6 border-b border-gray-100">
          <h2 className="text-lg md:text-xl font-bold text-gray-900">Your Balances</h2>
        </div>
        <div className="p-0">
          {balances.length === 0 ? (
            <div className="text-center py-10 px-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <DollarSign size={24} className="text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">You are all settled up!</p>
              <p className="text-sm text-gray-400 mt-1">No pending balances with friends.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {balances.map((b, i) => (
                <li key={i} className="p-4 md:p-6 flex justify-between items-center hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3 md:gap-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-lg shadow-inner">
                      {b.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{b.user.name}</p>
                      <p className={`text-xs font-medium ${b.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {b.amount > 0 ? 'owes you' : 'you owe'}
                      </p>
                    </div>
                  </div>
                  <div className={`text-lg md:text-xl font-bold ${b.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatINR(Math.abs(b.amount))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
