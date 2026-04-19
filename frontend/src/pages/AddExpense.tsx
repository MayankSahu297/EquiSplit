import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Receipt, Check } from 'lucide-react';
import { formatINR } from '../utils/currency';

export const AddExpense = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [friendsRes, groupsRes] = await Promise.all([
          api.get('/friends'),
          api.get('/groups')
        ]);
        setFriends(friendsRes.data);
        setGroups(groupsRes.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  const handleToggleParticipant = (id: string) => {
    if (selectedParticipants.includes(id)) {
      setSelectedParticipants(selectedParticipants.filter(p => p !== id));
    } else {
      setSelectedParticipants([...selectedParticipants, id]);
    }
  };

  const handleGroupChange = (e: any) => {
    const groupId = e.target.value;
    setSelectedGroupId(groupId);
    if (groupId) {
      const group = groups.find(g => g.id.toString() === groupId);
      if (group) {
        const memberIds = group.members.map((m: any) => m.userId.toString()).filter((id: string) => id !== user?.id.toString());
        setSelectedParticipants(memberIds);
      }
    } else {
      setSelectedParticipants([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount || selectedParticipants.length === 0) {
      alert('Please fill all fields and select at least one person');
      return;
    }

    const totalPeople = selectedParticipants.length + 1;
    const splitAmount = parseFloat(amount) / totalPeople;
    
    const participantsData = [
      { userId: user?.id, amountOwed: splitAmount },
      ...selectedParticipants.map(id => ({ userId: parseInt(id), amountOwed: splitAmount }))
    ];

    try {
      await api.post('/expenses', {
        description,
        amount: parseFloat(amount),
        groupId: selectedGroupId ? parseInt(selectedGroupId) : undefined,
        splitMethod: 'EQUAL',
        participants: participantsData
      });
      navigate(-1);
    } catch (err) {
      console.error(err);
      alert('Failed to add expense');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto pb-10">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="text-gray-500 md:hidden p-2 -ml-2">
           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Receipt className="text-brand-600 hidden md:block" size={28} /> Add Expense
        </h1>
      </div>

      <div className="card shadow-sm border border-gray-100">
        <form onSubmit={handleSubmit} className="p-4 md:p-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Description</label>
            <input 
              type="text" 
              placeholder="Dinner, Taxi, Rent..." 
              className="input-field text-base md:text-lg bg-gray-50 border-transparent focus:bg-white focus:border-brand-500 transition-colors py-3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Amount</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-gray-500 font-medium text-lg">₹</span>
              </div>
              <input 
                type="number" 
                step="0.01"
                min="0.01"
                placeholder="0.00" 
                className="input-field pl-9 text-xl md:text-2xl font-bold bg-gray-50 border-transparent focus:bg-white focus:border-brand-500 transition-colors py-3"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Group (Optional)</label>
            <select className="input-field bg-gray-50 border-transparent focus:bg-white focus:border-brand-500 transition-colors py-3" value={selectedGroupId} onChange={handleGroupChange}>
              <option value="">No Group</option>
              {groups.map(g => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Split With</label>
            {!selectedGroupId && friends.length === 0 ? (
              <div className="p-4 bg-yellow-50 text-yellow-800 rounded-xl text-sm border border-yellow-100">
                You need to add friends first.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {!selectedGroupId && friends.map(f => (
                  <label key={f.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${selectedParticipants.includes(f.id.toString()) ? 'bg-brand-50 border-brand-200' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                    <input 
                      type="checkbox" 
                      className="hidden"
                      checked={selectedParticipants.includes(f.id.toString())}
                      onChange={() => handleToggleParticipant(f.id.toString())}
                    />
                    <div className={`w-5 h-5 rounded flex items-center justify-center border ${selectedParticipants.includes(f.id.toString()) ? 'bg-brand-600 border-brand-600' : 'border-gray-300 bg-white'}`}>
                      {selectedParticipants.includes(f.id.toString()) && <Check size={14} className="text-white" />}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-xs">
                        {f.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-gray-800">{f.name}</span>
                    </div>
                  </label>
                ))}
                {selectedGroupId && selectedParticipants.map(id => {
                  const friend = friends.find(f => f.id.toString() === id);
                  const group = groups.find(g => g.id.toString() === selectedGroupId);
                  const member = group?.members.find((m: any) => m.userId.toString() === id);
                  const name = friend?.name || member?.user?.name || `User ${id}`;
                  return (
                    <div key={id} className="flex items-center gap-3 p-3 bg-brand-50 border border-brand-100 rounded-xl">
                      <div className="w-5 h-5 rounded flex items-center justify-center border bg-brand-600 border-brand-600">
                        <Check size={14} className="text-white" />
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-xs">
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-800">{name}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {amount && selectedParticipants.length > 0 && (
            <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center text-green-800 text-sm md:text-base mt-2">
              Split equally: You paid <span className="font-bold">{formatINR(parseFloat(amount))}</span> and everyone owes <span className="font-bold">{formatINR(parseFloat(amount) / (selectedParticipants.length + 1))}</span>
            </div>
          )}

          <div className="pt-6 mt-4">
            <button type="submit" className="btn-primary w-full py-3.5 text-base md:text-lg rounded-xl shadow-md shadow-brand-500/20 active:scale-[0.98] transition-transform">Save Expense</button>
          </div>
        </form>
      </div>
    </div>
  );
};
