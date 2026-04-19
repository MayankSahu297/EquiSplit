import React, { useEffect, useState } from 'react';
import api from '../api';
import { UserPlus, User } from 'lucide-react';

export const Friends = () => {
  const [friends, setFriends] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [friendsRes, usersRes] = await Promise.all([
        api.get('/friends'),
        api.get('/users')
      ]);
      setFriends(friendsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    
    try {
      await api.post('/friends', { friendId: parseInt(selectedUserId) });
      setSelectedUserId('');
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to add friend');
    }
  };

  if (loading) return <div className="p-4 flex justify-center text-gray-500">Loading...</div>;

  const nonFriends = users.filter(u => !friends.some((f: any) => f.id === u.id));

  return (
    <div className="w-full pb-10">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <UserPlus className="text-brand-600 hidden md:block" size={28} /> Friends
      </h1>

      <div className="card p-4 md:p-6 mb-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold text-gray-900 mb-3">Add a Friend</h2>
        <form onSubmit={handleAddFriend} className="flex flex-col sm:flex-row gap-3">
          <select 
            className="input-field flex-1 text-base bg-gray-50 border-transparent focus:bg-white focus:border-brand-500"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            required
          >
            <option value="" disabled>Select user to add</option>
            {nonFriends.map(u => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
          <button type="submit" className="btn-primary flex items-center justify-center gap-2 py-3 sm:py-2">
            <UserPlus size={18} /> <span className="sm:hidden">Add Friend</span>
            <span className="hidden sm:inline">Add</span>
          </button>
        </form>
      </div>

      <div className="card p-0 shadow-sm border border-gray-100">
        <div className="p-4 md:p-6 border-b border-gray-100">
          <h2 className="text-lg md:text-xl font-bold text-gray-900">Your Friends</h2>
        </div>
        {friends.length === 0 ? (
          <div className="text-center py-10 px-4">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <User size={24} className="text-gray-400" />
            </div>
            <p className="text-gray-500 font-medium">You haven't added any friends yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {friends.map((f, i) => (
              <li key={i} className="p-4 md:p-6 flex justify-between items-center hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-lg shadow-inner">
                    {f.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{f.name}</p>
                    <p className="text-xs md:text-sm text-gray-500">{f.email}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
