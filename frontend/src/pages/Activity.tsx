import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Activity as ActivityIcon, Receipt, CreditCard } from 'lucide-react';
import { formatINR } from '../utils/currency';

export const Activity = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivity = async () => {
    try {
      const [expRes, setRes] = await Promise.all([
        api.get('/expenses'),
        api.get('/settlements')
      ]);
      
      const expenses = expRes.data.map((e: any) => ({ ...e, type: 'expense', date: new Date(e.date) }));
      const settlements = setRes.data.map((s: any) => ({ ...s, type: 'settlement', date: new Date(s.date) }));
      
      const allItems = [...expenses, ...settlements].sort((a, b) => b.date.getTime() - a.date.getTime());
      setItems(allItems);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivity();
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      fetchActivity(); // refresh list
    } catch (err) {
      console.error(err);
      alert('Failed to delete expense');
    }
  };

  if (loading) return <div className="p-4 flex justify-center text-gray-500">Loading activity...</div>;

  return (
    <div className="w-full">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <ActivityIcon className="text-brand-600" size={28} /> Activity
      </h1>

      <div className="card p-0 overflow-hidden shadow-sm">
        {items.length === 0 ? (
          <div className="text-center py-12 px-4">
            <ActivityIcon size={48} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-500 font-medium">No activity to show.</p>
            <p className="text-sm text-gray-400 mt-1">Add an expense to see it here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((item, i) => (
              <li key={`${item.type}-${item.id}`} className="p-4 md:p-5 hover:bg-gray-50 transition-colors flex items-start gap-3 md:gap-4">
                {item.type === 'expense' ? (
                  <>
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner">
                      <Receipt size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{item.description}</p>
                      <p className="text-xs md:text-sm text-gray-500 mt-0.5 truncate">
                        {item.paidBy.id === user?.id ? 'You' : item.paidBy.name} paid <span className="font-medium text-gray-700">{formatINR(item.amount)}</span>
                      </p>
                      <p className="text-[10px] md:text-xs text-gray-400 mt-1 uppercase tracking-wider">{item.date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                    {item.paidBy.id !== user?.id && item.participants.some((p: any) => p.userId === user?.id) && (
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className="text-[10px] md:text-xs text-red-500 uppercase tracking-wider font-medium">you owe</p>
                        <p className="font-bold text-red-600 text-sm md:text-base">
                          {formatINR(item.participants.find((p: any) => p.userId === user?.id)?.amountOwed)}
                        </p>
                      </div>
                    )}
                    {item.paidBy.id === user?.id && (
                      <div className="flex flex-col items-end gap-2 flex-shrink-0 ml-2">
                        <div className="text-right">
                          <p className="text-[10px] md:text-xs text-green-500 uppercase tracking-wider font-medium">you lent</p>
                          <p className="font-bold text-green-600 text-sm md:text-base">
                            {formatINR(item.amount - (item.participants.find((p: any) => p.userId === user?.id)?.amountOwed || 0))}
                          </p>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                          className="text-xs text-red-500 hover:text-red-700 bg-red-50 px-2 py-1 rounded"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner">
                      <CreditCard size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {item.payer.id === user?.id ? 'You' : item.payer.name} paid {item.payee.id === user?.id ? 'you' : item.payee.name}
                      </p>
                      <p className="text-sm text-green-600 font-bold mt-0.5">{formatINR(item.amount)}</p>
                      <p className="text-[10px] md:text-xs text-gray-400 mt-1 uppercase tracking-wider">{item.date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
