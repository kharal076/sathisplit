import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Plus,
  Users,
  LogOut,
  Bell,
  Receipt,
  Calendar,
  ChevronRight,
  Image as ImageIcon,
  Send,
  Sparkles,
  Share2,
  Camera,
  CheckCircle2,
  ArrowRightLeft,
  Info,
  CreditCard,
  Search,
  Filter,
  User as UserIcon,
  Check,
  Award
} from 'lucide-react';

// Reusable Sub-components
import GlassCard from './components/GlassCard';
import CategoryBadge, { CATEGORIES } from './components/CategoryBadge';
import AnalyticsCharts from './components/AnalyticsCharts';
import SettleUpModal from './components/SettleUpModal';
import OcrScannerPanel from './components/OcrScannerPanel';
import SathiChatbot from './components/SathiChatbot';

// Shared Interface Types
import { User, Group, Expense, Settlement, GroupTimelineItem, AppNotification, Debt } from './types';

export default function App() {
  // Authentication state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // App core state
  const [groups, setGroups] = useState<Group[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string>('');
  const [activeView, setActiveView] = useState<'dashboard' | 'group'>('dashboard');
  const [currentGroupTab, setCurrentGroupTab] = useState<'expenses' | 'settle' | 'timeline' | 'roast'>('expenses');

  // Interactive transactional state
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [timeline, setTimeline] = useState<GroupTimelineItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [groupUsers, setGroupUsers] = useState<User[]>([]); // Resolved members of active group

  // Optimized Debts & net balances for active group
  const [optimizedDebts, setOptimizedDebts] = useState<Debt[]>([]);
  const [groupBalances, setGroupBalances] = useState<Record<string, Record<string, number>>>({});

  // Active user total stats aggregated across all groups
  const [globalStats, setGlobalStats] = useState({
    totalOwed: 0,
    totalOwe: 0,
    netDifference: 0
  });

  // Search & Filter state for expenses
  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseFilterCat, setExpenseFilterCat] = useState('all');

  // Trigger forms/modals state
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [activeAlert, setActiveAlert] = useState<{ type: 'success' | 'info'; message: string } | null>(null);

  // Field states for forms
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupCat, setNewGroupCat] = useState<'roommates' | 'trip' | 'lunch' | 'sports' | 'couple' | 'other'>('trip');
  const [newGroupCur, setNewGroupCur] = useState('NPR');
  const [newGroupCode, setNewGroupCode] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Add Expense Form individual fields
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('food');
  const [expPaidBy, setExpPaidBy] = useState('');
  const [expSplitType, setExpSplitType] = useState<'equal' | 'exact' | 'percentage' | 'shares'>('equal');
  const [expSplitsMap, setExpSplitsMap] = useState<Record<string, number>>({}); // userId -> value
  const [expNotes, setExpNotes] = useState('');
  const [expReceipt, setExpReceipt] = useState('');

  // SettleUp specific selection triggers
  const [settleFromId, setSettleFromId] = useState('');
  const [settleToId, setSettleToId] = useState('');
  const [settleAmount, setSettleAmount] = useState(0);

  // Timeline addition State
  const [timelineCaption, setTimelineCaption] = useState('');
  const [timelinePhotoUrl, setTimelinePhotoUrl] = useState('');
  const [isUploadingMemory, setIsUploadingMemory] = useState(false);

  // Smart AI group Roast cache state
  const [aiRoastText, setAiRoastText] = useState('');
  const [loadingRoast, setLoadingRoast] = useState(false);

  // Notification panel open
  const [showNotificationPopup, setShowNotificationPopup] = useState(false);

  // -------------------------------------------------------------
  // Initial Authorization setup check
  // -------------------------------------------------------------
  useEffect(() => {
    const savedUser = localStorage.getItem('sathi_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
        triggerToast('info', `Welcome back, ${parsed.name}! 🏔️`);
      } catch (e) {
        localStorage.removeItem('sathi_user');
      }
    }
  }, []);

  // Fetch groups and global aggregated balance once user is authenticated
  useEffect(() => {
    if (currentUser) {
      fetchGroups();
      fetchNotifications();
    }
  }, [currentUser]);

  // Handle group change details loading
  useEffect(() => {
    if (currentUser && activeGroupId) {
      fetchGroupExpenses();
      fetchGroupSettlements();
      fetchGroupTimeline();
      fetchGroupBalances();
      // Reset Roast cache on group switch
      setAiRoastText('');
    }
  }, [activeGroupId, currentUser]);

  // Aggregate user total balance metrics whenever groups change
  useEffect(() => {
    if (groups.length > 0 && currentUser) {
      calculateGlobalMetrics();
    }
  }, [groups, currentUser]);

  const triggerToast = (type: 'success' | 'info', message: string) => {
    setActiveAlert({ type, message });
    setTimeout(() => {
      setActiveAlert(null);
    }, 4500);
  };

  // -------------------------------------------------------------
  // Backend Operations Integration
  // -------------------------------------------------------------
  const fetchGroups = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/groups', {
        headers: { 'x-user-id': currentUser.id }
      });
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
        if (data.length > 0 && !activeGroupId) {
          setActiveGroupId(data[0].id);
          setActiveView('group');
        }
      }
    } catch (e) {
      console.error('Failed to loading groups', e);
    }
  };

  const fetchGroupExpenses = async () => {
    if (!activeGroupId) return;
    try {
      const res = await fetch(`/api/expenses/${activeGroupId}`);
      if (res.ok) {
        const list = await res.json();
        setExpenses(list);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchGroupSettlements = async () => {
    if (!activeGroupId) return;
    try {
      const res = await fetch(`/api/settlements/${activeGroupId}`);
      if (res.ok) {
        const list = await res.json();
        setSettlements(list);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchGroupTimeline = async () => {
    if (!activeGroupId) return;
    try {
      const res = await fetch(`/api/timeline/${activeGroupId}`);
      if (res.ok) {
        const list = await res.json();
        setTimeline(list);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'x-user-id': currentUser.id }
      });
      if (res.ok) {
        const list = await res.json();
        setNotifications(list);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchGroupBalances = async () => {
    if (!activeGroupId) return;
    try {
      const res = await fetch(`/api/groups/${activeGroupId}/balances`);
      if (res.ok) {
        const data = await res.json();
        setOptimizedDebts(data.simplifiedDebts);
        setGroupBalances(data.netBalances);
      }

      // Also list resolved SathiSplit usernames
      const usersRes = await fetch('/api/users');
      if (usersRes.ok) {
        const uList: User[] = await usersRes.json();
        const activeGroup = groups.find((g) => g.id === activeGroupId);
        if (activeGroup) {
          const resolved = uList.filter((u) => activeGroup.members.includes(u.id));
          setGroupUsers(resolved);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Aggregates net debt from Simplified debts list across groups
  const calculateGlobalMetrics = async () => {
    if (!currentUser) return;
    let oweValue = 0;
    let owedValue = 0;

    // Loop through groups and check balances
    for (const group of groups) {
      try {
        const res = await fetch(`/api/groups/${group.id}/balances`);
        if (res.ok) {
          const data = await res.json();
          const dList: Debt[] = data.simplifiedDebts;
          dList.forEach((d) => {
            // Check exchange rates roughly if multiple currencies
            const rate = d.currency === 'USD' ? 133 : 1; // standardizing roughly to NPR for main dashboard visuals
            if (d.from === currentUser.id) {
              oweValue += d.amount * rate;
            } else if (d.to === currentUser.id) {
              owedValue += d.amount * rate;
            }
          });
        }
      } catch (err) {
        console.error(err);
      }
    }

    setGlobalStats({
      totalOwe: oweValue,
      totalOwed: owedValue,
      netDifference: owedValue - oweValue
    });
  };

  // -------------------------------------------------------------
  // AI-Insights Generator calling Gemini API
  // -------------------------------------------------------------
  const fetchAiInsights = async () => {
    if (!activeGroupId) return;
    setLoadingRoast(true);
    setAiRoastText('');
    try {
      const res = await fetch(`/api/groups/${activeGroupId}/ai-insights`);
      if (res.ok) {
        const data = await res.json();
        setAiRoastText(data.insights);
        triggerToast('success', 'Sathi AI customized budget wisdom loaded! 💡');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRoast(false);
    }
  };

  // -------------------------------------------------------------
  // Authenticated Handlers
  // -------------------------------------------------------------
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;

    setAuthLoading(true);
    const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegistering
      ? { name: authName, email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Authentication credential error.');
      }

      const data = await res.json();
      localStorage.setItem('sathi_user', JSON.stringify(data.user));
      setCurrentUser(data.user);
      triggerToast('success', `LoggedIn as ${data.user.name}! Let's split.`);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleMockGoogleLogin = () => {
    setAuthLoading(true);
    setTimeout(() => {
      const mockUser: User = {
        id: 'user_kapil',
        name: 'Kapil Kharal',
        email: 'kapilkharal28@gmail.com',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        phone: '9841234567'
      };
      localStorage.setItem('sathi_user', JSON.stringify(mockUser));
      setCurrentUser(mockUser);
      setAuthLoading(false);
      triggerToast('success', 'Logged in via Google Secure Account!');
    }, 1200);
  };

  const handleLogout = () => {
    localStorage.removeItem('sathi_user');
    setCurrentUser(null);
    setGroups([]);
    setExpenses([]);
    setActiveGroupId('');
    triggerToast('info', 'Logged out of SathiSplit dashboard.');
  };

  // -------------------------------------------------------------
  // Visual Handlers for Group Actions
  // -------------------------------------------------------------
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName || !currentUser) return;

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({
          name: newGroupName,
          description: newGroupDesc,
          category: newGroupCat,
          defaultCurrency: newGroupCur,
          code: newGroupCode
        })
      });

      if (res.ok) {
        const grp = await res.json();
        triggerToast('success', `Created Group: ${grp.name}!`);
        setShowAddGroup(false);
        setNewGroupName('');
        setNewGroupDesc('');
        setNewGroupCode('');
        fetchGroups();
        setActiveGroupId(grp.id);
        setActiveView('group');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode || !currentUser) return;

    try {
      const res = await fetch('/api/groups/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({ code: joinCode })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to join group.');
      }

      const joinedGroup = await res.json();
      triggerToast('success', `Successfully joined: ${joinedGroup.name}! 👋`);
      setShowJoinGroup(false);
      setJoinCode('');
      fetchGroups();
      setActiveGroupId(joinedGroup.id);
      setActiveView('group');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // -------------------------------------------------------------
  // Add Expense Callback / Split Matrix Configuration
  // -------------------------------------------------------------
  const handleOcrCompleted = (scannedDetails: { title: string; amount: number; category: string; notes?: string }) => {
    setExpTitle(scannedDetails.title);
    setExpAmount(scannedDetails.amount.toString());
    setExpCategory(scannedDetails.category);
    if (scannedDetails.notes) setExpNotes(scannedDetails.notes);
    triggerToast('success', `OCR Auto-Filled: ${scannedDetails.title} (${newGroupCur} ${scannedDetails.amount})`);
  };

  const handleAddExpenseFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle || !expAmount || !currentUser || !activeGroupId) return;

    // Structure split array according to SplitType rules
    const splitDetailsInput = groupUsers.map((u) => {
      // Find value configured inside splits map, if empty fallback
      const typedVal = expSplitsMap[u.id] !== undefined ? expSplitsMap[u.id] : 0;
      return {
        userId: u.id,
        value: typedVal
      };
    });

    const parsedAmount = parseFloat(expAmount);

    try {
      const activeGroup = groups.find(g => g.id === activeGroupId);
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({
          groupId: activeGroupId,
          title: expTitle,
          amount: parsedAmount,
          currency: activeGroup?.defaultCurrency || 'NPR',
          paidBy: expPaidBy || currentUser.id,
          category: expCategory,
          notes: expNotes,
          splitType: expSplitType,
          splits: splitDetailsInput,
          receiptUrl: expReceipt
        })
      });

      if (res.ok) {
        triggerToast('success', `Added Expense: "${expTitle}"`);
        setShowAddExpense(false);
        // Clear forms
        setExpTitle('');
        setExpAmount('');
        setExpCategory('food');
        setExpPaidBy('');
        setExpSplitsMap({});
        setExpNotes('');
        setExpReceipt('');
        // Sync states
        fetchGroupExpenses();
        fetchGroupBalances();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteExpense = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete expense "${name}"? This recalculates all group balances.`)) return;
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      if (res.ok) {
        triggerToast('info', `Deleted bill: ${name}`);
        fetchGroupExpenses();
        fetchGroupBalances();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // -------------------------------------------------------------
  // Settle-Up Trigger Setup
  // -------------------------------------------------------------
  const launchQuickSettle = (debt: Debt) => {
    setSettleFromId(debt.from);
    setSettleToId(debt.to);
    setSettleAmount(debt.amount);
    setShowSettleModal(true);
  };

  const handleSettleUpSuccess = (settlement: Settlement) => {
    triggerToast('success', `Successfully Settled ${settlement.currency} ${settlement.amount}! ✅`);
    fetchGroupSettlements();
    fetchGroupBalances();
    // Refresh group view logs
    fetchGroupExpenses();
  };

  // -------------------------------------------------------------
  // Add Timeline Social Memories/Moments
  // -------------------------------------------------------------
  const submitTimelineMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timelineCaption || !currentUser || !activeGroupId) return;

    setIsUploadingMemory(true);
    try {
      const res = await fetch(`/api/timeline/${activeGroupId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({
          type: timelinePhotoUrl ? 'photo' : 'note',
          caption: timelineCaption,
          mediaUrl: timelinePhotoUrl || ''
        })
      });

      if (res.ok) {
        triggerToast('success', 'Memory added to group Sathi Split Wall! 🏔️📸');
        setTimelineCaption('');
        setTimelinePhotoUrl('');
        fetchGroupTimeline();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploadingMemory(false);
    }
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      await fetch('/api/notifications/all-read', {
        method: 'POST',
        headers: { 'x-user-id': currentUser.id }
      });
      fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  // Helper selectors
  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const activeCurrency = activeGroup?.defaultCurrency || 'NPR';

  // Sort and filter expenses
  const filteredAndSortedExpenses = expenses
    .filter((e) => {
      const matchesSearch = e.title.toLowerCase().includes(expenseSearch.toLowerCase()) || 
                            (e.notes || '').toLowerCase().includes(expenseSearch.toLowerCase());
      const matchesCat = expenseFilterCat === 'all' || e.category === expenseFilterCat;
      return matchesSearch && matchesCat;
    })
    .reverse(); // newest first

  return (
    <div className="min-h-screen flex flex-col relative w-full overflow-hidden">
      
      {/* Decorative Blur Backdrops mesh elements (anti-AI-slop minimal aesthetic) */}
      <div className="absolute top-[-10%] left-[-20%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[45%] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Interactive Global Alerts */}
      {activeAlert && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-full bg-zinc-900 border border-emerald-500/20 shadow-xl shadow-emerald-950/20 text-xs text-white max-w-sm font-sans animate-in slide-in-from-top duration-300">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 block shrink-0 animate-ping" />
          <span>{activeAlert.message}</span>
        </div>
      )}

      {/* -------------------------------------------------------------
          VIEW: LOGIN / REGISTER FOR ANONYMOUS SESSIONS
          ------------------------------------------------------------- */}
      {!currentUser ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <div className="text-center mb-6">
              <span className="text-5xl block mb-2 leading-none animate-bounce">🏔️</span>
              <h1 className="text-white text-3xl font-display font-medium tracking-tight">SathiSplit</h1>
              <p className="text-zinc-500 text-xs mt-1.5 font-sans leading-relaxed">
                Modern full-stack companion for expense splittings, roommate ledgers, Pokhara hikes & minimized transactions.
              </p>
            </div>

            <GlassCard className="p-6 relative bg-zinc-950/40">
              <div className="flex bg-white/5 rounded-xl p-1 mb-5">
                <button
                  type="button"
                  id="tab_login_nav"
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    !isRegistering ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/25' : 'text-zinc-400'
                  }`}
                  onClick={() => setIsRegistering(false)}
                >
                  Log In Sathi
                </button>
                <button
                  type="button"
                  id="tab_register_nav"
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    isRegistering ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/25' : 'text-zinc-400'
                  }`}
                  onClick={() => setIsRegistering(true)}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {isRegistering && (
                  <div>
                    <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Full Name</label>
                    <input
                      type="text"
                      placeholder="Jane Doe, Biraj etc."
                      className="w-full bg-zinc-900 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-400 outline-none"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Email Address Address</label>
                  <input
                    type="email"
                    placeholder="sathi@split.com"
                    className="w-full bg-zinc-900 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-400 outline-none"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Password Key</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full bg-zinc-900 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-400 outline-none"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>

                <button
                  id="submit_auth_btn"
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:opacity-90 active:scale-98 transition-all text-zinc-950 font-bold text-xs"
                >
                  {authLoading ? 'Signing Session...' : isRegistering ? 'Agree and Register' : 'Join Workspace'}
                </button>
              </form>

              <div className="relative my-5 flex items-center justify-center">
                <div className="absolute inset-x-0 h-[1px] bg-white/5" />
                <span className="relative z-10 bg-zinc-950 px-3 text-[9px] text-zinc-500 uppercase tracking-widest font-mono">
                  Join Fast Via
                </span>
              </div>

              {/* FAST GOOGLE SSO BUTTONS */}
              <button
                id="google_auth_btn"
                type="button"
                className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-300 font-bold text-xs transition-all flex items-center justify-center gap-2"
                onClick={handleMockGoogleLogin}
              >
                <img
                  src="https://www.google.com/favicon.ico"
                  alt="Google icon"
                  className="w-3.5 h-3.5"
                />
                Google Sign In
              </button>

              {/* MOCK DEVELOPER QUICK-LOGIN PRESETS */}
              <div className="mt-4 p-2.5 bg-zinc-900/40 border border-white/5 rounded-xl text-center">
                <span className="text-[10px] text-zinc-500 font-mono italic">Demo developer skip logins:</span>
                <button
                  id="quick_dev_login"
                  type="button"
                  className="w-full mt-1.5 py-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 font-bold transition-all"
                  onClick={() => {
                    const mock = {
                      id: 'user_kapil',
                      name: 'Kapil Kharal',
                      email: 'kapilkharal28@gmail.com',
                      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
                      phone: '9841234567'
                    };
                    localStorage.setItem('sathi_user', JSON.stringify(mock));
                    setCurrentUser(mock);
                    triggerToast('success', 'Logged in as Kapil Kharal! Group data synchronized.');
                  }}
                >
                  ⚡ Direct Demo Mode (Kapil Kharal)
                </button>
              </div>
            </GlassCard>
          </div>
        </div>
      ) : (
        /* -------------------------------------------------------------
            VIEW: AUTHENTICATED APP SHELL & SATHISPLIT DASHBOARD
            ------------------------------------------------------------- */
        <div className="flex-1 flex flex-col md:flex-row min-h-screen">
          
          {/* SIDEBAR NAVIGATION PANEL */}
          <aside className="w-full md:w-[280px] shrink-0 bg-zinc-950 border-r border-white/5 flex flex-col relative z-25">
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl leading-none">🏔️</span>
                <span className="text-white font-display font-semibold tracking-tight text-md">SathiSplit</span>
                <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-mono px-1.5 py-0.5 rounded-full uppercase scale-90">Beta</span>
              </div>
              <button
                id="header_logout_btn"
                onClick={handleLogout}
                className="text-zinc-500 hover:text-red-400 transition-colors p-1"
                title="Sign out of Sathi"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Profile badge details */}
            <div className="p-4 bg-zinc-900/30 border-b border-white/5 flex items-center gap-3">
              <img
                src={currentUser?.avatarUrl}
                alt="Profile photo"
                className="w-10 h-10 rounded-full border border-emerald-500/40 object-cover shrink-0"
              />
              <div className="truncate flex-1">
                <h4 className="text-white text-xs font-semibold leading-tight truncate">{currentUser?.name}</h4>
                <p className="text-zinc-500 text-[10px] font-mono leading-none truncate mt-0.5">{currentUser?.email}</p>
              </div>
            </div>

            {/* Global aggregated finance totals */}
            <div className="p-4 border-b border-white/5 bg-gradient-to-br from-zinc-950 to-zinc-900 space-y-3">
              <div className="flex justify-between items-center text-[10px] text-zinc-500 uppercase tracking-widest font-sans font-medium leading-none">
                <span>Joint Room Balance</span>
                <span>NPR Agg</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2 py-2.5 rounded-xl bg-white/2 border border-white/5">
                  <span className="text-[9px] text-zinc-500 uppercase font-sans leading-none block">Owe to Sathi</span>
                  <span className="text-xs font-semibold text-rose-400 block mt-1 font-mono">
                    Rs.{globalStats.totalOwe.toLocaleString()}
                  </span>
                </div>
                <div className="p-2 py-2.5 rounded-xl bg-white/2 border border-white/5">
                  <span className="text-[9px] text-zinc-500 uppercase font-sans leading-none block">Sathis Owe You</span>
                  <span className="text-xs font-semibold text-emerald-400 block mt-1 font-mono">
                    Rs.{globalStats.totalOwed.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="w-full text-center text-[10px] text-zinc-400">
                Net Status:{' '}
                <span className={`font-mono font-bold ${globalStats.netDifference >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {globalStats.netDifference >= 0 ? '+' : ''}Rs.{globalStats.netDifference.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Active shared group selection lists */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-sans flex items-center gap-1.5 leading-none">
                    <Users className="w-3 h-3 text-zinc-500" /> Active Splitting Groups ({groups.length})
                  </h5>
                  <div className="flex gap-1.5">
                    <button
                      id="create_group_sidebar_btn"
                      onClick={() => setShowAddGroup(true)}
                      className="text-zinc-500 hover:text-white transition-colors"
                      title="New Group"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  {groups.length === 0 ? (
                    <div className="text-center p-4 text-[11px] text-zinc-600 font-sans border border-dashed border-white/5 rounded-xl">
                      No groups yet. Create roommate flat or trip groups!
                    </div>
                  ) : (
                    groups.map((g) => {
                      const isActive = activeGroupId === g.id && activeView === 'group';
                      return (
                        <button
                          key={g.id}
                          onClick={() => {
                            setActiveGroupId(g.id);
                            setActiveView('group');
                            setCurrentGroupTab('expenses');
                          }}
                          className={`w-full flex items-center justify-between p-2 py-2.5 rounded-xl text-left border transition-all ${
                            isActive
                              ? 'bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-white shadow-md'
                              : 'bg-transparent border-transparent hover:bg-white/2 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <div className="truncate flex items-center gap-2">
                            <span className="text-xs bg-white/5 w-6 h-6 rounded-lg flex items-center justify-center relative shrink-0">
                              {g.category === 'trip' ? '🏔️' : g.category === 'roommates' ? '🏠' : g.category === 'lunch' ? '🥟' : '🧾'}
                            </span>
                            <div className="truncate">
                              <span className="text-xs font-semibold block leading-tight truncate">{g.name}</span>
                              <span className="text-[9px] text-zinc-500 font-mono">Invite Code: {g.code}</span>
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-500 opacity-60 ml-1 shrink-0" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* General Options buttons */}
              <div className="pt-2 space-y-1">
                <button
                  id="tab_nav_dashboard"
                  onClick={() => setActiveView('dashboard')}
                  className={`w-full flex items-center gap-2.5 p-2 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    activeView === 'dashboard'
                      ? 'bg-white/5 border-white/10 text-white'
                      : 'bg-transparent border-transparent text-zinc-400 hover:bg-white/2 hovered:text-zinc-200'
                  }`}
                >
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Interactive Overview Dashboard</span>
                </button>
                <button
                  id="join_group_by_code_btn"
                  onClick={() => setShowJoinGroup(true)}
                  className="w-full flex items-center gap-2.5 p-2 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:bg-white/2 border border-transparent transition-all"
                >
                  <Share2 className="w-4 h-4 text-cyan-400" />
                  <span>Enter Code Split invite</span>
                </button>
              </div>
            </div>

            {/* Himalayan Sathi quote tag */}
            <div className="p-3 bg-zinc-950/40 border-t border-white/5 text-[10px] text-zinc-600 font-sans leading-relaxed text-center">
              "Sathi bina ko split kasto split yaars." 🏔️
            </div>
          </aside>

          {/* MAIN APPLICATION RUNSPACE */}
          <main className="flex-1 flex flex-col min-w-0">
            
            {/* TOP HEADER STATUS SHELL */}
            <header className="p-4 bg-zinc-950/40 border-b border-white/5 flex items-center justify-between relative z-20">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="md:hidden text-white hover:opacity-80 leading-none text-xl"
                  onClick={() => triggerToast('info', 'Click on sidebar items to switch screens.')}
                >
                  ☰
                </button>
                <div>
                  <h2 className="text-white text-md font-display font-bold leading-none">
                    {activeView === 'dashboard' ? 'Overall Workspace Dashboard' : activeGroup?.name || 'Group View'}
                  </h2>
                  <p className="text-zinc-500 text-[10px] font-sans mt-0.5 leading-none">
                    {activeView === 'dashboard'
                      ? 'Aggregated ledger analytics, notifications, and room list shares.'
                      : `${activeGroup?.description || 'Track roommates and travel budgets.'}`}
                  </p>
                </div>
              </div>

              {/* Notification Center Popup */}
              <div className="flex items-center gap-3.5 relative">
                
                <button
                  id="toggle_notifications_btn"
                  onClick={() => setShowNotificationPopup(!showNotificationPopup)}
                  className="relative p-2 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 text-zinc-300 transition-all focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.filter((n) => !n.read).length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 block animate-pulse" />
                  )}
                </button>

                {showNotificationPopup && (
                  <div className="absolute right-0 top-11 w-[300px] bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-30 transition-all">
                    <div className="p-3 bg-zinc-950 border-b border-white/5 flex items-center justify-between">
                      <span className="text-xs font-bold text-white">Budget Alerts ({notifications.filter(n=>!n.read).length})</span>
                      <button
                        id="read_all_notifications_btn"
                        onClick={markAllNotificationsRead}
                        className="text-[10px] text-emerald-400 hover:underline"
                      >
                        Read All
                      </button>
                    </div>
                    <div className="max-h-[250px] overflow-y-auto divide-y divide-white/5">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-[10px] text-zinc-500">
                          All spent accounts are quiet! No unread notices.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3 text-xs flex flex-col gap-1 transition-all ${
                              n.read ? 'bg-transparent text-zinc-400' : 'bg-emerald-500/5 text-zinc-200'
                            }`}
                          >
                            <span className="font-semibold">{n.title}</span>
                            <span className="leading-tight text-[11px] text-zinc-400">{n.message}</span>
                            <span className="text-[9px] text-zinc-500 font-mono mt-0.5">
                              {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <button
                  id="header_quick_expense_btn"
                  onClick={() => {
                    if (groups.length === 0) {
                      triggerToast('info', 'Create a group first to add expenses!');
                      setShowAddGroup(true);
                      return;
                    }
                    setShowAddExpense(true);
                  }}
                  className="py-2 px-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:opacity-90 text-zinc-950 font-bold font-sans text-xs flex items-center gap-1.5 transition-all outline-none active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Sathi Bill Fast</span>
                </button>
              </div>
            </header>

            {/* -------------------------------------------------------------
                VIEW CHANNEL: INTERACTIVE DASHBOARD SECTION
                ------------------------------------------------------------- */}
            {activeView === 'dashboard' ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-6 relative z-10 max-w-7xl mx-auto w-full">
                
                {/* Hero Greeting glass */}
                <GlassCard className="p-6 bg-gradient-to-br from-emerald-500/10 via-purple-500/5 to-transparent border-emerald-500/10">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <span className="text-xs bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full text-emerald-400 uppercase font-mono tracking-wider font-bold">
                        Welcome Sathi Split!
                      </span>
                      <h1 className="text-white text-xl font-display font-bold mt-2">
                        Hey {currentUser.name}! Quick split & share accounts.
                      </h1>
                      <p className="text-zinc-400 text-xs mt-1 max-w-xl font-sans leading-relaxed">
                        Simplify shared expenses with friends, roommates, and trek buddies. Optimize payments down to minimal transaction routes using SathiSplits backend algorithm!
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        id="hero_new_grp_btn"
                        onClick={() => setShowAddGroup(true)}
                        className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-zinc-950 font-bold text-xs hover:opacity-90 active:scale-95 transition-all"
                      >
                        Create Group
                      </button>
                      <button
                        id="hero_enter_code_btn"
                        onClick={() => setShowJoinGroup(true)}
                        className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-white font-bold text-xs hover:opacity-95 active:scale-98 transition-all"
                      >
                        Enter Joint Code
                      </button>
                    </div>
                  </div>
                </GlassCard>

                {/* Dashboard stats bento blocks grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <GlassCard className="p-4 border-emerald-500/10 bg-emerald-950/15">
                    <div className="text-3xl mb-1.5 leading-none">💸</div>
                    <h4 className="text-zinc-400 text-xs uppercase font-sans tracking-wide">Aggregate Owed to You</h4>
                    <span className="text-2xl font-bold text-emerald-400 font-mono block mt-1 leading-none">
                      Rs.{globalStats.totalOwed.toLocaleString()}
                    </span>
                    <p className="text-[10px] text-zinc-500 mt-2 font-sans">
                      Summed across all roommates, trips, and cafes lists.
                    </p>
                  </GlassCard>

                  <GlassCard className="p-4 border-rose-500/10 bg-rose-950/15">
                    <div className="text-3xl mb-1.5 leading-none">🚪</div>
                    <h4 className="text-zinc-400 text-xs uppercase font-sans tracking-wide">You owe to Sathis</h4>
                    <span className="text-2xl font-bold text-rose-400 font-mono block mt-1 leading-none">
                      Rs.{globalStats.totalOwe.toLocaleString()}
                    </span>
                    <p className="text-[10px] text-zinc-500 mt-2 font-sans">
                      Unpaid balances. Settle up to minimize friends debts!
                    </p>
                  </GlassCard>

                  <GlassCard className="p-4 border-cyan-500/10 bg-cyan-950/10">
                    <div className="text-3xl mb-1.5 leading-none">🏔️</div>
                    <h4 className="text-zinc-400 text-xs uppercase font-sans tracking-wide">Sathi Optimization Status</h4>
                    <span className="text-md font-bold text-white block mt-1.5 uppercase leading-none">
                      Transaction Simplify Enabled
                    </span>
                    <p className="text-[10px] text-zinc-400 mt-3 font-sans leading-relaxed">
                      SathiSplit auto-optimizes mutual dependencies so that roommates can pay each other directly with lowest step count transactions!
                    </p>
                  </GlassCard>
                </div>

                {/* Aggregated Overall Charts Display */}
                <div>
                  <div className="flex items-center justify-between mb-3 px-1">
                    <h3 className="text-white text-xs font-bold uppercase tracking-widest font-sans flex items-center gap-1.5">
                      <span>📊</span> Analytical Spending Profile (Simulated Aggregate)
                    </h3>
                  </div>
                  {/* Visualizer widget utilizing custom SVGs ring */}
                  <AnalyticsCharts
                    expenses={expenses}
                    currency="NPR"
                  />
                </div>

                {/* List of active groups in user workspace */}
                <div>
                  <h3 className="text-white text-xs font-bold uppercase tracking-widest font-sans mb-3 px-1">
                    👥 Active Roommate & Travel Groups
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {groups.map((g) => (
                      <GlassCard
                        key={g.id}
                        onClick={() => {
                          setActiveGroupId(g.id);
                          setActiveView('group');
                          setCurrentGroupTab('expenses');
                        }}
                        className="flex flex-col h-[180px]"
                      >
                        {/* Fake cover styling */}
                        <div className="h-16 relative w-full overflow-hidden">
                          <img src={g.coverUrl} alt="Cover image" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent" />
                          <span className="absolute bottom-2 left-2 text-[10px] bg-black/60 text-white font-mono px-2 py-0.5 rounded-full border border-white/10 uppercase">
                            {g.category}
                          </span>
                        </div>
                        <div className="p-3.5 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="text-white font-bold text-sm leading-tight truncate">{g.name}</h4>
                            <p className="text-zinc-500 text-[10px] font-sans truncate mt-1 leading-none">{g.description}</p>
                          </div>
                          <div className="flex justify-between items-center pt-2.5 border-t border-white/5 mt-2">
                            <span className="text-[10px] text-zinc-400 font-mono">Members: {g.members.length}</span>
                            <span className="text-[10px] text-emerald-400 font-bold font-sans flex items-center gap-1">
                              View Settle-Up <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                </div>

              </div>
            ) : (
              /* -------------------------------------------------------------
                  VIEW: INDIVIDUAL FULL GROUP SYSTEM DETAILS VIEW
                  ------------------------------------------------------------- */
              <div className="flex-1 overflow-y-auto">
                <div className="w-full h-[180px] relative overflow-hidden shrink-0">
                  <img src={activeGroup?.coverUrl} alt="Group Banner" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/60 to-transparent" />
                  
                  {/* Group Info Overlay */}
                  <div className="absolute bottom-4 left-6 right-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3.5">
                    <div>
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-400 font-mono px-2.5 py-0.5 rounded-full border border-emerald-500/30 uppercase tracking-widest font-bold">
                        {activeGroup?.category} Shared Room Ledger
                      </span>
                      <h1 className="text-white text-2xl font-display font-black leading-none mt-1.5">{activeGroup?.name}</h1>
                      <p className="text-zinc-300 text-xs mt-1.5 max-w-sm font-sans leading-none">{activeGroup?.description}</p>
                    </div>

                    {/* Invite Code display button */}
                    <div className="flex items-center gap-2">
                      <div className="border border-white/10 bg-black/50 backdrop-blur-md p-2 px-3.5 rounded-xl text-left">
                        <span className="text-[9px] text-zinc-500 block uppercase leading-none">Split Invitation Code</span>
                        <span className="text-white font-bold font-mono tracking-wider text-sm block mt-0.5 select-all">
                          {activeGroup?.code}
                        </span>
                      </div>
                      <button
                        id="copy_group_code"
                        onClick={() => {
                          navigator.clipboard.writeText(activeGroup?.code || '');
                          triggerToast('success', 'Workspace join code copied to clipboard! 📋');
                        }}
                        className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-zinc-300 hover:bg-white/10 active:scale-95 transition-all outline-none text-xs"
                        title="Copy code link to invite room members"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sub-navigation views tab select */}
                <div className="px-6 bg-zinc-950/60 border-b border-white/5 flex gap-4 overflow-x-auto scrollbar-none sticky top-0 z-20 backdrop-blur-sm">
                  <button
                    id="tab_active_group_expenses"
                    onClick={() => setCurrentGroupTab('expenses')}
                    className={`py-3.5 text-xs font-bold shrink-0 border-b-2 transition-all ${
                      currentGroupTab === 'expenses' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-zinc-400 hover:text-white'
                    }`}
                  >
                    📝 Expenses & Bills ({expenses.length})
                  </button>
                  <button
                    id="tab_active_group_settlements"
                    onClick={() => setCurrentGroupTab('settle')}
                    className={`py-3.5 text-xs font-bold shrink-0 border-b-2 transition-all ${
                      currentGroupTab === 'settle' ? 'border-purple-400 text-purple-400' : 'border-transparent text-zinc-400 hover:text-white'
                    }`}
                  >
                    🧠 Balances & Smart Settle
                  </button>
                  <button
                    id="tab_active_group_timeline"
                    onClick={() => setCurrentGroupTab('timeline')}
                    className={`py-3.5 text-xs font-bold shrink-0 border-b-2 transition-all ${
                      currentGroupTab === 'timeline' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-zinc-400 hover:text-white'
                    }`}
                  >
                    📸 Group Memory Timeline
                  </button>
                  <button
                    id="tab_active_group_roast"
                    onClick={() => {
                      setCurrentGroupTab('roast');
                      if (!aiRoastText) fetchAiInsights();
                    }}
                    className={`py-3.5 text-xs font-bold shrink-0 border-b-2 transition-all flex items-center gap-1 ${
                      currentGroupTab === 'roast' ? 'border-amber-400 text-amber-400' : 'border-transparent text-zinc-400 hover:text-white'
                    }`}
                  >
                    💡 Sathi AI Room Roast <Sparkles className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-6 relative z-10 space-y-6 max-w-7xl mx-auto w-full">
                  
                  {/* EXPENSES DETAIL PANEL */}
                  {currentGroupTab === 'expenses' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center justify-between">
                        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
                          {/* Search bar */}
                          <div className="relative flex items-center flex-1 sm:w-60">
                            <Search className="w-3.5 h-3.5 absolute left-3 text-zinc-500" />
                            <input
                              type="text"
                              placeholder="Search spending bills..."
                              value={expenseSearch}
                              onChange={(e) => setExpenseSearch(e.target.value)}
                              className="w-full bg-zinc-950 border border-white/5 text-xs text-white rounded-xl pl-9 pr-3.5 py-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                            />
                          </div>
                          {/* Dropdown filter categories */}
                          <select
                            className="bg-zinc-950 border border-white/5 text-xs text-zinc-300 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                            value={expenseFilterCat}
                            onChange={(e) => setExpenseFilterCat(e.target.value)}
                          >
                            <option value="all">All Category</option>
                            <option value="food">🥟 Food & Momos</option>
                            <option value="travel">🏔️ Pokhara Travel</option>
                            <option value="rent">🏠 Rental Space</option>
                            <option value="utilities">⚡ submeter Wifi</option>
                            <option value="shopping">🛍️ Grocery</option>
                            <option value="other">⚙️ Other Bill</option>
                          </select>
                        </div>

                        <button
                          id="new_group_expense_bill_btn"
                          onClick={() => {
                            setExpPaidBy(currentUser.id);
                            // seed active member state balances for custom splits editing
                            const splitsSeed: Record<string, number> = {};
                            groupUsers.forEach((u) => {
                              splitsSeed[u.id] = 0;
                            });
                            setExpSplitsMap(splitsSeed);
                            setShowAddExpense(true);
                          }}
                          className="py-2 px-4 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:opacity-90 active:scale-95 text-zinc-950 font-bold font-sans text-xs flex items-center gap-1.5 transition-all outline-none w-full sm:w-auto justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Bill to Ledger</span>
                        </button>
                      </div>

                      {/* Display Table logs of group expenses */}
                      <GlassCard className="overflow-hidden">
                        <div className="divide-y divide-white/5">
                          {filteredAndSortedExpenses.length === 0 ? (
                            <div className="p-10 text-center flex flex-col items-center justify-center min-h-[220px]">
                              <span className="text-4xl block mb-2">🧾</span>
                              <h4 className="text-white text-xs font-semibold">No Transactions Logged</h4>
                              <p className="text-zinc-500 text-[10px] max-w-sm mt-1">
                                Tap "Add Bill to Ledger" or use the Sathi OCR scanner to automatically capture paper bills immediately!
                              </p>
                            </div>
                          ) : (
                            filteredAndSortedExpenses.map((exp) => {
                              const payerUserObj = groupUsers.find((u) => u.id === exp.paidBy);
                              const splitTypeLabel = exp.splitType === 'equal' ? 'Equally Split' : `Type: ${exp.splitType}`;

                              return (
                                <div key={exp.id} className="p-4 hover:bg-white/2 transition-colors flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    <div className="w-10 h-10 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center text-lg shrink-0">
                                      {CATEGORIES[exp.category]?.emoji || '🧾'}
                                    </div>
                                    <div className="min-w-0">
                                      <h4 className="text-white text-xs font-bold leading-tight truncate">{exp.title}</h4>
                                      <div className="flex items-center gap-2 mt-1 flex-wrap font-sans text-[10px] text-zinc-500">
                                        <span>Paid by <strong className="text-zinc-300 font-medium">{payerUserObj?.name || 'Someone'}</strong></span>
                                        <span className="w-1 h-1 rounded-full bg-zinc-700" />
                                        <span>{new Date(exp.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                                        <span className="w-1 h-1 rounded-full bg-zinc-700" />
                                        <span className="capitalize text-zinc-400 font-mono bg-white/5 px-1.5 py-0.5 rounded text-[9px] border border-white/5">{splitTypeLabel}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3.5 ml-auto">
                                    <div className="text-right">
                                      <span className="text-sm font-bold text-white font-mono block">
                                        {exp.currency} {exp.amount.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                                      </span>
                                      {/* Specific active user impact display */}
                                      <span className="text-[9px] text-zinc-500 font-sans mt-0.5 block">
                                        {exp.paidBy === currentUser.id ? (
                                          <span className="text-emerald-400 font-medium">You Lent All</span>
                                        ) : (
                                          <span className="text-rose-400 font-medium">You Owe Share</span>
                                        )}
                                      </span>
                                    </div>
                                    <button
                                      id={`delete_exp_btn_${exp.id}`}
                                      onClick={() => handleDeleteExpense(exp.id, exp.title)}
                                      className="text-zinc-500 hover:text-red-400 transition-colors p-2 text-xs"
                                      title="Remove transaction"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </GlassCard>
                    </div>
                  )}

                  {/* BALANCES & TRANSACTION MINIMIZER PANEL */}
                  {currentGroupTab === 'settle' && (
                    <div className="space-y-6 text-sans">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        
                        {/* Who owes what details list */}
                        <GlassCard className="p-5">
                          <h4 className="text-white text-xs font-bold uppercase tracking-widest font-sans mb-3 flex items-center gap-1.5 border-b border-white/5 pb-2">
                            <span>🧠</span> Smart optimized transfers suggestion
                          </h4>
                          
                          <div className="space-y-3.5 py-1">
                            {optimizedDebts.length === 0 ? (
                              <div className="text-center p-8 flex flex-col items-center">
                                <span className="text-3xl">🎉</span>
                                <h5 className="text-white text-xs font-semibold mt-1">Balances Settled Clean!</h5>
                                <p className="text-zinc-500 text-[10px]">No pending debts. Room accounts are perfectly aligned!</p>
                              </div>
                            ) : (
                              optimizedDebts.map((debt, index) => {
                                const fromUserObj = groupUsers.find((u) => u.id === debt.from);
                                const toUserObj = groupUsers.find((u) => u.id === debt.to);

                                return (
                                  <div key={index} className="flex items-center justify-between p-3 rounded-2xl bg-zinc-950/40 border border-white/5 hover:border-emerald-500/10 transition-all">
                                    <div className="flex items-center gap-3">
                                      {/* Mini avatar overlap list */}
                                      <div className="relative flex items-center font-sans tracking-wide shrink-0">
                                        <img src={fromUserObj?.avatarUrl} className="w-8 h-8 rounded-full border border-rose-500/40 object-cover" alt="Owes" />
                                        <ArrowRightLeft className="w-3.5 h-3.5 text-zinc-500 mx-1 bg-zinc-950 p-0.5 rounded-full" />
                                        <img src={toUserObj?.avatarUrl} className="w-8 h-8 rounded-full border border-emerald-500/40 object-cover" alt="Owed" />
                                      </div>
                                      <div>
                                        <p className="text-zinc-300 text-xs">
                                          <strong className="text-white font-semibold">{fromUserObj?.name || 'Someone'}</strong> owes{' '}
                                          <strong className="text-white font-semibold">{toUserObj?.name || 'Friend'}</strong>
                                        </p>
                                        <span className="text-[10px] text-zinc-500 block mt-0.5 font-mono">
                                          Minimized Transaction Gateway
                                        </span>
                                      </div>
                                    </div>

                                    <div className="text-right flex items-center gap-2">
                                      <span className="text-sm font-bold text-rose-400 font-mono">
                                        {debt.currency} {debt.amount.toLocaleString()}
                                      </span>
                                      {/* Active trigger quick settle up clicker */}
                                      {debt.from === currentUser.id && (
                                        <button
                                          id={`quick_settle_action_${index}`}
                                          onClick={() => launchQuickSettle(debt)}
                                          className="py-1 px-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:opacity-90 active:scale-95 text-zinc-950 font-bold text-[10px] font-sans transition-all"
                                        >
                                          Settle up
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </GlassCard>

                        {/* Individual net breakdown chart details */}
                        <GlassCard className="p-5">
                          <h4 className="text-white text-xs font-bold uppercase tracking-widest font-sans mb-3 flex items-center gap-1.5 border-b border-white/5 pb-2">
                            <span>👥</span> Sathi accounts member ledger
                          </h4>
                          
                          <div className="space-y-3.5 py-1">
                            {groupUsers.map((m) => {
                              // Retrieve net balances for currencies active in expenses
                              const subBal = groupBalances[m.id]?.[activeCurrency] || 0;
                              const isCreditor = subBal >= 0.05;

                              return (
                                <div key={m.id} className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <img src={m.avatarUrl} className="w-8 h-8 rounded-full object-cover border border-white/5" alt="prop" />
                                    <div>
                                      <span className="text-white text-xs font-semibold block leading-none">{m.name}</span>
                                      <span className="text-[9px] text-zinc-500 font-sans block mt-1">
                                        {m.id === currentUser.id ? 'Active (You)' : 'Group Member'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="text-right font-mono text-xs">
                                    {subBal !== 0 ? (
                                      <span className={isCreditor ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                        {isCreditor ? 'Owed' : 'Owes'}: {activeCurrency} {Math.abs(subBal).toLocaleString()}
                                      </span>
                                    ) : (
                                      <span className="text-zinc-500">Balance: Rs.0</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </GlassCard>

                      </div>
                    </div>
                  )}

                  {/* GROUP SOCIAL TIMELINE & MEMORIES WALL */}
                  {currentGroupTab === 'timeline' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-sans">
                      
                      {/* Left: Memory Form submission block */}
                      <div className="lg:col-span-1">
                        <GlassCard className="p-5">
                          <h3 className="text-white text-xs font-bold uppercase tracking-widest font-display mb-3 flex items-center gap-1.5 border-b border-white/5 pb-2">
                            <span>📸</span> Capture trip moments & receipts
                          </h3>
                          <form onSubmit={submitTimelineMemory} className="space-y-4">
                            <div>
                              <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Interactive photo URL</label>
                              <input
                                type="url"
                                placeholder="https://images.unsplash.com/your-peak-photo"
                                value={timelinePhotoUrl}
                                onChange={(e) => setTimelinePhotoUrl(e.target.value)}
                                className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:border-cyan-500/50 outline-none"
                              />
                              <p className="text-[9px] text-zinc-500 mt-1">Leave empty to post a custom text/activity story card.</p>
                            </div>
                            <div>
                              <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Story Caption Caption</label>
                              <textarea
                                rows={3}
                                placeholder="Aarav completed the trek in record time (with 3 breaks)! 😂🏔️"
                                value={timelineCaption}
                                onChange={(e) => setTimelineCaption(e.target.value)}
                                className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:border-cyan-500/50 outline-none resize-none"
                                required
                              />
                            </div>

                            <button
                              id="post_memory_wall_btn"
                              disabled={isUploadingMemory}
                              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 text-zinc-950 font-bold text-xs"
                            >
                              Post story to Sathi Wall
                            </button>
                          </form>
                        </GlassCard>
                      </div>

                      {/* Right: Memories Wall lists block */}
                      <div className="lg:col-span-2 space-y-4">
                        <h3 className="text-white text-xs font-bold uppercase tracking-widest font-sans px-1">
                          ⛰️ Himalayan Timeline Wall Memories
                        </h3>

                        {timeline.length === 0 ? (
                          <GlassCard className="p-8 text-center flex flex-col items-center">
                            <span className="text-3xl">☕</span>
                            <h5 className="text-white text-xs font-semibold mt-1">No Memories Posted Yet</h5>
                            <p className="text-zinc-500 text-[10px]">Post images, tea breaks, or fun stories with roommates!</p>
                          </GlassCard>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {timeline.map((item) => {
                              const usr = groupUsers.find((u) => u.id === item.userId);
                              return (
                                <GlassCard key={item.id} className="relative flex flex-col h-fit">
                                  {item.type === 'photo' && item.mediaUrl && (
                                    <div className="h-44 w-full overflow-hidden">
                                      <img src={item.mediaUrl} className="w-full h-full object-cover" alt="Memory" />
                                    </div>
                                  )}
                                  <div className="p-4 flex-1">
                                    <div className="flex items-center gap-2 mb-2.5">
                                      <img src={usr?.avatarUrl} className="w-6 h-6 rounded-full object-cover border border-white/5" alt="avatar" />
                                      <div>
                                        <span className="text-white text-xs font-semibold block leading-none">{usr?.name || 'Buddy'}</span>
                                        <span className="text-[8px] text-zinc-500 font-mono block mt-0.5">
                                          {new Date(item.timestamp).toLocaleDateString()}
                                        </span>
                                      </div>
                                    </div>
                                    <p className="text-zinc-300 text-xs leading-normal font-sans italic">
                                      "{item.caption}"
                                    </p>
                                  </div>
                                </GlassCard>
                              );
                            })}
                          </div>
                        )}
                      </div>

                    </div>
                  )}

                  {/* SATHISPLIT ROAST PANEL */}
                  {currentGroupTab === 'roast' && (
                    <div className="max-w-3xl mx-auto font-sans">
                      <GlassCard className="p-6 relative bg-gradient-to-b from-amber-500/10 to-transparent border-amber-500/20">
                        {/* Witty Sparkle Decorators */}
                        <div className="absolute top-4 right-4 text-xl animate-pulse">💡</div>
                        
                        <div className="flex items-center gap-3.5 mb-4 pb-2 border-b border-white/5">
                          <div className="p-1 px-2 rounded-lg bg-amber-500/15 text-amber-400 text-xs">🔥 AI</div>
                          <div>
                            <h3 className="text-white font-bold text-sm leading-none">Sathi AI Room Roast Companion</h3>
                            <p className="text-[9px] text-zinc-500 font-mono mt-0.5">Prompt model output: gemini-3.5-flash</p>
                          </div>
                        </div>

                        {loadingRoast ? (
                          <div className="p-10 flex flex-col items-center justify-center space-y-3">
                            <span className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin inline-block" />
                            <h5 className="text-zinc-400 text-xs font-semibold leading-none">Scanning roommates spreadsheets accounts...</h5>
                            <p className="text-[10px] text-zinc-600 font-mono">Gemini AI is structuring a lighthearted financial advice draft...</p>
                          </div>
                        ) : (
                          <div className="space-y-5">
                            <div className="text-xs text-zinc-300 leading-relaxed font-sans whitespace-pre-wrap select-all">
                              {aiRoastText || "No analyzed roast file. Click Generate below to summon SathiSplit AI budget calculations!"}
                            </div>

                            <button
                              id="regenerate_ai_roast_btn"
                              onClick={fetchAiInsights}
                              className="w-full mt-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-zinc-950 font-bold text-xs hover:opacity-95 transition-all flex items-center justify-center gap-1.5"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Re-Generate Witty Budget Roast & Tips</span>
                            </button>
                          </div>
                        )}
                      </GlassCard>
                    </div>
                  )}

                </div>
              </div>
            )}

          </main>
        </div>
      )}

      {/* FLOAT CHATBOT WRAPPER INTEGRATOR */}
      {currentUser && activeGroup && (
        <SathiChatbot
          groupId={activeGroupId}
          activeGroupExpenses={expenses}
        />
      )}

      {/* -------------------------------------------------------------
          MODALS ARCHITECTURE WRAPPERS
          ------------------------------------------------------------- */}
      
      {/* MODAL: CREATE NEW SPLIT GROUP */}
      {showAddGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity font-sans">
          <div className="absolute inset-0" onClick={() => setShowAddGroup(false)} />
          <div className="relative w-full max-w-sm overflow-hidden bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl z-10 p-6">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
              <h3 className="text-white text-md font-bold">🏠 Build Private Sathi Room</h3>
              <button onClick={() => setShowAddGroup(false)} className="text-zinc-500 hover:text-white text-lg">✕</button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Group Name</label>
                <input
                  type="text"
                  placeholder="Koteshwor Roommates, Nepal Trip Pokhara..."
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:border-emerald-500/50 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Short Description</label>
                <input
                  type="text"
                  placeholder="Weekly lunches, rent sharing, trek teas"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:border-emerald-500/50 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Category Category</label>
                  <select
                    className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2 outline-none focus:border-emerald-500/50"
                    value={newGroupCat}
                    onChange={(e: any) => setNewGroupCat(e.target.value)}
                  >
                    <option value="roommates">🏠 Roommates</option>
                    <option value="trip">🏔️ Holiday Trip</option>
                    <option value="lunch">🥟 Cafés & Lunch</option>
                    <option value="sports">🏏 sports</option>
                    <option value="other">🧬 other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Default Currency</label>
                  <select
                    className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2 outline-none focus:border-emerald-500/50"
                    value={newGroupCur}
                    onChange={(e) => setNewGroupCur(e.target.value)}
                  >
                    <option value="NPR">₨ NPR (Rs.)</option>
                    <option value="USD">$ USD ($)</option>
                    <option value="INR">₹ INR (₹)</option>
                    <option value="EUR">€ EUR (€)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Custom Join Code (Optional)</label>
                <input
                  type="text"
                  placeholder="MYTRIP26"
                  value={newGroupCode}
                  onChange={(e) => setNewGroupCode(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 focus:border-emerald-500/50 outline-none uppercase font-mono"
                />
              </div>

              <button
                id="submit_new_group_btn"
                type="submit"
                className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-zinc-950 font-bold font-sans text-xs active:scale-95 transition-all"
              >
                Assemble Split Ledger
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: JOIN EXISTING SPLIT ROOM BY CODE */}
      {showJoinGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity font-sans">
          <div className="absolute inset-0" onClick={() => setShowJoinGroup(false)} />
          <div className="relative w-full max-w-sm overflow-hidden bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl z-10 p-6">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
              <h3 className="text-white text-md font-bold">🔑 Join Sathi Splitting Ledgers</h3>
              <button onClick={() => setShowJoinGroup(false)} className="text-zinc-500 hover:text-white text-lg">✕</button>
            </div>

            <form onSubmit={handleJoinByCode} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1.5 font-sans">Workspace Invite Code</label>
                <input
                  type="text"
                  placeholder="e.g. NEPAL2026"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 text-center font-mono text-sm tracking-widest text-white rounded-xl px-3.5 py-3 focus:border-cyan-500/50 outline-none uppercase"
                  required
                />
              </div>
              <button
                id="submit_join_code_btn"
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 and to-blue-400 text-zinc-950 font-bold font-sans text-xs active:scale-95 transition-all"
              >
                Request Access Split Card
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD BILL TO LEDGER WITH SATHI OCR SCANNER */}
      {showAddExpense && activeGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto transition-opacity font-sans">
          <div className="absolute inset-0" onClick={() => setShowAddExpense(false)} />
          <div className="relative w-full max-w-lg overflow-hidden bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl z-10 p-6 my-8">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
              <h3 className="text-white text-md font-bold flex items-center gap-2">
                <span>🧾</span> Add shared bill to "{activeGroup.name}"
              </h3>
              <button onClick={() => setShowAddExpense(false)} className="text-zinc-500 hover:text-white text-lg">✕</button>
            </div>

            {/* OCR Scanner widget on top */}
            <div className="mb-5">
              <OcrScannerPanel
                onScanCompleted={handleOcrCompleted}
                currency={activeCurrency}
              />
            </div>

            <form onSubmit={handleAddExpenseFormSubmit} className="space-y-4 text-xs">
              
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Bill Title</label>
                  <input
                    type="text"
                    placeholder="Lakeside Thakali Feast..."
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    className="w-full bg-zinc-950 border border-white/10 text-white rounded-xl px-3.5 py-2.5 outline-none focus:border-emerald-500/50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Bill Cost ({activeCurrency})</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full bg-zinc-950 border border-white/10 font-mono text-white rounded-xl px-3.5 py-2.5 outline-none focus:border-emerald-500/50"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Paid By (Payer)</label>
                  <select
                    className="w-full bg-zinc-950 border border-white/10 text-white rounded-xl px-3.5 py-2 outline-none focus:border-emerald-500/50"
                    value={expPaidBy}
                    onChange={(e) => setExpPaidBy(e.target.value)}
                  >
                    {groupUsers.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} (ID: {u.id === currentUser.id ? 'You' : u.id.slice(-4)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Expense Category</label>
                  <select
                    className="w-full bg-zinc-950 border border-white/10 text-white rounded-xl px-3.5 py-2 outline-none focus:border-emerald-500/50"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                  >
                    <option value="food">🥟 Food & Momos</option>
                    <option value="travel">🏔️ Travel Pokhara</option>
                    <option value="rent">🏠 Flat Rent</option>
                    <option value="utilities">⚡ Internet submeter</option>
                    <option value="shopping">🛍️ Groceries BhatBhateni</option>
                    <option value="other">⚙️ Other Bill</option>
                  </select>
                </div>
              </div>

              {/* Advanced split matrix adjustments */}
              <div className="p-3 bg-zinc-950/40 border border-white/5 rounded-xl space-y-2">
                <div className="flex items-center justify-between border-b border-white/5 pb-1.5 mb-2.5">
                  <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wide">Advance Split Type</span>
                  <div className="flex gap-1.5 font-sans">
                    {['equal', 'exact', 'percentage', 'shares'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setExpSplitType(t as any)}
                        className={`px-2 py-0.5 rounded text-[9px] capitalize transition-all ${
                          expSplitType === t
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 font-bold'
                            : 'bg-white/5 text-zinc-500 text-[9px]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Split inputs lists per active user */}
                {expSplitType !== 'equal' && (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {groupUsers.map((u) => (
                      <div key={u.id} className="flex items-center justify-between gap-4">
                        <span className="text-zinc-400 text-xs truncate">{u.name}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            placeholder="0"
                            className="bg-zinc-900 border border-white/10 rounded px-2 py-1 w-20 text-right font-mono text-white text-xs outline-none focus:border-emerald-500/50"
                            value={expSplitsMap[u.id] !== undefined ? expSplitsMap[u.id] : ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setExpSplitsMap((prev) => ({ ...prev, [u.id]: val }));
                            }}
                          />
                          <span className="text-zinc-500 text-[10px] uppercase">
                            {expSplitType === 'exact' ? activeCurrency : expSplitType === 'percentage' ? '%' : 'part'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {expSplitType === 'equal' && (
                  <p className="text-[10px] text-zinc-500 font-sans italic">
                    Cost is auto divided perfectly among all {groupUsers.length} roommates/trip details equally.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1 font-sans">Notes or itemization details</label>
                <input
                  type="text"
                  placeholder="Items bought at bhatbhateni..."
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 text-white rounded-xl px-3.5 py-2.5 outline-none focus:border-emerald-500/50"
                />
              </div>

              <button
                id="submit_group_expense_bill"
                type="submit"
                className="w-full mt-2 py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-zinc-950 font-bold font-sans text-xs active:scale-95 transition-all"
              >
                Assemble bill to splitting ledger
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CORE SETTLEMENT & REAL QR CODE PAYMENT MOCK INTEGRATIONS */}
      {showSettleModal && (
        <SettleUpModal
          isOpen={showSettleModal}
          onClose={() => setShowSettleModal(false)}
          members={groupUsers}
          currentUserId={currentUser.id}
          defaultFromId={settleFromId}
          defaultToId={settleToId}
          defaultAmount={settleAmount}
          defaultCurrency={activeCurrency}
          onSettleSuccess={handleSettleUpSuccess}
        />
      )}

    </div>
  );
}
