/**
 * User Management Form - Superadmin only
 * CRUD for user accounts
 */

import { useState } from 'react';
import { Users, Plus, Trash2, Edit3, Save, Shield, UserCheck, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole, ROLE_LABELS, ROLE_COLORS } from '../../types/authTypes';

const ROLE_ICONS: Record<UserRole, typeof Shield> = {
    superadmin: Shield,
    admin: UserCheck,
    user: User,
};

const UserManagementForm = () => {
    const { users, currentUser, addUser, updateUser, removeUser } = useAuth();

    // Add user form
    const [showAddForm, setShowAddForm] = useState(false);
    const [newUsername, setNewUsername] = useState('');
    const [newPin, setNewPin] = useState('');
    const [newRole, setNewRole] = useState<UserRole>('user');
    const [addError, setAddError] = useState('');

    // Edit state
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editUsername, setEditUsername] = useState('');
    const [editPin, setEditPin] = useState('');
    const [editRole, setEditRole] = useState<UserRole>('user');
    const [editError, setEditError] = useState('');

    // General feedback
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const handleAdd = async () => {
        setAddError('');
        const result = await addUser(newUsername, newPin, newRole);
        if (result.success) {
            setShowAddForm(false);
            setNewUsername('');
            setNewPin('');
            setNewRole('user');
            setFeedback({ type: 'success', message: 'User berhasil ditambahkan' });
            setTimeout(() => setFeedback(null), 3000);
        } else {
            setAddError(result.error || 'Gagal menambah user');
        }
    };

    const startEdit = (id: string) => {
        const user = users.find(u => u.id === id);
        if (!user) return;
        setEditingId(id);
        setEditUsername(user.username);
        setEditPin('');
        setEditRole(user.role);
        setEditError('');
    };

    const handleUpdate = async () => {
        if (!editingId) return;
        setEditError('');
        const updates: { username?: string; pin?: string; role?: UserRole } = {};
        const user = users.find(u => u.id === editingId);
        if (!user) return;

        if (editUsername !== user.username) updates.username = editUsername;
        if (editPin) updates.pin = editPin;
        if (editRole !== user.role) updates.role = editRole;

        if (Object.keys(updates).length === 0) {
            setEditingId(null);
            return;
        }

        const result = await updateUser(editingId, updates);
        if (result.success) {
            setEditingId(null);
            setFeedback({ type: 'success', message: 'User berhasil diperbarui' });
            setTimeout(() => setFeedback(null), 3000);
        } else {
            setEditError(result.error || 'Gagal memperbarui user');
        }
    };

    const handleRemove = (id: string) => {
        const user = users.find(u => u.id === id);
        if (!user) return;
        if (!confirm(`Hapus user "${user.username}"?`)) return;

        const result = removeUser(id);
        if (result.success) {
            setFeedback({ type: 'success', message: `User "${user.username}" dihapus` });
            setTimeout(() => setFeedback(null), 3000);
        } else {
            setFeedback({ type: 'error', message: result.error || 'Gagal menghapus user' });
            setTimeout(() => setFeedback(null), 3000);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Kelola User</h3>
                <button
                    onClick={() => setShowAddForm(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] text-[var(--color-accent-content)] rounded-xl font-bold text-sm hover:opacity-80 transition-all"
                >
                    <Plus className="w-4 h-4" /> Tambah User
                </button>
            </div>

            {/* Feedback toast */}
            {feedback && (
                <div className={`p-3 rounded-xl text-sm font-bold animate-fade-in ${feedback.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-red-500/10 text-red-400 border border-red-500/30'
                    }`}>
                    {feedback.message}
                </div>
            )}

            {/* Add user form */}
            {showAddForm && (
                <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border-2 border-[var(--color-accent)]/30 space-y-4 animate-fade-in">
                    <h4 className="font-bold text-[var(--color-text-primary)]">Tambah User Baru</h4>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">Username</label>
                            <input
                                type="text"
                                value={newUsername}
                                onChange={(e) => setNewUsername(e.target.value)}
                                placeholder="nama_user"
                                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">PIN</label>
                            <input
                                type="password"
                                value={newPin}
                                onChange={(e) => setNewPin(e.target.value)}
                                placeholder="Min 4 digit"
                                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">Role</label>
                            <select
                                value={newRole}
                                onChange={(e) => setNewRole(e.target.value as UserRole)}
                                className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm"
                            >
                                <option value="user">User</option>
                                <option value="admin">Admin</option>
                                <option value="superadmin">Super Admin</option>
                            </select>
                        </div>
                    </div>
                    {addError && (
                        <div className="text-sm text-red-400 font-bold">{addError}</div>
                    )}
                    <div className="flex gap-2 justify-end">
                        <button
                            onClick={() => { setShowAddForm(false); setAddError(''); }}
                            className="px-4 py-2 rounded-xl bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] font-bold text-sm hover:bg-[var(--color-bg-secondary)] transition-all"
                        >
                            Batal
                        </button>
                        <button
                            onClick={handleAdd}
                            disabled={!newUsername.trim() || newPin.length < 4}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl font-bold text-sm hover:opacity-80 transition-all disabled:opacity-30"
                        >
                            <Save className="w-4 h-4" /> Simpan
                        </button>
                    </div>
                </div>
            )}

            {/* User list */}
            <div className="space-y-3">
                {users.map(user => {
                    const RoleIcon = ROLE_ICONS[user.role];
                    const isEditing = editingId === user.id;
                    const isSelf = currentUser?.id === user.id;

                    return (
                        <div
                            key={user.id}
                            className={`bg-[var(--color-bg-secondary)] rounded-2xl border transition-all ${isEditing
                                ? 'border-[var(--color-accent)]/50 p-6'
                                : 'border-[var(--color-border)] p-4'
                                }`}
                        >
                            {isEditing ? (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">Username</label>
                                            <input
                                                type="text"
                                                value={editUsername}
                                                onChange={(e) => setEditUsername(e.target.value)}
                                                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">PIN Baru (kosongkan jika tidak diubah)</label>
                                            <input
                                                type="password"
                                                value={editPin}
                                                onChange={(e) => setEditPin(e.target.value)}
                                                placeholder="Opsional"
                                                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold">Role</label>
                                            <select
                                                value={editRole}
                                                onChange={(e) => setEditRole(e.target.value as UserRole)}
                                                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-3 py-2.5 rounded-xl border border-[var(--color-border)] text-sm"
                                            >
                                                <option value="user">User</option>
                                                <option value="admin">Admin</option>
                                                <option value="superadmin">Super Admin</option>
                                            </select>
                                        </div>
                                    </div>
                                    {editError && (
                                        <div className="text-sm text-red-400 font-bold">{editError}</div>
                                    )}
                                    <div className="flex gap-2 justify-end">
                                        <button
                                            onClick={() => setEditingId(null)}
                                            className="px-4 py-2 rounded-xl bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] font-bold text-sm"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            onClick={handleUpdate}
                                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl font-bold text-sm hover:opacity-80 transition-all"
                                        >
                                            <Save className="w-4 h-4" /> Simpan
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-[var(--color-accent)]/10 flex items-center justify-center">
                                        <RoleIcon className={`w-5 h-5 ${ROLE_COLORS[user.role]}`} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                            {user.username}
                                            {isSelf && (
                                                <span className="text-xs bg-[var(--color-accent)]/10 text-[var(--color-accent)] px-2 py-0.5 rounded-lg font-bold">
                                                    Anda
                                                </span>
                                            )}
                                        </div>
                                        <div className={`text-xs font-semibold ${ROLE_COLORS[user.role]}`}>
                                            {ROLE_LABELS[user.role]}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => startEdit(user.id)}
                                            className="p-2.5 rounded-xl text-[var(--color-text-secondary)] hover:bg-[var(--color-accent)]/10 hover:text-[var(--color-accent)] transition-all"
                                            title="Edit"
                                        >
                                            <Edit3 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleRemove(user.id)}
                                            className="p-2.5 rounded-xl text-red-400/50 hover:bg-red-500/10 hover:text-red-400 transition-all"
                                            title="Hapus"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Info card */}
            <div className="bg-[var(--color-bg-secondary)] p-4 rounded-2xl border border-[var(--color-border)] text-sm text-[var(--color-text-secondary)]">
                <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 mt-0.5 text-[var(--color-accent)]" />
                    <div>
                        <p className="font-bold text-[var(--color-text-primary)] mb-1">Informasi Role</p>
                        <ul className="space-y-1 list-disc list-inside">
                            <li><span className="text-amber-400 font-bold">Super Admin</span> — Akses penuh + kelola user</li>
                            <li><span className="text-blue-400 font-bold">Admin</span> — Akses semua settings</li>
                            <li><span className="text-emerald-400 font-bold">User</span> — Akses terbatas (konten & event)</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserManagementForm;
