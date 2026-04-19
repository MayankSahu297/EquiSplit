import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { CreditCard, ArrowRight } from 'lucide-react';
import { formatINR } from '../utils/currency';

export const SettleUp = () => {
  const navigate = useNavigate();
  const [balances, setBalances] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBalances = async () => {
      try {
        const res = await api.get('/balances');
        setBalances(res.data.filter((b: any) => b.amount < 0));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchBalances();
  }, []);

  const handleUserChange = (e: any) => {
    const id = e.target.value;
    setSelectedUserId(id);
    const balance = balances.find(b => b.user.id.toString() === id);
    if (balance) {
      setAmount(Math.abs(balance.amount).toFixed(2));
    } else {
      setAmount('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !amount) return;

    try {
      await api.post('/settlements', {
        payeeId: parseInt(selectedUserId),
        amount: parseFloat(amount)
      });
      navigate('/');
    } catch (err) {
      console.error(err);
      alert('Failed to record settlement');
    }
  };

  if (loading) return <div className="p-4 flex justify-center text-gray-500">Loading...</div>;

  return (
    <div className="w-full max-w-xl mx-auto pb-10">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="text-gray-500 md:hidden p-2 -ml-2">
           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2">
          <CreditCard className="text-brand-600 hidden md:block" size={28} /> Settle Up
        </h1>
      </div>

      <div className="card shadow-sm border border-gray-100 p-4 md:p-8">
        {balances.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CreditCard size={28} className="text-gray-400" />
            </div>
            <p className="text-gray-900 font-medium text-lg">You don't owe anyone!</p>
            <p className="text-gray-500 text-sm mt-1">Your balance is clear.</p>
            <button onClick={() => navigate('/')} className="btn-primary mt-6 w-full md:w-auto py-3 md:py-2">Go to Dashboard</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Who are you paying?</label>
              <select className="input-field text-base md:text-lg bg-gray-50 border-transparent focus:bg-white focus:border-brand-500 transition-colors py-3" value={selectedUserId} onChange={handleUserChange} required>
                <option value="" disabled>Select person</option>
                {balances.map((b: any) => (
                  <option key={b.user.id} value={b.user.id}>
                    {b.user.name} (You owe {formatINR(Math.abs(b.amount))})
                  </option>
                ))}
              </select>
            </div>

            {selectedUserId && (
              <div className="flex items-center justify-center gap-4 my-8 bg-gray-50 p-6 rounded-2xl border border-gray-100">
                <div className="flex flex-col items-center">
                  <div className="w-14 h-14 rounded-full bg-gray-200 flex items-center justify-center mb-2 shadow-inner font-bold text-gray-500">
                    Y
                  </div>
                  <span className="text-sm font-medium text-gray-600">You</span>
                </div>
                
                <div className="flex flex-col items-center justify-center px-2">
                  <ArrowRight className="text-brand-500 mb-1" size={24} />
                  <span className="text-[10px] uppercase font-bold text-brand-500 tracking-wider">Pay</span>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="w-14 h-14 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center mb-2 shadow-inner font-bold text-lg">
                    {balances.find(b => b.user.id.toString() === selectedUserId)?.user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-bold text-gray-900 truncate max-w-[80px]">
                    {balances.find(b => b.user.id.toString() === selectedUserId)?.user.name.split(' ')[0]}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Amount</label>
              <div className="relative flex items-center justify-center">
                <span className="absolute left-4 text-gray-400 font-medium text-xl">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input-field pl-10 text-2xl md:text-3xl font-bold bg-gray-50 border-transparent focus:bg-white focus:border-brand-500 transition-colors py-4 rounded-xl"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="pt-4 mt-2">
              <button type="submit" className="btn-primary w-full py-3.5 text-base md:text-lg rounded-xl shadow-md shadow-brand-500/20 active:scale-[0.98] transition-transform">Record Payment</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
