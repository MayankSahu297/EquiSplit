import React, { useEffect, useState } from 'react';
import api from '../api';
import { Users, Plus } from 'lucide-react';

export const Groups = () => {
  const [groups, setGroups] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [groupsRes, friendsRes] = await Promise.all([
        api.get('/groups'),
        api.get('/friends')
      ]);
      setGroups(groupsRes.data);
      setFriends(friendsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/groups', {
        name,
        description,
        memberIds: selectedMembers.map(Number)
      });
      setShowForm(false);
      setName('');
      setDescription('');
      setSelectedMembers([]);
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to create group');
    }
  };

  const handleMemberToggle = (id: string) => {
    if (selectedMembers.includes(id)) {
      setSelectedMembers(selectedMembers.filter(m => m !== id));
    } else {
      setSelectedMembers([...selectedMembers, id]);
    }
  };

  if (loading) return <div className="p-4 flex justify-center text-gray-500">Loading...</div>;

  return (
    <div className="w-full pb-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Users className="text-brand-600 hidden md:block" size={28} /> Groups
        </h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-1.5 px-3 py-2 text-sm md:text-base">
          <Plus size={18} /> <span className="hidden sm:inline">New Group</span>
        </button>
      </div>

      {showForm && (
        <div className="card p-4 md:p-6 mb-6 bg-brand-50 border-brand-200 shadow-sm">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4">Create New Group</h2>
          <form onSubmit={handleCreateGroup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Group Name</label>
              <input type="text" required className="input-field py-2.5 bg-white" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Description (Optional)</label>
              <input type="text" className="input-field py-2.5 bg-white" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Add Members</label>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                {friends.length === 0 ? <p className="text-sm text-gray-500 bg-white p-3 rounded-lg">Add friends first to invite them.</p> : null}
                {friends.map(f => (
                  <label key={f.id} className="flex items-center gap-3 bg-white px-3 py-2.5 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-brand-600 rounded"
                      checked={selectedMembers.includes(f.id.toString())}
                      onChange={() => handleMemberToggle(f.id.toString())}
                    />
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-xs">
                        {f.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium">{f.name}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="btn-primary px-4 py-2 text-sm">Create Group</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {groups.map(g => (
          <div key={g.id} className="card p-5 hover:shadow-md transition-shadow cursor-pointer border border-gray-100 shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold shadow-inner flex-shrink-0">
                <Users size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-gray-900 truncate">{g.name}</h3>
                <p className="text-xs text-gray-500 font-medium">{g.members.length} members</p>
              </div>
            </div>
            {g.description && <p className="text-gray-600 text-sm mb-4 line-clamp-2">{g.description}</p>}
            <div className="flex -space-x-2 overflow-hidden mt-auto">
              {g.members.slice(0, 5).map((m: any, i: number) => (
                <div key={i} className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">
                  {m.user.name.charAt(0).toUpperCase()}
                </div>
              ))}
              {g.members.length > 5 && (
                <div className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600">
                  +{g.members.length - 5}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {groups.length === 0 && !showForm && (
        <div className="text-center py-12 px-4 text-gray-500">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users size={28} className="text-gray-400" />
          </div>
          <p className="font-medium text-gray-900">You are not part of any groups.</p>
          <p className="text-sm mt-1">Create one to start splitting with multiple people.</p>
        </div>
      )}
    </div>
  );
};
