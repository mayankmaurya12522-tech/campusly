import React, { useState } from 'react';
import { X, Users, Check } from 'lucide-react';
import type { PublicUser } from '../types/campus';
import { Avatar } from './Avatar';

interface CreateGroupModalProps {
  users: PublicUser[];
  currentUserId: string;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    description: string;
    department: string;
    semester: string;
    memberIds: string[];
    adminOnly: boolean;
  }) => Promise<void> | void;
}

const DEPARTMENTS = ['IT', 'CSE', 'ECE', 'EEE', 'Mechanical', 'All Departments'];
const SEMESTERS = ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'];

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  users,
  currentUserId,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('IT');
  const [semester, setSemester] = useState('Semester 2');
  const [adminOnly, setAdminOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  const candidates = users.filter((u) => u.uid !== currentUserId);

  const toggle = (uid: string) => {
    setSelectedIds((prev) => (prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter a group name (at least 2 characters).');
      return;
    }
    await onCreate({
      name: name.trim(),
      description: description.trim(),
      department,
      semester,
      memberIds: selectedIds,
      adminOnly,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create new group"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="animate-cc-in w-full max-w-md rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Create College Group</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create group modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="group-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Group name
            </label>
            <input
              id="group-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AI Study Lab or Hostel Block C"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <div>
            <label htmlFor="group-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              id="group-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this group for?"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {SEMESTERS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Add classmates ({selectedIds.length} selected)
            </p>
            <div className="max-h-40 overflow-y-auto cc-scroll space-y-1">
              {candidates.map((u) => {
                const picked = selectedIds.includes(u.uid);
                return (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => toggle(u.uid)}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors ${
                      picked ? 'bg-[#EEF0FF] dark:bg-[#1E2438]' : 'hover:bg-slate-50 dark:hover:bg-[#1C222E]'
                    }`}
                  >
                    <Avatar name={u.displayName} src={u.avatarUrl} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{u.displayName}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        @{u.username} · {u.branch}
                      </p>
                    </div>
                    {picked && <Check className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 pt-1">
            <input
              type="checkbox"
              checked={adminOnly}
              onChange={(e) => setAdminOnly(e.target.checked)}
              className="rounded border-slate-300"
            />
            Admin-only messaging mode (ideal for official announcements)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium"
            >
              Create Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
