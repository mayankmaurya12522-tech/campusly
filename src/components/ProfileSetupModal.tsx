import React, { useRef, useState } from 'react';
import { Camera, X, ShieldCheck } from 'lucide-react';
import type { PublicUser, PrivateUser } from '../types/campus';
import { Avatar } from './Avatar';
import { validateDisplayName, validateUsername, validateUploadFile } from '../utils/validation';

const BRANCHES = ['IT', 'CSE', 'ECE', 'EEE', 'Mechanical', 'Civil', 'Biotech', 'AI & DS'];
const COURSES = ['B.Tech', 'M.Tech', 'BCA', 'MCA', 'B.Sc', 'MBA'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

interface ProfileSetupModalProps {
  user: PublicUser;
  privateData: PrivateUser;
  isOnboarding?: boolean;
  onClose: () => void;
  onSave: (publicPatch: Partial<PublicUser>, privatePatch: Partial<PrivateUser>) => Promise<void> | void;
}

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  user,
  privateData,
  isOnboarding = false,
  onClose,
  onSave,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [collegeName, setCollegeName] = useState(user.collegeName);
  const [branch, setBranch] = useState(user.branch);
  const [course, setCourse] = useState(user.course);
  const [year, setYear] = useState(user.year);
  const [semester, setSemester] = useState(user.semester);
  const [bio, setBio] = useState(user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [collegeEmail, setCollegeEmail] = useState(privateData.collegeEmail || '');
  const [collegeIdNumber, setCollegeIdNumber] = useState(privateData.collegeIdNumber || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.valid || !file.type.startsWith('image/')) {
      setError('Select a JPG, PNG, or WebP image under 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const nameCheck = validateDisplayName(displayName);
    if (!nameCheck.valid) {
      setError(nameCheck.error || 'Invalid name.');
      return;
    }
    const userCheck = validateUsername(username);
    if (!userCheck.valid) {
      setError(userCheck.error || 'Invalid username.');
      return;
    }
    if (!collegeName.trim()) {
      setError('Enter your college or university name.');
      return;
    }
    setSaving(true);
    try {
      await onSave(
        {
          displayName: nameCheck.trimmed,
          username: userCheck.normalized,
          collegeName: collegeName.trim().slice(0, 120),
          branch,
          course,
          year,
          semester,
          bio: bio.trim().slice(0, 240),
          avatarUrl: avatarUrl || undefined,
        },
        {
          collegeEmail: collegeEmail.trim().slice(0, 120),
          collegeIdNumber: collegeIdNumber.trim().slice(0, 40),
        }
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isOnboarding ? 'Complete your student profile' : 'Edit student profile'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="animate-cc-in w-full max-w-xl rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isOnboarding ? 'Complete your CampusConnect profile' : 'Edit student profile'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phone numbers and college ID details remain strictly private.
            </p>
          </div>
          {!isOnboarding && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile editor"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50"
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-4">
            <Avatar name={displayName || 'Student'} src={avatarUrl} size="xl" />
            <div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-[#1F2631] hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                Upload photo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                JPG, PNG, or WebP · Max 10 MB
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Unique username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="yourname_it.26"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              College / University name
            </label>
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Branch
              </label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {BRANCHES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Course
              </label>
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {COURSES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Year
              </label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {YEARS.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Semester
              </label>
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
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Short bio
            </label>
            <textarea
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Clubs, interests, subjects you're studying..."
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mb-3">
              <ShieldCheck className="w-3.5 h-3.5 text-[#3B4CCA] dark:text-[#6E7FF3]" />
              Optional private verification (hidden from public directory)
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="email"
                placeholder="College email (e.g. name@college.edu)"
                value={collegeEmail}
                onChange={(e) => setCollegeEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="College Roll / ID number"
                value={collegeIdNumber}
                onChange={(e) => setCollegeIdNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            {!isOnboarding && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {saving ? 'Saving...' : isOnboarding ? 'Save & Enter CampusConnect' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
