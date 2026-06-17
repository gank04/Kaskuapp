/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  PlusCircle, 
  MinusCircle, 
  TrendingUp, 
  TrendingDown, 
  Layers, 
  Lock, 
  Unlock, 
  Settings, 
  Eye, 
  EyeOff, 
  ChevronRight, 
  Trash2, 
  UserPlus, 
  LogIn, 
  LogOut, 
  ShieldCheck, 
  Sliders, 
  Sparkles, 
  Calendar,
  AlertTriangle,
  Info,
  DollarSign,
  Sun,
  Moon,
  FileText,
  Coins,
  RotateCcw,
  Percent
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { User, Category, SubCategory, Transaction, TransactionType } from './types';
import { createDefaultCategoriesAndSubs, createDefaultTransactions, PRE_REG_USER } from './initialData';

export default function App() {
  // --- AUTH STATES ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'passcode'>('login');
  
  // Login input fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPasscode, setLoginPasscode] = useState('');
  
  // Register input fields
  const [regUsername, setRegUsername] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPasscode, setRegPasscode] = useState('');
  
  // Direct passcode entry state (for fast entrance)
  const [directPasscodeCode, setDirectPasscodeCode] = useState('');

  // --- BUSINESS LOGIC STATES ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  
  // --- SECURITY MASK STATE (True means hidden) ---
  const [isIncomeHidden, setIsIncomeHidden] = useState<boolean>(true);
  const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
  const [tempPasscodeAttempt, setTempPasscodeAttempt] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  // --- SUB DASHBOARD TABS ---
  // 'dashboard' | 'sub1' (pemasukan) | 'sub2' (kategori & target) | 'sub3' (kode khusus) | 'calendar' (Kalender Keuangan)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'sub1' | 'sub2' | 'sub3' | 'calendar'>('dashboard');

  // --- CHART OPTIONS ---
  const [trendView, setTrendView] = useState<'weekly' | 'monthly' | 'cumulative'>('monthly');

  // --- FORM SUBMISSION STATES ---
  // Main form (dashboard) or sub form (pemasukan)
  const [formType, setFormType] = useState<TransactionType>('expense');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formCategoryId, setFormCategoryId] = useState<string>('');
  const [formSubCategoryId, setFormSubCategoryId] = useState<string>('');
  const [formNote, setFormNote] = useState<string>('');
  const [formDate, setFormDate] = useState<string>('');

  // Manage Category Settings States (Sub Dashboard 2)
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<TransactionType>('expense');
  const [newCatLimitGoal, setNewCatLimitGoal] = useState<string>('');
  const [editingLimitGoalId, setEditingLimitGoalId] = useState<string | null>(null);
  const [editingLimitGoalVal, setEditingLimitGoalVal] = useState<string>('');

  // Manage Sub Category Settings
  const [newSubName, setNewSubName] = useState('');
  const [newSubParentId, setNewSubParentId] = useState('');

  // Custom code for login state
  const [newPasscodeSetting, setNewPasscodeSetting] = useState('');
  const [passcodeUpdateSuccess, setPasscodeUpdateSuccess] = useState('');

  // Export PDF loading state
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // Simulasi penghematan (categoryId -> % cut, default 0)
  const [savingsCuts, setSavingsCuts] = useState<Record<string, number>>({});

  // Deletion Confirmation Modal State
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);

  // Dashboard transaction list filter states
  const [filterCategoryId, setFilterCategoryId] = useState<string>('all');
  const [filterSubCategoryId, setFilterSubCategoryId] = useState<string>('all');

  // States for financial calendar
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [selectedCalendarDateStr, setSelectedCalendarDateStr] = useState<string>(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });

  const INDONESIAN_MONTHS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const handlePrevMonth = () => {
    setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1));
  };
  
  const handleNextMonth = () => {
    setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1));
  };
  
  const handleTodayMonth = () => {
    const today = new Date();
    setCalendarDate(today);
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    setSelectedCalendarDateStr(`${y}-${m}-${d}`);
  };

  const getDaysOffset = () => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    return firstDay === 0 ? 6 : firstDay - 1;
  };

  // Alert Banner message
  const [appAlert, setAppAlert] = useState<{message: string; type: 'success' | 'amber'} | null>(null);

  // Trigger appAlert
  const triggerAlert = (message: string, type: 'success' | 'amber' = 'success') => {
    setAppAlert({ message, type });
    setTimeout(() => {
      setAppAlert(null);
    }, 4000);
  };

  // --- THEME STATE ---
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('pk_theme');
    return (saved === 'light' || saved === 'dark') ? saved : 'dark';
  });

  const isDark = theme === 'dark';

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('pk_theme', next);
    triggerAlert(`Tema diubah menjadi mode ${next === 'dark' ? 'Gelap' : 'Terang'}`, 'success');
  };

  const styles = {
    bg: isDark ? 'bg-[#090616]' : 'bg-[#fafbfe]',
    text: isDark ? 'text-[#f1f5f9]' : 'text-[#1e293b]',
    textMuted: isDark ? 'text-[#8f91b5]' : 'text-[#64748b]',
    textHeading: isDark ? 'text-white' : 'text-[#0f172a]',
    card: isDark ? 'bg-[#130f26]/60 backdrop-blur-xl border-[#2c245c] text-white shadow-[0_8px_32px_rgba(0,0,0,0.4)]' : 'bg-white border-slate-200/80 text-[#0f172a] shadow-[0_2px_12px_rgba(0,0,0,0.02)]',
    cardDeep: isDark ? 'bg-[#0b0819]/80 border-[#221c4a]' : 'bg-[#f1f5f9]/80 border-slate-200/80 text-[#0f172a]',
    header: isDark ? 'bg-[#0a0518]/90 backdrop-blur-md border-[#2c245c]' : 'bg-white/90 border-[#e2e8f0] text-[#0f172a]',
    input: isDark ? 'bg-[#161230]/70 border-[#32296d] text-white placeholder-[#5e5c8a] focus:bg-[#1a153b] focus:border-purple-550' : 'bg-white border-slate-250 text-[#0f172a] placeholder-slate-400 focus:bg-[#f1f5f9]',
    select: isDark ? 'bg-[#130f26] border-[#32296d] text-white font-medium' : 'bg-white border-slate-250 text-[#0f172a] font-medium',
    border: isDark ? 'border-[#2c245c]' : 'border-slate-200',
    borderSoft: isDark ? 'border-[#1d1742]' : 'border-slate-100',
    hoverBg: isDark ? 'hover:bg-[#1e183d]' : 'hover:bg-[#f1f5f9]',
    hoverBgMore: isDark ? 'hover:bg-[#282154]' : 'hover:bg-[#e2e8f0]',
    badge: isDark ? 'bg-[#1e183d] border-[#352c6f] text-indigo-300' : 'bg-slate-100 border-slate-200 text-[#475569]',
    navActive: isDark ? 'bg-[#4833a6] border-[#6b51e0] text-purple-100 font-bold shadow-[0_4px_20px_rgba(139,92,246,0.25)]' : 'bg-indigo-50 border-indigo-200 text-indigo-600',
    navInactive: isDark ? 'border-transparent text-[#8f91b5] hover:bg-[#1e183d]/50 hover:text-white' : 'border-transparent text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a]',
    subBar: isDark ? 'bg-[#080512] border-[#221c4a]' : 'bg-[#f1f5f9] border-slate-200/80',
    textLabel: isDark ? 'text-[#a8aacc]' : 'text-[#334155]',
    cellHover: isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-100/40',
  };

  // --- LOAD AND PERSIST LOGICT ---
  useEffect(() => {
    // 1. Initialise users if not present
    const storedUsers = localStorage.getItem('pk_users');
    if (!storedUsers) {
      localStorage.setItem('pk_users', JSON.stringify([PRE_REG_USER]));
    }
    
    // Auto-login pre-registered demo user if no current login is active
    const activeSession = localStorage.getItem('pk_active_user');
    if (activeSession) {
      const parsedUser = JSON.parse(activeSession) as User;
      setCurrentUser(parsedUser);
      loadUserData(parsedUser.id);
    } else {
      // Prompt for passcode or standard credentials
      setAuthMode('passcode');
    }
  }, []);

  // --- INTERMEDIARY THEME EFFECTS ---
  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
      document.body.style.backgroundColor = '#f8fafc';
      document.body.style.color = '#1e293b';
    } else {
      document.body.classList.remove('light-mode');
      document.body.style.backgroundColor = '#080c18';
      document.body.style.color = '#f1f5f9';
    }
  }, [theme]);

  const loadUserData = (userId: string) => {
    // Categories
    const storedCats = localStorage.getItem(`pk_cats_${userId}`);
    const storedSubs = localStorage.getItem(`pk_subs_${userId}`);
    const storedTx = localStorage.getItem(`pk_tx_${userId}`);

    if (storedCats && storedSubs) {
      setCategories(JSON.parse(storedCats));
      setSubCategories(JSON.parse(storedSubs));
    } else {
      const defaults = createDefaultCategoriesAndSubs(userId);
      setCategories(defaults.categories);
      setSubCategories(defaults.subCategories);
      localStorage.setItem(`pk_cats_${userId}`, JSON.stringify(defaults.categories));
      localStorage.setItem(`pk_subs_${userId}`, JSON.stringify(defaults.subCategories));
    }

    if (storedTx) {
      setTransactions(JSON.parse(storedTx));
    } else {
      const defaultTx = createDefaultTransactions(userId);
      setTransactions(defaultTx);
      localStorage.setItem(`pk_tx_${userId}`, JSON.stringify(defaultTx));
    }

    // Set default category item in forms
    const freshCats = storedCats ? JSON.parse(storedCats) : createDefaultCategoriesAndSubs(userId).categories;
    const defaultExpenseId = freshCats.find((c: any) => c.type === 'expense')?.id || '';
    setFormCategoryId(defaultExpenseId);
    
    // Set current date
    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setFormDate(todayStr);
  };

  // Sync to local storage on transactional shifts
  const saveTransactionsToStorage = (updatedTx: Transaction[], userId: string) => {
    setTransactions(updatedTx);
    localStorage.setItem(`pk_tx_${userId}`, JSON.stringify(updatedTx));
  };

  const saveCategoriesToStorage = (updatedCats: Category[], userId: string) => {
    setCategories(updatedCats);
    localStorage.setItem(`pk_cats_${userId}`, JSON.stringify(updatedCats));
  };

  const saveSubCategoriesToStorage = (updatedSubs: SubCategory[], userId: string) => {
    setSubCategories(updatedSubs);
    localStorage.setItem(`pk_subs_${userId}`, JSON.stringify(updatedSubs));
  };

  // --- ACTIONS ---
  
  // Register Handle
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername || !regFullName || !regPasscode) {
      triggerAlert('Mohon lengkapi semua isian registrasi.', 'amber');
      return;
    }

    const storedUsers = JSON.parse(localStorage.getItem('pk_users') || '[]');
    const exists = storedUsers.some((u: User) => u.username.toLowerCase() === regUsername.toLowerCase());
    
    if (exists) {
      triggerAlert('Username ini sudah terdaftar. Silakan gunakan username lain.', 'amber');
      return;
    }

    const newUser: User = {
      id: 'user-' + Math.random().toString(36).substring(2, 11),
      username: regUsername.trim(),
      fullName: regFullName.trim(),
      passcode: regPasscode.trim()
    };

    localStorage.setItem('pk_users', JSON.stringify([...storedUsers, newUser]));
    triggerAlert('Registrasi sukses! Silakan login menggunakan akun baru Anda.');
    setAuthMode('login');
    setLoginUsername(newUser.username);
  };

  // Login Handle
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername || !loginPasscode) {
      triggerAlert('Harap masukkan username dan kode khusus.', 'amber');
      return;
    }

    const storedUsers = JSON.parse(localStorage.getItem('pk_users') || '[]');
    const found = storedUsers.find(
      (u: User) => u.username.toLowerCase() === loginUsername.toLowerCase() && u.passcode === loginPasscode
    );

    if (found) {
      setCurrentUser(found);
      localStorage.setItem('pk_active_user', JSON.stringify(found));
      loadUserData(found.id);
      triggerAlert(`Selamat datang kembali, ${found.fullName}!`);
    } else {
      triggerAlert('Kombinasi Username dan Kode Khusus tidak tepat.', 'amber');
    }
  };

  // Quick Passcode Access login handle
  const handlePasscodeDirectLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directPasscodeCode) {
      triggerAlert('Harap masukkan Kode Khusus.', 'amber');
      return;
    }

    const storedUsers = JSON.parse(localStorage.getItem('pk_users') || '[]');
    const found = storedUsers.find((u: User) => u.passcode === directPasscodeCode);

    if (found) {
      setCurrentUser(found);
      localStorage.setItem('pk_active_user', JSON.stringify(found));
      loadUserData(found.id);
      triggerAlert(`Login Sukses via Kode Akses! Halo, ${found.fullName}`);
    } else {
      triggerAlert('Kode Khusus tidak cocok dengan pengguna terdaftar mana pun.', 'amber');
    }
  };

  // Logout process
  const handleLogout = () => {
    localStorage.removeItem('pk_active_user');
    setCurrentUser(null);
    setTransactions([]);
    setCategories([]);
    setSubCategories([]);
    setIsIncomeHidden(true);
    setAuthMode('passcode');
    setDirectPasscodeCode('');
    setLoginPasscode('');
    triggerAlert('Anda telah keluar dari aplikasi.');
  };

  // Add Transaction Trigger
  const handleAddTransaction = (e: React.FormEvent, customType?: TransactionType) => {
    e.preventDefault();
    if (!currentUser) return;

    const amountNum = parseFloat(formAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      triggerAlert('Jumlah uang harus bernilai positif dan tidak kosong.', 'amber');
      return;
    }

    if (!formCategoryId) {
      triggerAlert('Silakan pilih salah satu kategori terlebih dahulu.', 'amber');
      return;
    }

    const usedType = customType || formType;

    const newTx: Transaction = {
      id: 'tx-' + Math.random().toString(36).substring(2, 11),
      type: usedType,
      amount: amountNum,
      categoryId: formCategoryId,
      subCategoryId: formSubCategoryId || undefined,
      note: formNote.trim() || (usedType === 'income' ? 'Pemasukan Kas' : 'Pengeluaran Umum'),
      date: formDate || new Date().toISOString().split('T')[0],
      userId: currentUser.id
    };

    const nextTx = [newTx, ...transactions];
    saveTransactionsToStorage(nextTx, currentUser.id);
    
    // Clear Form inputs
    setFormAmount('');
    setFormNote('');
    triggerAlert(`Berhasil mencatatkan ${usedType === 'income' ? 'pemasukan' : 'pengeluaran'} sebesar Rp ${amountNum.toLocaleString('id-ID')}`);
  };

  // Delete Transaction
  const handleDeleteTransaction = (id: string) => {
    if (!currentUser) return;
    const filtered = transactions.filter(t => t.id !== id);
    saveTransactionsToStorage(filtered, currentUser.id);
    triggerAlert('Catatan keuangan berhasil dihapus.');
  };

  // Export Monthly Financial Report to PDF
  const handleExportPDF = () => {
    if (!currentUser) return;
    setIsExportingPDF(true);

    try {
      const indonesianMonths = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      const today = new Date();
      const currentMonthName = indonesianMonths[today.getMonth()];
      const currentYear = today.getFullYear();
      
      const doc = new jsPDF();
      const primaryColor = [72, 51, 166]; // Nexaro dark purple (#4833a6)
      
      // TITLE HEADER BRANDING
      doc.setFillColor(9, 6, 22); // Background header band (#090616)
      doc.rect(0, 0, 210, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text('NEXARO WEALTH OVERVIEW', 14, 18);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(168, 170, 204);
      doc.text('Sistem Informasi & Manajemen Keuangan Pribadi Cerdas', 14, 25);
      
      // Top Right info block in header band
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('LAPORAN KEUANGAN BULANAN', 130, 16);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(`Periode: ${currentMonthName} ${currentYear}`, 130, 22);
      doc.text(`Unduh: ${today.toLocaleDateString('id-ID')} ${today.toLocaleTimeString('id-ID')}`, 130, 27);
      
      let currentY = 50;
      
      // USER META INFORMATION
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(33, 37, 41);
      doc.text('A. Rincian Pemilik Portofolio', 14, currentY);
      currentY += 6;
      
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text(`Nama Lengkap   : ${currentUser.fullName}`, 16, currentY);
      currentY += 5;
      doc.text(`Username             : @${currentUser.username}`, 16, currentY);
      currentY += 5;
      doc.text('Status Laporan        : Terverifikasi Aman (Sesi Autentikasi PIN)', 16, currentY);
      currentY += 12;

      // CASH FLOW SUMMARY BOXES
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(33, 37, 41);
      doc.text('B. Ringkasan Arus Kas Masuk & Keluar', 14, currentY);
      currentY += 6;

      // Card 1: Pemasukan
      doc.setFillColor(240, 253, 244); // light emerald
      doc.setDrawColor(220, 252, 231);
      doc.roundedRect(14, currentY, 56, 22, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(5, 150, 105); // emerald-600
      doc.text('TOTAL PEMASUKAN', 18, currentY + 6);
      doc.setFontSize(10.5);
      doc.setTextColor(6, 95, 70); // emerald-800
      doc.text(`Rp ${totalMonthlyIncome.toLocaleString('id-ID')}`, 18, currentY + 15);

      // Card 2: Pengeluaran
      doc.setFillColor(254, 242, 242); // light rose
      doc.setDrawColor(254, 226, 226);
      doc.roundedRect(77, currentY, 56, 22, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(225, 29, 72); // rose-600
      doc.text('TOTAL PENGELUARAN', 81, currentY + 6);
      doc.setFontSize(10.5);
      doc.setTextColor(159, 18, 57); // rose-800
      doc.text(`Rp ${totalMonthlyExpense.toLocaleString('id-ID')}`, 81, currentY + 15);

      // Card 3: Saldo Netto
      const netValue = totalMonthlyIncome - totalMonthlyExpense;
      const isPositive = netValue >= 0;
      doc.setFillColor(isPositive ? 239 : 255, isPositive ? 246 : 247, isPositive ? 255 : 237); // blue-50 vs amber-50
      doc.setDrawColor(isPositive ? 191 : 254, isPositive ? 219 : 215, isPositive ? 254 : 170);
      doc.roundedRect(140, currentY, 56, 22, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(isPositive ? 37 : 217, isPositive ? 99 : 119, isPositive ? 235 : 6); // blue-650 vs amber-600
      doc.text('SALDO NETTO (SISA)', 144, currentY + 6);
      doc.setFontSize(10.5);
      doc.setTextColor(isPositive ? 30 : 120, isPositive ? 58 : 53, isPositive ? 138 : 4); // blue-900 vs amber-900
      doc.text(`Rp ${netValue.toLocaleString('id-ID')}`, 144, currentY + 15);

      currentY += 32;

      // TARGET EXCLUSION AND LIMIT MONITORING
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(33, 37, 41);
      doc.text('C. Pencapaian Anggaran & Target Bulanan', 14, currentY);
      currentY += 6;

      const budgetItemsRows = categoryStatsExpense.map(cat => {
        const hasLimit = cat.limit && cat.limit > 0;
        const isOver = hasLimit && (cat.spentOrReceived > cat.limit);
        const ratio = hasLimit ? `${Math.round((cat.spentOrReceived / cat.limit!) * 100)}%` : '-';
        return [
          cat.name,
          'Pengeluaran (Limit)',
          hasLimit ? `Rp ${cat.limit!.toLocaleString('id-ID')}` : 'Tidak Berbatas',
          `Rp ${cat.spentOrReceived.toLocaleString('id-ID')}`,
          ratio,
          hasLimit ? (isOver ? 'OVER BUDGET' : 'AMAN') : 'TANPA LIMIT'
        ];
      });

      const goalItemsRows = categoryStatsIncome.map(cat => {
        const hasGoal = cat.goal && cat.goal > 0;
        const isReached = hasGoal && (cat.spentOrReceived >= cat.goal!);
        const ratio = hasGoal ? `${Math.round((cat.spentOrReceived / cat.goal!) * 100)}%` : '-';
        return [
          cat.name,
          'Pemasukan (Goal/Target)',
          hasGoal ? `Rp ${cat.goal!.toLocaleString('id-ID')}` : 'Tanpa Target',
          `Rp ${cat.spentOrReceived.toLocaleString('id-ID')}`,
          ratio,
          hasGoal ? (isReached ? 'TERCAPAI' : 'BELUM TERCAPAI') : 'TANPA TARGET'
        ];
      });

      const allBudgetAndGoalRows = [...budgetItemsRows, ...goalItemsRows];

      (doc as any).autoTable({
        startY: currentY,
        head: [['Kategori', 'Tipe Regulasi', 'Target Acuan', 'Realisasi Berjalan', 'Pencapaian', 'Status']],
        body: allBudgetAndGoalRows,
        theme: 'striped',
        headStyles: { fillColor: primaryColor },
        styles: { font: 'helvetica', fontSize: 8.5 },
        columnStyles: {
          5: { fontStyle: 'bold' }
        },
        willDrawCell: (data: any) => {
          if (data.column.index === 5 && data.section === 'body') {
            const txt = data.cell.raw;
            if (txt === 'OVER BUDGET' || txt === 'BELUM TERCAPAI') {
              data.cell.styles.textColor = [225, 29, 72];
            } else if (txt === 'AMAN' || txt === 'TERCAPAI') {
              data.cell.styles.textColor = [5, 150, 105];
            }
          }
        }
      });

      // Jump to a new page for detailed transaction listing
      doc.addPage();
      currentY = 20;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(33, 37, 41);
      doc.text('D. Jurnal Transaksi Mutasi Kas Bulanan', 14, currentY);
      currentY += 4;
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(110, 110, 110);
      doc.text(`Detail mutasi pembukuan kas masuk dan keluar selama bulan ${currentMonthName} ${currentYear}.`, 14, currentY);
      currentY += 6;

      const txTableRows = currentMonthTransactions.map(tx => {
        const cat = categories.find(c => c.id === tx.categoryId);
        const sub = subCategories.find(s => s.id === tx.subCategoryId);
        return [
          tx.date,
          tx.type === 'income' ? 'MASUK' : 'KELUAR',
          cat ? cat.name : 'Umum',
          sub ? sub.name : '-',
          tx.note || '-',
          `Rp ${tx.amount.toLocaleString('id-ID')}`
        ];
      });

      (doc as any).autoTable({
        startY: currentY,
        head: [['Tanggal', 'Tipe', 'Kategori', 'Sub-Kategori', 'Deskripsi / Memo', 'Nominal']],
        body: txTableRows,
        theme: 'striped',
        headStyles: { fillColor: primaryColor },
        styles: { font: 'helvetica', fontSize: 8.5 },
        columnStyles: {
          1: { fontStyle: 'bold' },
          5: { fontStyle: 'bold', halign: 'right' }
        },
        willDrawCell: (data: any) => {
          if (data.column.index === 1 && data.section === 'body') {
            const txt = data.cell.raw;
            if (txt === 'MASUK') {
              data.cell.styles.textColor = [5, 150, 105];
            } else {
              data.cell.styles.textColor = [225, 29, 72];
            }
          }
        }
      });

      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Digital Security Audit Document | Nexaro Portfolio Tracker | Halaman ${i} dari ${totalPages}`, 14, 287);
        doc.setDrawColor(240, 240, 240);
        doc.line(14, 283, 196, 283);
      }

      // Download the document
      doc.save(`Laporan_Keuangan_Nexaro_${currentMonthName}_${currentYear}.pdf`);
      triggerAlert(`Laporan Keuangan Bulanan (${currentMonthName} ${currentYear}) sukses diekspor ke PDF!`);
    } catch (error) {
      console.error(error);
      triggerAlert('Gagal memproses ekspor PDF laporan.', 'amber');
    } finally {
      setIsExportingPDF(false);
    }
  };

  // Unhide Income Validation
  const handleVerifyIncomePasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (tempPasscodeAttempt === currentUser.passcode) {
      setIsIncomeHidden(false);
      setPasscodeModalOpen(false);
      setTempPasscodeAttempt('');
      setPasscodeError('');
      triggerAlert('Kode PIN Terverifikasi! Nominal pemasukan kini ditampilkan.', 'success');
    } else {
      setPasscodeError('Kode PIN salah. Akses ditolak.');
    }
  };

  // Create Custom Category (Sub Dashboard 2)
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newCatName) return;

    const limitOrGoal = parseFloat(newCatLimitGoal);

    const newCat: Category = {
      id: 'cat-' + Math.random().toString(36).substring(2, 11),
      type: newCatType,
      name: newCatName.trim(),
      ...(newCatType === 'expense' 
        ? { limit: !isNaN(limitOrGoal) && limitOrGoal > 0 ? limitOrGoal : undefined } 
        : { goal: !isNaN(limitOrGoal) && limitOrGoal > 0 ? limitOrGoal : undefined }
      ),
      userId: currentUser.id
    };

    const updated = [...categories, newCat];
    saveCategoriesToStorage(updated, currentUser.id);
    setNewCatName('');
    setNewCatLimitGoal('');
    
    // Update active selections
    if (formType === newCatType && !formCategoryId) {
      setFormCategoryId(newCat.id);
    }

    triggerAlert(`Kategori "${newCat.name}" berhasil dibuat!`);
  };

  // Update Limit or Goal values
  const handleUpdateLimitGoal = (catId: string) => {
    if (!currentUser) return;
    const newVal = parseFloat(editingLimitGoalVal);
    
    const updated = categories.map(c => {
      if (c.id === catId) {
        if (c.type === 'expense') {
          return { ...c, limit: !isNaN(newVal) && newVal > 0 ? newVal : undefined };
        } else {
          return { ...c, goal: !isNaN(newVal) && newVal > 0 ? newVal : undefined };
        }
      }
      return c;
    });

    saveCategoriesToStorage(updated, currentUser.id);
    setEditingLimitGoalId(null);
    setEditingLimitGoalVal('');
    triggerAlert('Batas pengeluaran / target pemasukan telah diperbarui.');
  };

  // Remove Category and linked subcategories
  const handleDeleteCategory = (catId: string) => {
    if (!currentUser) return;
    const targetName = categories.find(c => c.id === catId)?.name || '';

    // Warn if active transactions use this
    const hasTx = transactions.some(t => t.categoryId === catId);
    if (hasTx) {
      if (!confirm(`Terdapat transaksi yang menggunakan kategori "${targetName}". Jika dihapus, transaksi ini akan kehilangan label-kategori. Lanjutkan?`)) {
        return;
      }
    }

    const filteredCats = categories.filter(c => c.id !== catId);
    const filteredSubs = subCategories.filter(s => s.categoryId !== catId);
    
    saveCategoriesToStorage(filteredCats, currentUser.id);
    saveSubCategoriesToStorage(filteredSubs, currentUser.id);

    if (formCategoryId === catId) {
      setFormCategoryId(filteredCats[0]?.id || '');
    }

    triggerAlert(`Kategori "${targetName}" berhasil dihapus.`);
  };

  // Create Sub Category (Sub Dashboard 2)
  const handleCreateSubCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newSubName || !newSubParentId) {
      triggerAlert('Nama Sub-Kategori dan Kategori Utama harus dipilih.', 'amber');
      return;
    }

    const newSub: SubCategory = {
      id: 'sub-' + Math.random().toString(36).substring(2, 11),
      categoryId: newSubParentId,
      name: newSubName.trim(),
      userId: currentUser.id
    };

    const updated = [...subCategories, newSub];
    saveSubCategoriesToStorage(updated, currentUser.id);
    setNewSubName('');
    triggerAlert(`Sub-kategori "${newSub.name}" berhasil ditambahkan.`);
  };

  // Delete Sub Category
  const handleDeleteSubCategory = (subId: string) => {
    if (!currentUser) return;
    const filtered = subCategories.filter(s => s.id !== subId);
    saveSubCategoriesToStorage(filtered, currentUser.id);
    triggerAlert('Sub-kategori berhasil dihapus.');
  };

  // Sub Dashboard 3: Update Custom Passcode for Login and View
  const handleUpdatePasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newPasscodeSetting) {
      triggerAlert(' PIN Baru tidak boleh kosong', 'amber');
      return;
    }

    const updatedUser: User = {
      ...currentUser,
      passcode: newPasscodeSetting.trim()
    };

    // Update inside storedUsers array
    const storedUsers = JSON.parse(localStorage.getItem('pk_users') || '[]');
    const nextUsers = storedUsers.map((u: User) => u.id === currentUser.id ? updatedUser : u);
    
    localStorage.setItem('pk_users', JSON.stringify(nextUsers));
    localStorage.setItem('pk_active_user', JSON.stringify(updatedUser));
    setCurrentUser(updatedUser);
    
    setPasscodeUpdateSuccess(`Kode keamanan berhasil diubah menjadi: "${newPasscodeSetting}"`);
    setNewPasscodeSetting('');
    triggerAlert('Kode khusus login & reveal Anda berhasil diperbarui!');
    
    setTimeout(() => {
      setPasscodeUpdateSuccess('');
    }, 6000);
  };

  // Filter categories by type
  const expenseCategories = categories.filter(c => c.type === 'expense');
  const incomeCategories = categories.filter(c => c.type === 'income');

  // Filter subcategories by selected form Category
  const activeFormSubs = subCategories.filter(s => s.categoryId === formCategoryId);

  // --- STATS CALCULATIONS ---
  const currentMonthTransactions = transactions.filter(t => {
    if (!t.date) return false;
    const txDate = new Date(t.date);
    const today = new Date();
    return txDate.getMonth() === today.getMonth() && txDate.getFullYear() === today.getFullYear();
  });

  const totalMonthlyIncome = currentMonthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalMonthlyExpense = currentMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const formatIDR = (num: number, hide: boolean = false) => {
    if (hide && isIncomeHidden) {
      return 'Rp ••••••••';
    }
    return 'Rp ' + num.toLocaleString('id-ID');
  };

  // Group by Category to show budget progress
  const getCategoryStats = (type: TransactionType) => {
    const list = type === 'expense' ? expenseCategories : incomeCategories;
    return list.map(cat => {
      const parentMatchedToday = currentMonthTransactions.filter(t => t.categoryId === cat.id);
      const totalAmount = parentMatchedToday.reduce((sum, t) => sum + t.amount, 0);
      const targetValue = type === 'expense' ? cat.limit : cat.goal;
      
      // Calculate Sub-Category Breakdown for sub tooltip / sub info
      const subBreakdown = subCategories
        .filter(s => s.categoryId === cat.id)
        .map(sub => {
          const amt = parentMatchedToday.filter(t => t.subCategoryId === sub.id).reduce((sum, t) => sum + t.amount, 0);
          return { name: sub.name, amount: amt };
        })
        .filter(sb => sb.amount > 0);

      return {
        ...cat,
        spentOrReceived: totalAmount,
        target: targetValue,
        percentage: targetValue ? Math.min((totalAmount / targetValue) * 100, 100) : 0,
        subBreakdown
      };
    });
  };

  const categoryStatsExpense = getCategoryStats('expense');
  const categoryStatsIncome = getCategoryStats('income');

  // Calculate fields for the Pie Chart representing monthly expense distribution
  const pieCOLORS = [
    '#6366f1', // Indigo
    '#a855f7', // Purple
    '#ec4899', // Pink
    '#14b8a6', // Teal
    '#f59e0b', // Amber
    '#0ea5e9', // Sky Blue
    '#f43f5e', // Rose
    '#10b981', // Emerald
    '#d946ef', // Fuchsia
  ];

  const activeExpenseStats = categoryStatsExpense.filter(cat => cat.spentOrReceived > 0);
  const pieChartData = activeExpenseStats.map(cat => ({
    name: cat.name,
    value: cat.spentOrReceived,
  }));
  const totalExpensesActive = activeExpenseStats.reduce((sum, cat) => sum + cat.spentOrReceived, 0);

  // Menghitung simulasi penghematan secara dinamis
  const totalSimulatedSavings = categoryStatsExpense.reduce((sum, cat) => {
    const cutPercent = savingsCuts[cat.id] || 0;
    const savingsAmount = (cat.spentOrReceived * cutPercent) / 100;
    return sum + savingsAmount;
  }, 0);

  const originalEndBalance = totalMonthlyIncome - totalMonthlyExpense;
  const projectedEndBalance = originalEndBalance + totalSimulatedSavings;

  // Generate dynamic Weekly Data (grouped by days)
  const getWeeklyData = () => {
    const result = [];
    const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const today = new Date();
    
    // Pre-populate past 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const matchTx = transactions.filter(t => t.date === dateStr);
      
      const incomeVal = matchTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expenseVal = matchTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      result.push({
        label: weekdays[d.getDay()] + ' ' + d.getDate(),
        income: incomeVal,
        expense: expenseVal
      });
    }
    return result;
  };

  // Generate dynamic Monthly Data for Year 2026
  const getMonthlySummaryData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const currentYear = new Date().getFullYear();
    
    return months.map((monthName, idx) => {
      const matchTx = transactions.filter(t => {
        if (!t.date) return false;
        const d = new Date(t.date);
        return d.getMonth() === idx && d.getFullYear() === currentYear;
      });

      const incomeVal = matchTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expenseVal = matchTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      return {
        label: monthName,
        income: incomeVal,
        expense: expenseVal
      };
    });
  };

  const getCumulativeLast12Months = () => {
    if (!currentUser) return [];
    
    const result = [];
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    for (let i = 11; i >= 0; i--) {
      const targetDate = new Date(currentYear, currentMonth - i, 1);
      const m = targetDate.getMonth();
      const y = targetDate.getFullYear();
      
      const matchTx = transactions.filter(t => {
        if (t.userId !== currentUser.id) return false;
        if (!t.date) return false;
        const d = new Date(t.date);
        return d.getMonth() === m && d.getFullYear() === y;
      });

      const monthlyIncome = matchTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const monthlyExpense = matchTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

      result.push({
        year: y,
        month: m,
        label: `${monthNames[m]} '${String(y).slice(-2)}`,
        monthlyIncome,
        monthlyExpense,
        cumulativeIncome: 0,
        cumulativeExpense: 0
      });
    }

    let runIncome = 0;
    let runExpense = 0;
    for (let i = 0; i < result.length; i++) {
      runIncome += result[i].monthlyIncome;
      runExpense += result[i].monthlyExpense;
      result[i].cumulativeIncome = runIncome;
      result[i].cumulativeExpense = runExpense;
    }

    return result;
  };

  const weeklyChartData = getWeeklyData();
  const monthlyChartYearData = getMonthlySummaryData();
  const cumulative12MonthsData = getCumulativeLast12Months();

  // Highlight high-spent alert categories
  const budgetsExceeded = categoryStatsExpense.filter(c => c.target && c.spentOrReceived > c.target);

  // Sync Form category type is modified
  const handleFormTypeToggle = (type: TransactionType) => {
    setFormType(type);
    const fitCats = type === 'expense' ? expenseCategories : incomeCategories;
    setFormCategoryId(fitCats[0]?.id || '');
    setFormSubCategoryId('');
  };

  // Handle Form category change
  const handleFormCategoryChange = (catId: string) => {
    setFormCategoryId(catId);
    setFormSubCategoryId('');
  };

  return (
    <div className={`min-h-screen flex flex-col relative overflow-hidden transition-colors duration-350 ${styles.bg} ${styles.text}`}>
      {/* Background ambient light blobs */}
      <div className={`absolute top-[10%] left-[25%] w-[550px] h-[550px] rounded-full blur-[140px] pointer-events-none z-0 transition-all duration-500 ${isDark ? 'bg-purple-600/12' : 'bg-indigo-300/15'}`} />
      <div className={`absolute bottom-[20%] right-[10%] w-[600px] h-[600px] rounded-full blur-[160px] pointer-events-none z-0 transition-all duration-500 ${isDark ? 'bg-indigo-600/10' : 'bg-emerald-300/15'}`} />
      <div className={`absolute top-[60%] left-[-10%] w-[450px] h-[450px] rounded-full blur-[130px] pointer-events-none z-0 transition-all duration-500 ${isDark ? 'bg-fuchsia-600/8 bg-opacity-70' : 'bg-purple-300/10'}`} />
      
      {/* PERSISTENT FLOATING NOTIFICATION SYSTEM */}
      <AnimatePresence>
        {appAlert && (
          <motion.div 
            initial={{ opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 font-medium text-sm backdrop-blur-md border ${
              appAlert.type === 'amber' 
                ? 'bg-amber-500/90 border-amber-500/30 text-white' 
                : 'bg-emerald-600/90 border-emerald-500/30 text-white'
            }`}
          >
            {appAlert.type === 'amber' ? <AlertTriangle className="w-5 h-5" /> : <Sparkles className="w-5 h-5 shrink-0" />}
            <span>{appAlert.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- AUTHENTICATION INTERFACE (GATEWAY) --- */}
      {!currentUser && (
        <div className={`col-span-full min-h-screen flex items-center justify-center p-4 relative overflow-hidden z-10 w-full transition-colors duration-350 ${styles.bg}`}>
          
          {/* Floating Theme Switch for Gateway */}
          <div className="absolute top-4 right-4 z-50 animate-fade-in">
            <button
              onClick={toggleTheme}
              className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center shadow-md ${
                isDark 
                  ? 'bg-white/5 border-white/10 text-amber-400 hover:bg-white/10' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
              title={isDark ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"}
            >
              {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>
          </div>

          {/* Ambient Design Blobs */}
          <div className="absolute top-[-100px] left-[-100px] w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={`w-full max-w-md backdrop-blur-xl border rounded-2xl p-8 shadow-2xl relative z-10 transition-all duration-300 ${styles.card}`}
          >
            {/* Header Branding */}
            <div className="text-center mb-8">
              <div className="inline-flex p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-3 justify-center items-center">
                <ShieldCheck className="w-10 h-10" />
              </div>
              <h1 className={`text-3xl font-bold font-display tracking-tight ${styles.textHeading}`}>KasKu</h1>
              <p className={`text-xs mt-1 ${styles.textMuted}`}>Platform Pencatatan Keuangan Terproteksi Sandi Khusus</p>
            </div>

            {/* QUICK CAPTURE ACCESS CODE ENTRY */}
            {authMode === 'passcode' && (
              <div>
                <div className="bg-white/5 p-4 rounded-xl border border-white/10 mb-6 text-center">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1">Akses Ekspres</h3>
                  <p className="text-xs text-slate-300">Masukkan kode akses khusus Anda untuk lari langsung ke dashboard.</p>
                </div>

                <form onSubmit={handlePasscodeDirectLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2 text-center">
                      Masukkan Kode Akses Khusus
                    </label>
                    <input 
                      type="password"
                      maxLength={12}
                      value={directPasscodeCode}
                      onChange={(e) => setDirectPasscodeCode(e.target.value)}
                      placeholder="••••"
                      className="w-full text-center text-2xl font-mono py-3 px-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-white tracking-widest"
                      required
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 transition-all font-semibold rounded-xl flex items-center justify-center gap-2 text-sm text-white shadow-lg shadow-emerald-950/40"
                  >
                    <Unlock className="w-4 h-4" /> Masuk ke Dashboard
                  </button>

                  <div className="pt-4 border-t border-white/10 text-center flex flex-col gap-2">
                    <p className="text-xs text-slate-400">
                      Baru di sini? register akun pribadi agar terpisah
                    </p>
                    <div className="flex items-center justify-center gap-4 text-xs font-semibold text-emerald-400 justify-evenly">
                      <button 
                        type="button" 
                        onClick={() => setAuthMode('register')} 
                        className="hover:underline flex items-center gap-1 hover:text-emerald-300"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Registrasi Baru
                      </button>
                      <span className="text-slate-700">|</span>
                      <button 
                        type="button" 
                        onClick={() => setAuthMode('login')} 
                        className="hover:underline flex items-center gap-1 hover:text-emerald-300"
                      >
                        <LogIn className="w-3.5 h-3.5" /> Sesi Username
                      </button>
                    </div>
                  </div>
                  
                  {/* Quick helpful hints for testing */}
                  <div className="mt-6 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-center">
                    <p className="text-[11px] text-indigo-200">
                      💡 <strong>Akun Demo Tersedia:</strong> Ketik Kode Khusus <strong>1234</strong> di atas untuk langsung melihat visualisasi data lengkap.
                    </p>
                  </div>
                </form>
              </div>
            )}

            {/* STANDARD FORM LOGIN */}
            {authMode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Username</label>
                  <input 
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="nama_panggilan"
                    className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500 outline-none text-white text-sm"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Sandi Kode Khusus (PIN)</label>
                  <input 
                    type="password"
                    value={loginPasscode}
                    onChange={(e) => setLoginPasscode(e.target.value)}
                    placeholder="Sandi Khusus Anda"
                    className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500 outline-none text-white tracking-wider text-sm"
                    required
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 transition-all font-semibold rounded-xl flex items-center justify-center gap-2 text-sm text-white shadow-lg shadow-indigo-950/40"
                >
                  <LogIn className="w-4 h-4" /> Masuk Akun
                </button>

                <div className="pt-4 border-t border-white/10 text-center">
                  <button 
                    type="button" 
                    onClick={() => setAuthMode('passcode')} 
                    className="text-xs text-emerald-400 hover:underline font-semibold block mx-auto py-1"
                  >
                    ← Kembali ke Akses Ekspres Kode Khusus
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setAuthMode('register')} 
                    className="text-xs text-slate-450 hover:underline mt-2 block mx-auto"
                  >
                    Belum punya akun? Buat Baru
                  </button>
                </div>
              </form>
            )}

            {/* REGISTER FORM */}
            {authMode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Nama Lengkap</label>
                  <input 
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Contoh: Sugeng Prayitno"
                    className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500 outline-none text-white text-sm"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Username Unik</label>
                  <input 
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="sugeng_p"
                    className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500 outline-none text-white text-sm"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                     <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Kode Keamanan PIN / Pascode</label>
                     <span className="text-[10px] text-amber-400 font-medium font-sans">Bisa custom di masa depan</span>
                  </div>
                  <input 
                    type="text"
                    maxLength={12}
                    value={regPasscode}
                    onChange={(e) => setRegPasscode(e.target.value)}
                    placeholder="Contoh: 1234 atau pin_rahasia"
                    className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500 outline-none text-white text-sm"
                    required
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 transition-all font-semibold rounded-xl flex items-center justify-center gap-2 text-sm text-white"
                >
                  <UserPlus className="w-4 h-4" /> Daftarkan Akun Baru
                </button>

                <div className="pt-2 text-center">
                  <button 
                    type="button" 
                    onClick={() => setAuthMode('passcode')} 
                    className="text-xs text-slate-400 hover:underline"
                  >
                    Sudah terdaftar? Masuk di sini
                  </button>
                </div>
              </form>
            )}

            {/* Bottom Footer Credits */}
            <div className="mt-8 text-center text-[11px] text-slate-500 border-t border-white/10 pt-4">
              Pencatat Keuangan Mandiri v1.2 • Lokal Terenkripsi
            </div>
          </motion.div>
        </div>
      )}

      {/* --- ACCESSIBLE MAIN LAYOUT --- */}
      {currentUser && (
        <>
          {/* TOP MINIMALIST NAVIGASI HEADER BAR */}
          <header className={`sticky top-0 z-40 w-full backdrop-blur-md border-b transition-all duration-300 ${styles.header}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 sm:h-16 flex items-center justify-between gap-4">
              
              {/* Left Logo / Brand */}
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm leading-none shadow-[0_4px_12px_rgba(16,185,129,0.3)] font-display">
                  K
                </div>
                <div>
                  <h2 className={`font-bold text-xs sm:text-base font-display tracking-tight leading-tight ${styles.textHeading}`}>KasKu App</h2>
                  <p className="text-[8px] sm:text-[9px] text-emerald-500 font-semibold tracking-wider uppercase leading-none mt-0.5">Keuangan Aman</p>
                </div>
              </div>

              {/* Center Navigation Tabs (Horizontal pills menu, hidden on mobile) */}
              <nav className="hidden md:flex items-center gap-1.5">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition duration-200 cursor-pointer ${
                    activeTab === 'dashboard'
                      ? `${styles.navActive} font-bold shadow-[0_2px_12px_rgba(99,102,241,0.15)]`
                      : styles.navInactive
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => setActiveTab('calendar')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition duration-200 cursor-pointer ${
                    activeTab === 'calendar'
                      ? `${styles.navActive} font-bold shadow-[0_2px_12px_rgba(99,102,241,0.15)]`
                      : styles.navInactive
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-500 animate-pulse-slow" />
                  <span>Kalender Keuangan</span>
                </button>

                <button
                  onClick={() => setActiveTab('sub1')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition duration-200 cursor-pointer ${
                    activeTab === 'sub1'
                      ? `${styles.navActive} font-bold shadow-[0_2px_12px_rgba(99,102,241,0.15)]`
                      : styles.navInactive
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Pemasukan</span>
                </button>

                <button
                  onClick={() => setActiveTab('sub2')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition duration-200 cursor-pointer ${
                    activeTab === 'sub2'
                      ? `${styles.navActive} font-bold shadow-[0_2px_12px_rgba(99,102,241,0.15)]`
                      : styles.navInactive
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-amber-500" />
                  <span>Parameter & Target</span>
                </button>

                <button
                  onClick={() => setActiveTab('sub3')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition duration-200 cursor-pointer ${
                    activeTab === 'sub3'
                      ? `${styles.navActive} font-bold shadow-[0_2px_12px_rgba(99,102,241,0.15)]`
                      : styles.navInactive
                  }`}
                >
                  <Settings className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Kode Keamanan (PIN)</span>
                </button>
              </nav>

              {/* Right User Profil & Logout & theme toggle */}
              <div className="flex items-center gap-2.5 sm:gap-3">
                {/* Elegant Theme Switcher Button */}
                <button
                  onClick={toggleTheme}
                  className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center ${
                    isDark 
                      ? 'bg-white/5 border-white/10 text-amber-450 hover:bg-white/10 hover:text-amber-400' 
                      : 'bg-slate-100 border-slate-200 text-amber-600 hover:bg-slate-200/80 hover:text-amber-700'
                  }`}
                  title={isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
                >
                  {isDark ? <Sun className="w-4 h-4 animate-spin-slow" /> : <Moon className="w-4 h-4" />}
                </button>

                <div className={`h-5 w-[1px] ${styles.border} shrink-0`} />

                <div className="hidden sm:block text-right truncate max-w-[150px]">
                  <p className={`text-xs font-bold leading-tight truncate ${styles.textHeading}`}>{currentUser.fullName}</p>
                  <p className={`text-[10px] font-mono tracking-tight leading-none mt-0.5 ${styles.textMuted}`}>@{currentUser.username}</p>
                </div>
                
                <div className={`h-5 w-[1px] ${styles.border} hidden sm:block`} />

                <button 
                  onClick={handleLogout}
                  title="Keluar / Logout"
                  className={`p-2 rounded-xl transition cursor-pointer ${
                    isDark 
                      ? 'text-slate-400 hover:text-rose-400 hover:bg-white/5' 
                      : 'text-slate-500 hover:text-rose-600 hover:bg-slate-100'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mobile Horizontal Sub Navigation Panel */}
            <div className={`md:hidden border-t overflow-x-auto scrollbar-none flex items-center px-4 py-2 gap-1.5 justify-start transition-all duration-300 ${styles.subBar}`}>
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  activeTab === 'dashboard'
                    ? styles.navActive
                    : styles.navInactive
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => setActiveTab('calendar')}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  activeTab === 'calendar'
                    ? styles.navActive
                    : styles.navInactive
                }`}
              >
                <Calendar className="w-3 h-3 text-blue-500" />
                <span>Kalender</span>
              </button>
              
              <button
                onClick={() => setActiveTab('sub1')}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  activeTab === 'sub1'
                    ? styles.navActive
                    : styles.navInactive
                }`}
              >
                <TrendingUp className="w-3 h-3 text-emerald-500" />
                <span>Pemasukan</span>
              </button>

              <button
                onClick={() => setActiveTab('sub2')}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  activeTab === 'sub2'
                    ? styles.navActive
                    : styles.navInactive
                }`}
              >
                <Sliders className="w-3 h-3 text-amber-500" />
                <span>Param & Target</span>
              </button>

              <button
                onClick={() => setActiveTab('sub3')}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  activeTab === 'sub3'
                    ? styles.navActive
                    : styles.navInactive
                }`}
              >
                <Settings className="w-3 h-3 text-indigo-500" />
                <span>Sandi PIN</span>
              </button>
            </div>
          </header>

          {/* MAIN CHASSIS INNER CONTAINER (COMPACT FLUID RESPONSIVE FOR DEVICE SIZES) */}
          <main className="flex-1 p-3 sm:p-6 md:p-8 flex flex-col gap-4 sm:gap-6 overflow-y-auto max-w-7xl mx-auto w-full relative z-10">
            
            {/* TOP DYNAMIC BREADCRUMB BAR */}
            <header className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 backdrop-blur-xl p-6 rounded-2xl border transition-all duration-300 ${styles.card}`}>
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-500 uppercase tracking-wider">
                  <span>Keuangan Pribadi</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className={styles.textMuted}>
                    {activeTab === 'dashboard' && 'Dashboard Utama'}
                    {activeTab === 'calendar' && 'Kalender Keuangan'}
                    {activeTab === 'sub1' && 'Sub-1: Pemasukan Tersandi'}
                    {activeTab === 'sub2' && 'Sub-2: Parameter & Limit Kategori'}
                    {activeTab === 'sub3' && 'Sub-3: Konfigurasi Sandi Akses PIN'}
                  </span>
                </div>
                <h1 className={`text-2xl font-bold font-display tracking-tight mt-1 ${styles.textHeading}`}>
                  Halo, {currentUser.fullName}!
                </h1>
                <p className={`text-xs ${styles.textMuted}`}>Kelola keuangan cerdas Anda hari ini dengan aman dan privat.</p>
              </div>

              {/* CONTROLS BAR: PDF EXPORT AND INCOME SECURITY STATUS */}
              <div className="flex flex-wrap items-center gap-3">
                {/* PDF EXPORT BUTTON */}
                <button
                  onClick={handleExportPDF}
                  disabled={isExportingPDF}
                  className={`p-2.5 px-4 rounded-xl shadow-lg border transition-all duration-200 cursor-pointer flex items-center gap-2 text-xs font-semibold select-none ${
                    isDark 
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white border-purple-550/30' 
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-indigo-600'
                  } ${isExportingPDF ? 'opacity-70 cursor-wait' : ''}`}
                  title="Unduh Laporan Keuangan Bulanan PDF"
                >
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span>{isExportingPDF ? 'Mengekspor...' : 'Ekspor Laporan PDF'}</span>
                </button>

                {/* INCOME STATE ACCENT TOGGLE BAR */}
                <div className={`flex items-center gap-2 p-2 rounded-xl border transition-all duration-300 ${styles.cardDeep}`}>
                  <div className="text-right">
                    <p className={`text-[10px] font-bold uppercase ${styles.textMuted}`}>NOMINAL PEMASUKAN</p>
                    <p className="text-xs font-semibold font-mono">
                      {isIncomeHidden ? (
                        <span className="text-amber-500 flex items-center justify-end gap-1"><Lock className="w-3 h-3" /> Terkunci</span>
                      ) : (
                        <span className="text-emerald-500 flex items-center justify-end gap-1"><Unlock className="w-3 h-3" /> Terbuka</span>
                      )}
                    </p>
                  </div>
                  {isIncomeHidden ? (
                    <button 
                      onClick={() => {
                        setPasscodeError('');
                        setPasscodeModalOpen(true);
                      }}
                      className="p-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg shadow-md font-semibold text-xs flex items-center gap-1.5 transition select-none"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Buka Data
                    </button>
                  ) : (
                    <button 
                      onClick={() => setIsIncomeHidden(true)}
                      className="p-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold text-xs flex items-center gap-1.5 transition select-none"
                    >
                      <Lock className="w-3.5 h-3.5" /> Kunci Kembali
                    </button>
                  )}
                </div>
              </div>
            </header>


            {/* CONDITIONAL COMPONENT BASED ON ACTIVE TAB */}
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10"
                >
                
                {/* 1. TOP CARDS METRIC COLUMN (Full Width across the Grid columns) */}
                <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* INCOME CARD */}
                  <div className="bg-white/5 backdrop-blur-md hover:bg-white/10 duration-300 transition-all p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10 flex items-center justify-between relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full translate-x-12 -translate-y-12 transition-transform group-hover:scale-110 pointer-events-none" />
                    <div className="relative z-10">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Pemasukan Bulan Ini</p>
                      <h3 className="text-xl sm:text-2xl font-bold font-mono tracking-tight text-white mt-2">
                        {formatIDR(totalMonthlyIncome, true)}
                      </h3>
                      {isIncomeHidden && (
                        <button 
                          onClick={() => setPasscodeModalOpen(true)}
                          className="mt-2 text-xs text-indigo-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          Klik masukkan PIN untuk verifikasi data
                        </button>
                      )}
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 relative z-10">
                      <TrendingUp className="w-5.5 h-5.5" />
                    </div>
                  </div>

                  {/* EXPENSE CARD */}
                  <div className="bg-white/5 backdrop-blur-md hover:bg-white/10 duration-300 transition-all p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10 flex items-center justify-between relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full translate-x-12 -translate-y-12 transition-transform group-hover:scale-110 pointer-events-none" />
                    <div className="relative z-10">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Pengeluaran Bulan Ini</p>
                      <h3 className="text-xl sm:text-2xl font-bold font-mono tracking-tight text-white mt-2">
                        {formatIDR(totalMonthlyExpense)}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-2">Selisih sisa: <span className="font-semibold text-emerald-400 font-mono">{formatIDR(totalMonthlyIncome - totalMonthlyExpense, true)}</span></p>
                    </div>
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 relative z-10">
                      <TrendingDown className="w-5.5 h-5.5" />
                    </div>
                  </div>

                  {/* BUDGET METRIC ACCENT */}
                  <div className="bg-slate-950/40 backdrop-blur-md hover:bg-slate-950/60 duration-300 transition-all p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10 text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="relative z-10">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Peringatan Anggaran</p>
                      {budgetsExceeded.length > 0 ? (
                        <div className="mt-3 space-y-2">
                          {budgetsExceeded.slice(0, 2).map(item => (
                            <div key={item.id} className="flex items-center gap-1.5 text-xs text-rose-300">
                              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                              <span className="font-semibold truncate">{item.name} Over budget!</span>
                            </div>
                          ))}
                          <p className="text-[10px] text-slate-400">Total {budgetsExceeded.length} kategori melampaui batas batas bulanan!</p>
                        </div>
                      ) : (
                        <p className="text-sm font-semibold text-emerald-400 mt-3 flex items-center gap-1.5">
                          <ShieldCheck className="w-5 h-5 text-emerald-400" /> Aman! Tidak ada kategori melebihi limit.
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center text-xs">
                      <span className="text-slate-400">Target Goals Bulan Ini:</span>
                      <span className="font-bold text-emerald-400 font-mono">
                        {formatIDR(categories.filter(c => c.type === 'income').reduce((sum, c) => sum + (c.goal || 0), 0), true)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. TRANSACTION FORM (Now fully integrated at the TOP of the Dashboard) */}
                <div className="lg:col-span-3 bg-white/5 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20">
                      <PlusCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold font-display text-base sm:text-lg text-white">Catat Keuangan</h3>
                      <p className="text-xs text-slate-400">Tambahkan transaksi secara praktis langsung dari bagian atas dashboard.</p>
                    </div>
                  </div>

                  <form onSubmit={handleAddTransaction} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {/* Col 1: Tipe & Jumlah */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-350 uppercase">Tipe Transaksi</label>
                        <div className="grid grid-cols-2 p-1 bg-white/5 rounded-xl border border-white/10">
                          <button
                            type="button"
                            onClick={() => handleFormTypeToggle('expense')}
                            className={`py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                              formType === 'expense'
                                ? 'bg-rose-600 text-white shadow-md shadow-rose-950/20'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <MinusCircle className="w-3.5 h-3.5" /> Pengeluaran
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFormTypeToggle('income')}
                            className={`py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                              formType === 'income'
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/20'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <PlusCircle className="w-3.5 h-3.5" /> Pemasukan
                          </button>
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-350 uppercase">Jumlah Uang (Rupiah)</label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm font-mono">Rp</span>
                          <input
                            type="number"
                            value={formAmount}
                            onChange={(e) => setFormAmount(e.target.value)}
                            placeholder="Contoh: 150000"
                            className="w-full py-2.5 pl-10 pr-4 bg-white/5 border border-white/10 rounded-xl text-white focus:border-indigo-400 focus:bg-white/10 outline-none font-bold font-mono text-sm placeholder-slate-500"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Col 2: Kategori Utama & Sub */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-350 uppercase">Kategori Utama</label>
                        <select
                          value={formCategoryId}
                          onChange={(e) => handleFormCategoryChange(e.target.value)}
                          className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white focus:border-indigo-400 outline-none text-sm font-medium"
                          required
                        >
                          {(formType === 'expense' ? expenseCategories : incomeCategories).map(cat => (
                            <option key={cat.id} value={cat.id} className="bg-[#0c1222] text-white">
                              {cat.name} {cat.type === 'expense' ? `(Limit: ${cat.limit ? formatIDR(cat.limit) : '∞'})` : `(Goal: ${cat.goal ? formatIDR(cat.goal) : '∞'})`}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-semibold text-slate-350 uppercase">Sub Kategori</label>
                          <span className="text-[10px] text-slate-500 italic">Opsional</span>
                        </div>
                        <select
                          value={formSubCategoryId}
                          onChange={(e) => setFormSubCategoryId(e.target.value)}
                          className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white focus:border-indigo-400 outline-none text-sm font-medium"
                        >
                          <option value="" className="bg-[#0c1222] text-white">-- Tanpa Sub Kategori --</option>
                          {activeFormSubs.map(sub => (
                            <option key={sub.id} value={sub.id} className="bg-[#0c1222] text-white">
                              {sub.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Col 3: Tanggal, Catatan & Simpan Button block */}
                    <div className="space-y-4 flex flex-col justify-between">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-350 uppercase block">Tanggal</label>
                          <input
                            type="date"
                            value={formDate}
                            onChange={(e) => setFormDate(e.target.value)}
                            className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white focus:border-indigo-400 outline-none text-sm font-mono font-medium"
                            required
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-350 uppercase block">Catatan</label>
                          <input
                            type="text"
                            value={formNote}
                            onChange={(e) => setFormNote(e.target.value)}
                            placeholder="Makan siang..."
                            className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl text-white focus:border-indigo-400 focus:bg-white/10 outline-none text-sm placeholder-slate-500"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className={`w-full py-3.5 text-white transition-all font-semibold rounded-xl flex items-center justify-center gap-2 text-sm shadow-md cursor-pointer ${
                          formType === 'expense'
                            ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-950/20'
                            : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/20'
                        }`}
                      >
                        <PlusCircle className="w-4.5 h-4.5 animate-pulse" /> Simpan Catatan Baru
                      </button>
                    </div>
                  </form>
                </div>

                {/* 3. GRAPH PANEL COLUMN (Spans 2 columns, left side now) */}
                <div className="lg:col-span-2 space-y-6">
                  
                  {/* MAIN CHART WITH INTERACTIVE PROGRESS LIMIT OVERLAYS */}
                  <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div>
                        <h3 className="font-bold font-display text-lg text-white">Visualisasi Tren Finansial</h3>
                        <p className="text-xs text-slate-400">Perbandingan pemasukan, pengeluaran beserta pembatasan limit target.</p>
                      </div>

                      {/* CHART FILTER OPTIONS */}
                      <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 self-start sm:self-center overflow-x-auto scrollbar-none max-w-full">
                        <button
                          onClick={() => setTrendView('weekly')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                            trendView === 'weekly' 
                              ? 'bg-indigo-650/40 text-indigo-200 border border-indigo-500/20 shadow-inner' 
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          7 Hari Terakhir
                        </button>
                        <button
                          onClick={() => setTrendView('monthly')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                            trendView === 'monthly' 
                              ? 'bg-indigo-650/40 text-indigo-200 border border-indigo-500/20 shadow-inner' 
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Summary Bulanan (Setahun)
                        </button>
                        <button
                          onClick={() => setTrendView('cumulative')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                            trendView === 'cumulative' 
                              ? 'bg-indigo-650/40 text-indigo-200 border border-indigo-500/20 shadow-inner' 
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Kumulatif (12 Bln)
                        </button>
                      </div>
                    </div>

                    {/* DYNAMIC DRAWING OF CHARTS */}
                    {trendView === 'weekly' ? (
                      <div className="space-y-6">
                        {/* Custom SVG Bar Chart for 7 Days */}
                        <div className="h-64 flex items-end justify-between gap-2.5 pt-4 px-2 border-b border-white/10 relative">
                          
                          {/* Inner Helper Grid-Lines */}
                          <div className="absolute left-0 right-0 top-1/4 border-t border-dashed border-white/5 pointer-events-none" />
                          <div className="absolute left-0 right-0 top-2/4 border-t border-dashed border-white/5 pointer-events-none" />
                          <div className="absolute left-0 right-0 top-3/4 border-t border-dashed border-white/5 pointer-events-none" />

                          {weeklyChartData.map((day, idx) => {
                            const maxVal = Math.max(...weeklyChartData.map(d => Math.max(d.income, d.expense)), 10000);
                            
                            // Calculate heights
                            const incHeightPct = (day.income / maxVal) * 80; // max 80% to keep margin top
                            const expHeightPct = (day.expense / maxVal) * 80;

                            return (
                              <div key={idx} className="flex-1 flex flex-col items-center group relative z-10">
                                
                                {/* Hover interactive values breakdown */}
                                <div className="absolute -top-16 bg-slate-950 text-white rounded-lg p-2 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-20 min-w-[124px] text-center border border-white/10 backdrop-blur-xl">
                                  <p className="font-bold border-b border-white/10 pb-1 mb-1 text-emerald-450">{day.label}</p>
                                  <p className="text-[9px]">Masuk: {formatIDR(day.income, true)}</p>
                                  <p className="text-[9px]">Keluar: {formatIDR(day.expense)}</p>
                                </div>

                                <div className="w-full flex items-end justify-center gap-1.5 h-48">
                                  {/* Income bar (Green) */}
                                  <div className="w-3 mx-auto relative group-hover:scale-110 transition-transform">
                                    {isIncomeHidden ? (
                                      // Render hashed/blurred locked bar if income is locked
                                      <div 
                                        style={{ height: day.income > 0 ? '15px' : '0px' }} 
                                        className="w-3 rounded-t-sm bg-stripes bg-gradient-to-t from-slate-650/40 to-amber-500/30 cursor-help"
                                        title="Sandi Pengaman Aktiv"
                                      />
                                    ) : (
                                      <div 
                                        style={{ height: `${Math.max(incHeightPct, 1)}%` }} 
                                        className="w-3 rounded-t-sm bg-gradient-to-t from-emerald-500 to-emerald-400 transition-all"
                                      />
                                    )}
                                  </div>

                                  {/* Expense bar (Red) */}
                                  <div className="w-3 mx-auto relative group-hover:scale-110 transition-transform">
                                    <div 
                                      style={{ height: `${Math.max(expHeightPct, 1)}%` }} 
                                      className="w-3 rounded-t-sm bg-gradient-to-t from-rose-500 to-rose-400 transition-all"
                                    />
                                  </div>
                                </div>

                                <span className="text-[10px] font-mono text-slate-400 mt-2 font-medium">{day.label.split(' ')[0]}</span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Chart Legend */}
                        <div className="flex items-center justify-center gap-6 text-xs font-semibold text-slate-350">
                          <div className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-emerald-500 block" />
                            <span>Pemasukan {isIncomeHidden && <span className="text-[10px] text-amber-400">(Tersandi)</span>}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-rose-500 block" />
                            <span>Pengeluaran</span>
                          </div>
                        </div>
                      </div>
                    ) : trendView === 'monthly' ? (
                      // MONTHLY ACCUMULATION TREND LINE
                      <div className="space-y-6">
                        <div className="h-64 flex items-end justify-between gap-1.5 pt-4 px-1 border-b border-white/10 relative">
                          <div className="absolute left-0 right-0 top-1/4 border-t border-dashed border-white/5 pointer-events-none" />
                          <div className="absolute left-0 right-0 top-2/4 border-t border-dashed border-white/5 pointer-events-none" />
                          <div className="absolute left-0 right-0 top-3/4 border-t border-dashed border-white/5 pointer-events-none" />

                          {monthlyChartYearData.map((month, idx) => {
                            const maxVal = Math.max(...monthlyChartYearData.map(m => Math.max(m.income, m.expense)), 1000000);
                            const incHeightPct = (month.income / maxVal) * 80;
                            const expHeightPct = (month.expense / maxVal) * 80;

                            // highlight current month
                            const isCurrentMonth = new Date().getMonth() === idx;

                            return (
                              <div key={idx} className="flex-1 flex flex-col items-center group relative z-10">
                                
                                <div className="absolute -top-16 bg-slate-950 text-white rounded-lg p-2 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-20 min-w-[130px] text-center border border-white/10 backdrop-blur-xl">
                                  <p className="font-bold border-b border-white/10 pb-1 mb-1 text-indigo-400">Bulan {month.label}</p>
                                  <p className="text-[9px]">Masuk: {formatIDR(month.income, true)}</p>
                                  <p className="text-[9px]">Keluar: {formatIDR(month.expense)}</p>
                                </div>

                                <div className="w-full flex items-end justify-center gap-0.5 h-48">
                                  {/* Income */}
                                  <div className="w-2.5 relative group-hover:scale-110 transition-transform">
                                    {isIncomeHidden ? (
                                      <div 
                                        style={{ height: month.income > 0 ? '12px' : '0px' }} 
                                        className="w-2.5 rounded-t-xs bg-gradient-to-t from-slate-650/30 to-amber-500/20 cursor-help"
                                      />
                                    ) : (
                                      <div 
                                        style={{ height: `${Math.max(incHeightPct, 1)}%` }} 
                                        className="w-2.5 rounded-t-xs bg-emerald-500/80 group-hover:bg-emerald-400 transition-all"
                                      />
                                    )}
                                  </div>

                                  {/* Expense */}
                                  <div className="w-2.5 relative group-hover:scale-110 transition-transform">
                                    <div 
                                      style={{ height: `${Math.max(expHeightPct, 1)}%` }} 
                                      className="w-2.5 rounded-t-xs bg-rose-500/80 group-hover:bg-rose-500 transition-all"
                                    />
                                  </div>
                                </div>

                                <span className={`text-[10px] font-semibold mt-2 ${isCurrentMonth ? 'text-indigo-400 underline font-bold' : 'text-slate-450'}`}>
                                  {month.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Chart Legend */}
                        <div className="flex items-center justify-center gap-6 text-xs font-semibold text-slate-350">
                          <div className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-emerald-500/80 block" />
                            <span>Pemasukan {isIncomeHidden && <span className="text-[10px] text-amber-400">(Tersandi)</span>}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-rose-500/80 block" />
                            <span>Pengeluaran</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      // CUMULATIVE 12 MONTHS LINE CHART
                      <div className="space-y-4 animate-fade-in">
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                              data={cumulative12MonthsData}
                              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis 
                                dataKey="label" 
                                stroke="#94a3b8" 
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                              />
                              <YAxis 
                                stroke="#94a3b8" 
                                fontSize={9}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(val) => {
                                  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
                                  if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
                                  return val;
                                }}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#0c1222',
                                  borderColor: 'rgba(255,255,255,0.1)',
                                  borderRadius: '12px',
                                  fontSize: '11px',
                                  color: '#fff',
                                }}
                                formatter={(value: any, name: any) => {
                                  let formattedName = name;
                                  if (name === 'cumulativeIncome') formattedName = 'Pemasukan';
                                  if (name === 'cumulativeExpense') formattedName = 'Pengeluaran';
                                  return [isIncomeHidden && name === 'cumulativeIncome' ? 'Rp ••••••••' : formatIDR(Number(value)), formattedName];
                                }}
                              />
                              <Legend 
                                verticalAlign="top" 
                                height={36} 
                                iconType="circle"
                                iconSize={8}
                                formatter={(value) => {
                                  if (value === 'cumulativeIncome') return <span className="text-xs font-semibold text-slate-300">Pemasukan Kumulatif {isIncomeHidden && <span className="text-[10px] text-amber-400">(Tersandi)</span>}</span>;
                                  if (value === 'cumulativeExpense') return <span className="text-xs font-semibold text-slate-300">Pengeluaran Kumulatif</span>;
                                  return value;
                                }}
                              />
                              <Line 
                                type="monotone" 
                                dataKey="cumulativeIncome" 
                                stroke="#10b981" 
                                strokeWidth={3}
                                dot={{ r: 3, strokeWidth: 1 }}
                                activeDot={{ r: 5 }}
                                name="cumulativeIncome"
                              />
                              <Line 
                                type="monotone" 
                                dataKey="cumulativeExpense" 
                                stroke="#f43f5e" 
                                strokeWidth={3}
                                dot={{ r: 3, strokeWidth: 1 }}
                                activeDot={{ r: 5 }}
                                name="cumulativeExpense"
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                        
                        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl text-[11px] text-slate-400 flex flex-col gap-1.5 leading-relaxed">
                          <p className="font-bold text-slate-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Analisis Kesehatan Keuangan Jangka Panjang:
                          </p>
                          {(() => {
                            if (cumulative12MonthsData.length === 0) return <p>Belum ada data untuk dianalisis.</p>;
                            const lastElement = cumulative12MonthsData[cumulative12MonthsData.length - 1];
                            const totalInc = lastElement.cumulativeIncome;
                            const totalExp = lastElement.cumulativeExpense;
                            const savingsRate = totalInc > 0 ? ((totalInc - totalExp) / totalInc) * 100 : 0;

                            if (totalInc === 0 && totalExp === 0) {
                              return <p>Silakan tambahkan data transaksi untuk melihat analisis rasio tabungan otomatis di sini.</p>;
                            }

                            return (
                              <p>
                                Total pemasukan kumulatif 12 bulan terakhir sebesar <span className="font-semibold text-emerald-400">{formatIDR(totalInc, true)}</span> berbanding total pengeluaran sebesar <span className="font-semibold text-rose-400">{formatIDR(totalExp)}</span>.{' '}
                                {savingsRate > 20 ? (
                                  <span className="text-emerald-400 font-medium">Sangat Sehat! Rasio tabungan jangka panjang Anda {savingsRate.toFixed(1)}% (di atas target aman minimal 20%). Pertahankan konsistensi ini!</span>
                                ) : savingsRate > 0 ? (
                                  <span className="text-indigo-350 font-medium">Cukup Baik. Rasio tabungan jangka panjang Anda {savingsRate.toFixed(1)}%. Anda disarankan mengurangi pengeluaran non-esensial agar rasio meningkat ke target aman 20%.</span>
                                ) : (
                                  <span className="text-rose-450 font-medium font-semibold">Defisit Terdeteksi! Total pengeluaran kumulatif Anda melebihi total pemasukan Anda. Segera lakukan penyesuaian anggaran bulanan demi kelangsungan keuangan jangka panjang Anda.</span>
                                )}
                              </p>
                            );
                          })()}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* LIST PENGELUARAN (ONLY EXPENSES AS REQUESTED BY FLOW UTAMA) */}
                  <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/10">
                    {(() => {
                      const filteredExpenses = transactions.filter(t => {
                        if (t.type !== 'expense') return false;
                        if (filterCategoryId !== 'all' && t.categoryId !== filterCategoryId) return false;
                        if (filterSubCategoryId !== 'all' && t.subCategoryId !== filterSubCategoryId) return false;
                        return true;
                      });

                      const totalExpensesLength = transactions.filter(t => t.type === 'expense').length;

                      return (
                        <>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                            <div>
                              <h3 className="font-bold font-display text-lg text-white">Daftar Pengeluaran Terkini</h3>
                              <p className="text-xs text-slate-400">Log mutasi pengeluaran kas pribadi yang tercatat di sistem.</p>
                            </div>
                            <span className="px-3 py-1 bg-rose-500/10 text-rose-455 rounded-full text-xs font-bold font-mono border border-rose-500/20 self-start sm:self-center shrink-0">
                              {filteredExpenses.length} / {totalExpensesLength} Record
                            </span>
                          </div>

                          {/* FILTER CONTROLS */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                            <div className="flex flex-col gap-1">
                              <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Saring Kategori Utama</label>
                              <select
                                value={filterCategoryId}
                                onChange={(e) => {
                                  setFilterCategoryId(e.target.value);
                                  setFilterSubCategoryId('all');
                                }}
                                className="bg-slate-900/60 border border-white/10 h-9 rounded-xl px-2.5 text-xs text-white focus:border-indigo-505 outline-none cursor-pointer w-full"
                              >
                                <option value="all" className="bg-slate-950 text-slate-300">Semua Kategori</option>
                                {categories.filter(c => c.type === 'expense').map(cat => (
                                  <option key={cat.id} value={cat.id} className="bg-slate-950 text-white">
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex flex-col gap-1">
                              <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Saring Sub-Kategori</label>
                              <select
                                value={filterSubCategoryId}
                                disabled={filterCategoryId === 'all'}
                                onChange={(e) => setFilterSubCategoryId(e.target.value)}
                                className="bg-slate-900/60 border border-white/10 h-9 rounded-xl px-2.5 text-xs text-white focus:border-indigo-505 outline-none cursor-pointer w-full disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <option value="all" className="bg-slate-950 text-slate-300">Semua Sub-Kategori</option>
                                {subCategories
                                  .filter(sub => sub.categoryId === filterCategoryId)
                                  .map(sub => (
                                    <option key={sub.id} value={sub.id} className="bg-slate-950 text-white">
                                      {sub.name}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </div>

                          <div className="divide-y divide-white/5 max-h-96 overflow-y-auto pr-1">
                            {filteredExpenses.length === 0 ? (
                              <div className="py-8 text-center text-slate-400">
                                <Info className="w-8 h-8 mx-auto text-slate-550 mb-2" />
                                <p className="text-sm">Tidak ditemukan catatan pengeluaran dengan filter saat ini.</p>
                              </div>
                            ) : (
                              filteredExpenses.map(tx => {
                                const catMatched = categories.find(c => c.id === tx.categoryId);
                                const subMatched = subCategories.find(s => s.id === tx.subCategoryId);
                                
                                return (
                                  <div key={tx.id} className="py-3.5 flex items-center justify-between group hover:bg-white/[0.03] px-2 rounded-xl transition">
                                    <div className="min-w-0 pr-4">
                                      <p className="font-semibold text-white text-sm truncate">{tx.note}</p>
                                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs text-slate-400">
                                        <span className="px-2 py-0.5 bg-white/5 text-slate-300 border border-white/5 rounded text-[10px] font-medium uppercase tracking-wide">
                                          {catMatched?.name || 'Umum'}
                                        </span>
                                        {subMatched && (
                                          <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-300 border border-blue-500/20 rounded text-[10px] font-medium">
                                            ↳ {subMatched.name}
                                          </span>
                                        )}
                                        <span className="text-[10px] font-mono text-slate-500">{tx.date}</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                      <span className="font-bold text-rose-400 text-sm font-mono shrink-0">
                                        -{formatIDR(tx.amount)}
                                      </span>
                                      <button
                                        onClick={() => setTransactionToDelete(tx)}
                                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer"
                                        title="Hapus Transaksi"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                </div>

                {/* 4. DETAIL METRIC & BUD LIMIT STATUS COLUMN (On the right, spans 1 column) */}
                <div className="space-y-6">
                  {/* DISTRIBUSI PENGELUARAN (PIE CHART) */}
                  <div className="bg-white/5 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10">
                    <div className="mb-4">
                      <h3 className="font-bold font-display text-base sm:text-lg text-white">Distribusi Pengeluaran</h3>
                      <p className="text-xs text-slate-400">Pecahan total pengeluaran bulanan berdasarkan kategori secara visual.</p>
                    </div>

                    {pieChartData.length === 0 ? (
                      <div className="h-48 flex flex-col items-center justify-center text-center p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.01]">
                        <Info className="w-8 h-8 text-slate-550 mb-2" />
                        <p className="text-xs text-slate-400">Belum ada pengeluaran di bulan ini untuk direferensikan dalam grafik.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* CHART VISUAL AREA */}
                        <div className="h-56 relative w-full flex items-center justify-center">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={pieChartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={75}
                                paddingAngle={3}
                                dataKey="value"
                              >
                                {pieChartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={pieCOLORS[index % pieCOLORS.length]} stroke="rgba(15, 23, 42, 0.4)" strokeWidth={2} />
                                ))}
                              </Pie>
                              <Tooltip content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  const realPercentage = totalExpensesActive > 0 ? ((data.value / totalExpensesActive) * 100).toFixed(1) : 0;
                                  return (
                                    <div className="bg-[#0b0f19] border border-white/15 p-2 px-3 rounded-lg shadow-2xl backdrop-blur-md">
                                      <p className="text-xs font-bold text-white mb-0.5">{data.name}</p>
                                      <p className="text-[11px] font-mono text-rose-350">Rp {data.value.toLocaleString('id-ID')}</p>
                                      <p className="text-[10px] text-slate-400">Porsi: <span className="font-bold text-indigo-400">{realPercentage}%</span></p>
                                    </div>
                                  );
                                }
                                return null;
                              }} />
                            </PieChart>
                          </ResponsiveContainer>

                          {/* INNER TOTAL LABEL */}
                          <div className="absolute flex flex-col items-center justify-center text-center pointer-events-none">
                            <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">TOTAL</span>
                            <span className="text-sm font-extrabold font-mono text-white mt-0.5">
                              {totalExpensesActive >= 1000000 
                                ? `Rp ${(totalExpensesActive / 1000000).toFixed(1)}M` 
                                : `Rp ${Math.round(totalExpensesActive / 1000)}k`}
                            </span>
                          </div>
                        </div>

                        {/* PREMIUM LEGEND BREAKDOWN WITH COLOR BLOCKS */}
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
                          {pieChartData.map((item, idx) => {
                            const pct = totalExpensesActive > 0 ? ((item.value / totalExpensesActive) * 100).toFixed(1) : '0';
                            const color = pieCOLORS[idx % pieCOLORS.length];
                            return (
                              <div key={idx} className="flex items-center gap-1.5 min-w-0">
                                <span 
                                  className="w-2.5 h-2.5 rounded-full shrink-0" 
                                  style={{ backgroundColor: color }}
                                />
                                <div className="truncate text-[11px]">
                                  <span className="font-medium text-slate-300 block truncate" title={item.name}>{item.name}</span>
                                  <span className="font-mono text-[9px] text-slate-500 font-bold">{pct}%</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* LIMIT PROGRESS BARS */}
                  <div className="bg-white/5 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10">
                    <div className="mb-4">
                      <h3 className="font-bold font-display text-base sm:text-lg text-white">Sisa Limit Anggaran</h3>
                      <p className="text-xs text-slate-400">Pengeluaran bulan ini dibandingkan dengan limit.</p>
                    </div>

                    <div className="space-y-4">
                      {getCategoryStats('expense').map(cat => {
                        const hasLimit = cat.limit && cat.limit > 0;
                        const safePercentage = hasLimit ? Math.min((cat.spentOrReceived / cat.limit) * 100, 100) : 0;
                        const isOver = hasLimit && (cat.spentOrReceived > cat.limit);
                        const isHighSpent = hasLimit && (cat.spentOrReceived >= cat.limit * 0.9);
                        
                        return (
                          <div 
                            key={cat.id} 
                            className={`p-3 rounded-xl border transition-all duration-300 ${
                              isOver 
                                ? 'bg-rose-500/5 border-rose-500/60 shadow-lg shadow-rose-950/20 animate-pulse'
                                : isHighSpent 
                                  ? 'bg-amber-500/5 border-amber-500/60 shadow-lg shadow-amber-950/10 animate-[pulse_2.5s_infinite]'
                                  : 'bg-transparent border-transparent'
                            }`}
                          >
                            <div className="flex justify-between items-center text-xs mb-1.5">
                              <span className="font-semibold text-slate-350 flex items-center gap-1.5">
                                {cat.name}
                                {isOver ? (
                                  <span className="flex items-center gap-0.5 text-[8.5px] bg-rose-500/20 text-rose-350 px-1.5 py-0.2 rounded-full font-bold border border-rose-500/30">
                                    <AlertTriangle className="w-3 h-3 text-rose-400" /> MELEBIHI LIMIT
                                  </span>
                                ) : isHighSpent ? (
                                  <span className="flex items-center gap-0.5 text-[8.5px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded-full font-bold border border-amber-500/30">
                                    <AlertTriangle className="w-3 h-3 text-amber-400" /> SIAGA 90%+
                                  </span>
                                ) : null}
                              </span>
                              <span className={`font-mono text-[10px] ${isOver ? 'text-rose-300 font-bold' : isHighSpent ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
                                {formatIDR(cat.spentOrReceived)} / {hasLimit ? formatIDR(cat.limit) : '∞ No Limit'}
                              </span>
                            </div>
                            
                            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden relative border border-white/5">
                              <div 
                                style={{ width: `${hasLimit ? safePercentage : 0}%` }}
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isOver ? 'bg-rose-500' : safePercentage > 85 ? 'bg-amber-500' : 'bg-indigo-500'
                                }`}
                              />
                            </div>

                            {isOver && (
                              <p className="text-[10px] text-rose-300 font-medium flex items-center gap-1 mt-1.5">
                                <AlertTriangle className="w-3.5 h-3.5" /> Melebihi limit anggaran sebesar {formatIDR(cat.spentOrReceived - (cat.limit || 0))}!
                              </p>
                            )}
                            {!isOver && isHighSpent && (
                              <p className="text-[10px] text-amber-300 font-medium flex items-center gap-1 mt-1.5">
                                <AlertTriangle className="w-3.5 h-3.5" /> Penggunaan kritis! Sisa batas limit hanya {formatIDR((cat.limit || 0) - cat.spentOrReceived)}!
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* WIDGET SIMULASI PENGHEMATAN */}
                  <div className="bg-white/5 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-white/10 flex flex-col gap-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Coins className="w-5 h-5 text-indigo-400 animate-pulse" />
                          <h3 className="font-bold font-display text-base sm:text-lg text-white">Simulasi Penghematan</h3>
                        </div>
                        {Object.values(savingsCuts).some((v: any) => v > 0) && (
                          <button
                            onClick={() => setSavingsCuts({})}
                            className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400 hover:text-white transition px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Pangkas anggaran pengeluaran secara interaktif untuk memproyeksikan tambahan saldo di akhir bulan.
                      </p>
                    </div>

                    {activeExpenseStats.length === 0 ? (
                      <div className="h-32 flex flex-col items-center justify-center text-center p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.01]">
                        <Info className="w-6 h-6 text-slate-500 mb-2" />
                        <p className="text-xs text-slate-400">Belum ada pengeluaran di bulan ini untuk disimulasikan.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Sliders for each category that has actual expenses */}
                        <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
                          {activeExpenseStats.map(cat => {
                            const cutPercent = savingsCuts[cat.id] || 0;
                            const savingsAmount = (cat.spentOrReceived * cutPercent) / 100;
                            return (
                              <div key={cat.id} className="space-y-1.5 p-2 bg-white/[0.02] border border-white/5 rounded-xl hover:border-white/10 transition">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="font-medium text-slate-300 truncate max-w-[150px]" title={cat.name}>
                                    {cat.name}
                                  </span>
                                  <div className="text-right flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                                    <span className="text-slate-500">
                                      {formatIDR(cat.spentOrReceived)}
                                    </span>
                                    <ChevronRight className="w-2.5 h-2.5 text-slate-600" />
                                    <span className="text-indigo-400 font-bold">
                                      -{cutPercent}%
                                    </span>
                                  </div>
                                </div>

                                {/* SLIDER CONTROLLER */}
                                <div className="flex items-center gap-3">
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    id={`simval-${cat.id}`}
                                    value={cutPercent}
                                    onChange={(e) => {
                                      const val = parseInt(e.target.value) || 0;
                                      setSavingsCuts(prev => ({
                                        ...prev,
                                        [cat.id]: val
                                      }));
                                    }}
                                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                  />
                                </div>

                                <div className="flex justify-between items-center text-[10px] text-slate-400">
                                  <span>Simulasi Potong:</span>
                                  <span className="font-mono text-emerald-400 font-bold">
                                    {savingsAmount > 0 ? `Hemat Rp ${Math.round(savingsAmount).toLocaleString('id-ID')}` : 'Rp 0'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* RESULTS SUMMARY BOARD */}
                        <div className="p-4 rounded-xl bg-[#070b13] border border-indigo-500/15 flex flex-col gap-3 shadow-inner">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400">Total Penghematan:</span>
                            <span className="font-mono font-extrabold text-emerald-400 text-sm">
                              + {formatIDR(totalSimulatedSavings)}
                            </span>
                          </div>

                          <div className="h-px bg-white/5" />

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-[10px] text-slate-400 uppercase tracking-widest block mb-0.5">Sisa Saldo Awal</span>
                              <span className="font-mono font-bold text-xs text-slate-350">
                                {formatIDR(originalEndBalance, true)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-emerald-300 uppercase tracking-widest block mb-0.5">Sisa Terproyeksi</span>
                              <span className="font-mono font-extrabold text-xs text-emerald-400">
                                {formatIDR(projectedEndBalance, true)}
                              </span>
                            </div>
                          </div>

                          <p className="text-[10.5px] text-slate-400 leading-snug mt-1.5 italic bg-white/[0.01] p-2 rounded border border-white/5">
                            {totalSimulatedSavings > 0 ? (
                              <span>
                                Dengan target pemotongan di atas, sisa saldo bulanan Anda berproyeksi meningkat sebesar{' '}
                                <strong className="text-indigo-400">{((totalSimulatedSavings / (totalMonthlyExpense || 1)) * 100).toFixed(1)}%</strong>{' '}
                                dari pengeluaran aktual bulan ini.
                              </span>
                            ) : (
                              <span>Gerakkan slider di atas untuk memotong anggaran kategori dan simulasikan penambahan tabungan.</span>
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SECURITY PROTOCOL BADGE */}
                  <div className="bg-slate-950/40 backdrop-blur-xl p-5 border border-white/10 rounded-2xl flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span className="font-bold font-display text-sm tracking-wide text-white">PROTEKSI LOCK-ON</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Sandi PIN terenkripsi sepenuhnya di tingkat browser untuk mencegah kebocoran data. Nominal pemasukan dan mutasi rahasia disembunyikan otomatis hingga verifikasi diaktifkan.
                    </p>
                    <div className="pt-2 border-t border-white/5 text-[10px] font-mono text-slate-500 text-center">
                      Pencatat Keuangan Mandiri v1.2 • Lokal Terenkripsi
                    </div>
                  </div>
                </div>

              </motion.div>
            )}

            {/* ======================================= */}
            {/* TAB: KALENDER KEUANGAN                   */}
            {/* ======================================= */}
            {activeTab === 'calendar' && (
              <motion.div
                key="calendar"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10"
              >
                {/* CALENDAR MONTH SHEET CARD */}
                <div className={`lg:col-span-7 flex flex-col gap-4 p-5 sm:p-6 rounded-2xl ${styles.card}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 border-white/5">
                    <div>
                      <h3 className="font-bold font-display text-base sm:text-lg text-white">Kalender Transaksi</h3>
                      <p className="text-xs text-slate-400">Peta riwayat harian pemasukan dan pengeluaran Anda.</p>
                    </div>
                    {/* Month controllers */}
                    <div className="flex items-center gap-1.5 self-start sm:self-center">
                      <button
                        onClick={handlePrevMonth}
                        className="p-1.5 bg-white/5 hover:bg-white/10 active:scale-95 border border-white/5 rounded-lg text-slate-300 hover:text-white transition cursor-pointer"
                        title="Bulan Sebelumnya"
                      >
                        <ChevronRight className="w-4 h-4 rotate-180" />
                      </button>
                      
                      <span className="font-bold text-xs sm:text-sm text-slate-200 min-w-[125px] text-center uppercase tracking-wide">
                        {INDONESIAN_MONTHS[calendarDate.getMonth()]} {calendarDate.getFullYear()}
                      </span>

                      <button
                        onClick={handleNextMonth}
                        className="p-1.5 bg-white/5 hover:bg-white/10 active:scale-95 border border-white/5 rounded-lg text-slate-300 hover:text-white transition cursor-pointer"
                        title="Bulan Berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        onClick={handleTodayMonth}
                        className="p-1.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-lg text-xs font-semibold px-2.5 transition cursor-pointer ml-1"
                      >
                        Hari Ini
                      </button>
                    </div>
                  </div>

                  {/* CALENDAR GRID */}
                  <div className="space-y-2">
                    {/* WEEKDAYS HEADERS */}
                    <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10px] sm:text-xs text-slate-400 uppercase tracking-widest py-1 border-b border-white/5">
                      {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(day => (
                        <div key={day} className="py-1">{day}</div>
                      ))}
                    </div>

                    {/* DAYS GRID */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {/* Blank cells prefix */}
                      {Array.from({ length: getDaysOffset() }).map((_, idx) => (
                        <div 
                          key={`blank-${idx}`} 
                          className="aspect-square bg-transparent rounded-lg border border-transparent"
                        />
                      ))}

                      {/* Actual active days */}
                      {Array.from({ length: new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0).getDate() }).map((_, idx) => {
                        const dayNum = idx + 1;
                        const dateStr = `${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                        const isSelected = selectedCalendarDateStr === dateStr;
                        const dayTransactions = transactions.filter(t => t.userId === currentUser.id && t.date === dateStr);
                        
                        const hasIncome = dayTransactions.some(t => t.type === 'income');
                        const hasExpense = dayTransactions.some(t => t.type === 'expense');

                        // Check if today
                        const today = new Date();
                        const isToday = today.getFullYear() === calendarDate.getFullYear() && 
                                        today.getMonth() === calendarDate.getMonth() && 
                                        today.getDate() === dayNum;

                        return (
                          <button
                            key={`day-${dayNum}`}
                            type="button"
                            onClick={() => setSelectedCalendarDateStr(dateStr)}
                            className={`aspect-square relative flex flex-col items-center justify-center rounded-xl border text-xs transition duration-200 cursor-pointer group ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-505 text-white font-extrabold shadow-[0_4px_16px_rgba(99,102,241,0.3)]'
                                : isToday
                                ? 'bg-white/10 border-indigo-400/50 text-indigo-300 font-bold'
                                : 'bg-white/[0.02] border-white/5 text-slate-300 hover:bg-white/5 hover:border-white/10'
                            }`}
                          >
                            <span className="text-xs sm:text-sm">{dayNum}</span>
                            
                            {/* Dots container */}
                            <div className="absolute bottom-1.5 flex gap-1 items-center justify-center">
                              {hasIncome && (
                                <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-400 animate-pulse'}`} />
                              )}
                              {hasExpense && (
                                <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-rose-400 animate-pulse'}`} />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* CALENDAR LEGENDS INDICATOR */}
                  <div className="flex items-center gap-4 text-[10.5px] text-slate-400 border-t border-white/5 pt-3 mt-1 overflow-x-auto scrollbar-none shrink-0">
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 block" /> Pemasukan
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400 block" /> Pengeluaran
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 block" /> Hari Terpilih
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-white/10 border border-indigo-400/50 block" /> Hari Ini
                    </span>
                  </div>
                </div>

                {/* SELECTED DATE DETAILS ACCORDING LEDGER */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  {/* Ledger Header details Info */}
                  <div className={`p-5 sm:p-6 rounded-2xl flex flex-col gap-4 shadow-xl ${styles.card}`}>
                    <div className="border-b pb-3 border-white/5">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest font-mono">
                        {(() => {
                          const parts = selectedCalendarDateStr.split('-');
                          if (parts.length < 3) return typeof selectedCalendarDateStr === 'string' ? selectedCalendarDateStr : '';
                          const y = parseInt(parts[0]);
                          const m = parseInt(parts[1]);
                          const d = parseInt(parts[2]);
                          const dObj = new Date(y, m - 1, d);
                          const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                          return `${days[dObj.getDay()] || 'Senin'}, ${d} ${INDONESIAN_MONTHS[m - 1] || ''} ${y}`;
                        })()}
                      </span>
                      <h4 className="font-bold text-sm sm:text-base text-white mt-1">Detail Mutasi Harian</h4>
                    </div>

                    {/* DAY STATS CHIP CARDS */}
                    {(() => {
                      const selectedDayTxs = transactions.filter(t => t.userId === currentUser.id && t.date === selectedCalendarDateStr);
                      const dailyIncome = selectedDayTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
                      const dailyExpense = selectedDayTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
                      const dailyNet = dailyIncome - dailyExpense;

                      return (
                        <>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="p-2 bg-emerald-500/10 border border-emerald-500/10 rounded-xl">
                              <span className="text-[9px] text-slate-400 uppercase tracking-wide block">Masuk</span>
                              <span className="text-xs font-bold font-mono text-emerald-450 block truncate">
                                {formatIDR(dailyIncome, true)}
                              </span>
                            </div>
                            <div className="p-2 bg-rose-500/10 border border-rose-500/10 rounded-xl">
                              <span className="text-[9px] text-slate-400 uppercase tracking-wide block">Keluar</span>
                              <span className="text-xs font-bold font-mono text-rose-450 block truncate">
                                {formatIDR(dailyExpense)}
                              </span>
                            </div>
                            <div className={`p-2 border rounded-xl ${dailyNet >= 0 ? 'bg-indigo-500/10 border-indigo-500/10' : 'bg-amber-500/10 border-amber-500/10'}`}>
                              <span className="text-[9px] text-slate-400 uppercase tracking-wide block">Sisa Kas</span>
                              <span className={`text-xs font-bold font-mono block truncate ${dailyNet >= 0 ? 'text-indigo-300' : 'text-amber-500'}`}>
                                {dailyNet < 0 ? '-' : ''}{formatIDR(Math.abs(dailyNet), dailyNet >= 0)}
                              </span>
                            </div>
                          </div>

                          {/* LEDGER TRANSACTIONS LIST */}
                          <div className="space-y-2 max-h-[310px] overflow-y-auto pr-1">
                            {selectedDayTxs.length === 0 ? (
                              <div className="h-44 flex flex-col items-center justify-center text-center p-4 rounded-xl border border-dashed border-white/5 bg-white/[0.01]">
                                <Sparkles className="w-5 h-5 text-indigo-400/80 mb-1.5 animate-pulse" />
                                <h5 className="text-xs font-bold text-slate-350">Tidak Ada Transaksi</h5>
                                <p className="text-[10px] text-slate-500 mt-1">Gunakan formulir utama pada tab Dashboard untuk menambah transaksi pada tanggal ini.</p>
                              </div>
                            ) : (
                              selectedDayTxs.map(tx => {
                                const cat = categories.find(c => c.id === tx.categoryId);
                                const subCat = subCategories.find(s => s.id === tx.subCategoryId);
                                
                                return (
                                  <div 
                                    key={tx.id} 
                                    className="group flex items-center justify-between p-2.5 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl transition gap-3"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {/* Direction indicator */}
                                      <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center border ${
                                        tx.type === 'income' 
                                          ? 'bg-emerald-500/10 border-emerald-500/15 text-emerald-400' 
                                          : 'bg-rose-500/10 border-rose-500/15 text-rose-400'
                                      }`}>
                                        {tx.type === 'income' ? (
                                          <TrendingUp className="w-3.5 h-3.5" />
                                        ) : (
                                          <TrendingDown className="w-3.5 h-3.5" />
                                        )}
                                      </div>

                                      {/* Descriptions */}
                                      <div className="truncate">
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-bold text-xs text-slate-200 truncate">
                                            {cat?.name || 'Kategori Umum'}
                                          </span>
                                          {subCat && (
                                            <span className="text-[8px] bg-white/5 border border-white/5 rounded px-1 text-slate-400 shrink-0 font-medium">
                                              {subCat.name}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[10px] text-slate-500 truncate mt-0.5" title={tx.note || 'Tidak ada catatan'}>
                                          {tx.note || 'Tidak ada catatan'}
                                        </p>
                                      </div>
                                    </div>

                                    {/* Action & Amount */}
                                    <div className="flex items-center gap-2 shrink-0">
                                      <div className="text-right">
                                        <span className={`font-mono text-xs font-bold block ${
                                          tx.type === 'income' ? 'text-emerald-400' : 'text-rose-450'
                                        }`}>
                                          {tx.type === 'income' ? '+' : '-'}{formatIDR(tx.amount, tx.type === 'income')}
                                        </span>
                                      </div>
                                      
                                      <button
                                        type="button"
                                        onClick={() => setTransactionToDelete(tx)}
                                        className="p-1 text-slate-400 hover:text-rose-455 hover:bg-rose-500/10 rounded transition cursor-pointer"
                                        title="Hapus Transaksi"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ======================================= */}
            {/* TAB 2: SUB DASHBOARD 1 (PEMASUKAN)       */}
            {/* ======================================= */}
            {activeTab === 'sub1' && (
              <motion.div
                key="sub1"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10"
              >
                
                {/* HEADLINE STATEMENT METRIC */}
                <div className="lg:col-span-3 bg-gradient-to-r from-emerald-600/30 to-indigo-800/25 backdrop-blur-xl border border-white/15 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-2xl">
                  <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="relative z-10 max-w-2xl">
                    <h2 className="text-2xl md:text-3xl font-bold font-display tracking-tight mb-2">Sub-Dashboard: Rekap Pemasukan</h2>
                    <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                      Ruang khusus visualisasi data pemasukan, pengelolaan goal target, pencatatan pemasukan cepat, dan log audit mutasi masuk yang terlindungi.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-4 items-center">
                      <div>
                        <p className="text-[10px] text-emerald-300 font-semibold tracking-widest uppercase mb-1">Total Bulanan Tercatat</p>
                        <p className="text-xl md:text-2xl font-bold font-mono text-white">
                          {formatIDR(totalMonthlyIncome, true)}
                        </p>
                      </div>
                      <div className="w-px h-10 bg-white/20 hidden sm:block" />
                      <div>
                        <p className="text-[10px] text-emerald-300 font-semibold tracking-widest uppercase mb-1">Status Keamanan Sandi</p>
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-white/10 border border-white/5 rounded-full text-xs font-semibold">
                          {isIncomeHidden ? <Lock className="w-3.5 h-3.5 text-amber-300" /> : <Unlock className="w-3.5 h-3.5 text-emerald-300" />}
                          {isIncomeHidden ? 'Terlindungi Ganda' : 'Akses Terbuka'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* GRAPH AND STATS DATA PANEL */}
                <div className="lg:col-span-2 space-y-6">
                  
                  {/* CHART: GOAL VS CURRENT INCOME ON EACH CATEGORY */}
                  <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/10">
                    <h3 className="font-bold font-display text-lg text-white mb-2">Target Goals vs Pencapaian</h3>
                    <p className="text-xs text-slate-400 mb-6">Persentasi perbandingan pemasukan berjalan dibanding batas target target-goals bulanan yang disetel.</p>
                    
                    <div className="space-y-5">
                      {categoryStatsIncome.map(cat => {
                        return (
                          <div key={cat.id} className="space-y-2">
                            <div className="flex justify-between items-end text-xs">
                              <div>
                                <span className="font-bold text-white text-sm block">{cat.name}</span>
                                <span className="text-[10px] text-slate-400 font-medium">Goal: {cat.goal ? formatIDR(cat.goal) : 'Tidak diset'}</span>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-emerald-400 text-sm font-mono block">
                                  {formatIDR(cat.spentOrReceived, true)}
                                </span>
                                {cat.goal && (
                                  <span className="text-[10px] text-slate-400 font-semibold font-mono">
                                    ({Math.round((cat.spentOrReceived / cat.goal) * 100)}% dari target)
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Custom animated progress bar */}
                            <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden relative border border-white/10">
                              {isIncomeHidden ? (
                                <div className="absolute inset-0 bg-stripes bg-gradient-to-r from-amber-400/20 to-slate-400/20" />
                              ) : (
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${cat.percentage}%` }}
                                  transition={{ duration: 0.6 }}
                                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ANNUAL SUMMARY RECIEVED TREND CHART */}
                  <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/10">
                    <h3 className="font-bold font-display text-lg text-white mb-2">Histori Bulanan Berjalan</h3>
                    <p className="text-xs text-slate-400 mb-6">Overview akumulasi jumlah nominal masuk bulanan di tahun {new Date().getFullYear()}.</p>

                    <div className="h-44 flex items-end justify-between gap-1.5 pt-4 px-1 border-b border-white/10 relative">
                      {monthlyChartYearData.map((m, idx) => {
                        const maxVal = Math.max(...monthlyChartYearData.map(v => v.income), 50000);
                        const incPct = (m.income / maxVal) * 85;
                        const isCurrent = new Date().getMonth() === idx;

                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center group relative">
                            
                            <div className="absolute -top-12 bg-slate-950 text-white rounded-lg p-1.5 text-[9px] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-20 min-w-[100px] text-center border border-white/10">
                              <p className="font-bold">{m.label}</p>
                              <p>{formatIDR(m.income, true)}</p>
                            </div>

                            {isIncomeHidden ? (
                              <div style={{ height: m.income > 0 ? '12px' : '0px' }} className="w-3 bg-white/5 rounded-t-xs" />
                            ) : (
                              <div style={{ height: `${Math.max(incPct, 1)}%` }} className="w-3 bg-emerald-500 hover:bg-emerald-400 transition-all rounded-t-xs" />
                            )}

                            <span className={`text-[9px] font-mono mt-1 ${isCurrent ? 'text-indigo-400 underline font-semibold' : 'text-slate-400'}`}>
                              {m.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* DETAILED TRANSACTION LOGS (INCOME SPECIFIC) */}
                  <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-white/10">
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <h3 className="font-bold font-display text-lg text-white">Mutasi Pemasukan</h3>
                        <p className="text-xs text-slate-400">Log transaksi masuk pribadi terproteksi.</p>
                      </div>
                    </div>

                    <div className="divide-y divide-white/5 max-h-96 overflow-y-auto">
                      {transactions.filter(t => t.type === 'income').length === 0 ? (
                        <div className="py-8 text-center text-slate-400">
                          <Info className="w-8 h-8 mx-auto text-slate-500 mb-2" />
                          <p className="text-sm text-slate-400">Belum ada pemasukan yang tercatat.</p>
                        </div>
                      ) : (
                        transactions.filter(t => t.type === 'income').map(tx => {
                          const catMatched = categories.find(c => c.id === tx.categoryId);
                          const subMatched = subCategories.find(s => s.id === tx.subCategoryId);
                          
                          return (
                            <div key={tx.id} className="py-3.5 flex items-center justify-between group hover:bg-white/[0.03] px-2 rounded-xl transition">
                              <div className="min-w-0 pr-4">
                                <p className="font-semibold text-white text-sm truncate">{tx.note}</p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs text-slate-400">
                                  <span className="px-2 py-0.5 bg-white/5 border border-white/5 text-slate-350 rounded text-[10px] font-medium uppercase">
                                    {catMatched?.name || 'Gaji'}
                                  </span>
                                  {subMatched && (
                                    <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-350 border border-emerald-500/20 rounded text-[10px] font-medium">
                                      ↳ {subMatched.name}
                                    </span>
                                  )}
                                  <span className="text-[10px] font-mono text-slate-500">{tx.date}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-4">
                                <span className="font-bold text-emerald-400 text-sm font-mono shrink-0">
                                  +{formatIDR(tx.amount, true)}
                                </span>
                                <button
                                  onClick={() => setTransactionToDelete(tx)}
                                  className="p-1.5 text-slate-400 hover:text-rose-455 hover:bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                </div>

                {/* SINGLE FORM PEMASUKAN QUICK ACTION */}
                <div className="space-y-6">
                  <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/10 md:sticky md:top-6">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="p-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg">
                        <PlusCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold font-display text-lg text-white">Catat Pemasukan</h3>
                        <p className="text-xs text-slate-400">Pencatatan uang masuk cepat.</p>
                      </div>
                    </div>

                    <form onSubmit={(e) => handleAddTransaction(e, 'income')} className="space-y-4">
                      
                      {/* AMOUNT INPUT */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-350 uppercase">Nilai Pemasukan</label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500 text-sm font-mono">Rp</span>
                          <input
                            type="number"
                            value={formAmount}
                            onChange={(e) => setFormAmount(e.target.value)}
                            placeholder="Contoh: 5000000"
                            className="w-full py-2.5 pl-10 pr-4 bg-white/5 border border-white/10 rounded-xl text-white focus:border-indigo-400 focus:bg-white/10 outline-none font-bold font-mono text-sm placeholder-slate-500"
                            required
                          />
                        </div>
                      </div>
                                            {/* CATEGORY (PRE-FILTERED TO INCOME TYPES) */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-350 block uppercase">Kategori Pemasukan</label>
                        <select
                          value={formCategoryId}
                          onChange={(e) => handleFormCategoryChange(e.target.value)}
                          className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white focus:border-indigo-400 outline-none text-sm font-medium"
                          required
                        >
                          <option value="" className="bg-[#0c1222] text-white">-- Pilih Kategori --</option>
                          {incomeCategories.map(cat => (
                            <option key={cat.id} value={cat.id} className="bg-[#0c1222] text-white">
                              {cat.name} {cat.goal ? `(Goal: ${formatIDR(cat.goal)})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* SUB CATEGORIES LINK */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-355 block uppercase">Sub Kategori</label>
                        <select
                          value={formSubCategoryId}
                          onChange={(e) => setFormSubCategoryId(e.target.value)}
                          className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white focus:border-indigo-400 outline-none text-sm font-medium"
                        >
                          <option value="" className="bg-[#0c1222] text-white">-- Tanpa Sub Kategori --</option>
                          {subCategories.filter(s => s.categoryId === formCategoryId).map(sub => (
                            <option key={sub.id} value={sub.id} className="bg-[#0c1222] text-white">
                              {sub.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* NOTE */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-355 block uppercase">Deskripsi / Catatan</label>
                        <input
                          type="text"
                          value={formNote}
                          onChange={(e) => setFormNote(e.target.value)}
                          placeholder="Menerima gaji utama dari perusahaan"
                          className="w-full py-2.5 px-4 bg-white/5 border border-white/10 rounded-xl text-white focus:border-indigo-400 focus:bg-white/10 outline-none text-sm text-medium placeholder-slate-500"
                        />
                      </div>

                      {/* DATE */}
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-355 uppercase">Tanggal</label>
                        <input
                          type="date"
                          value={formDate}
                          onChange={(e) => setFormDate(e.target.value)}
                          className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white focus:border-indigo-400 outline-none text-sm font-mono font-medium"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white transition-all font-semibold rounded-xl flex items-center justify-center gap-2 text-sm shadow-md shadow-emerald-950/20 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" /> Simpan Pemasukan Baru
                      </button>
                    </form>
                  </div>
                </div>

              </motion.div>
            )}

            {/* ======================================= */}
            {/* TAB 3: SUB DASHBOARD 2 (CATEGORIES SETS) */}
            {/* ======================================= */}
            {activeTab === 'sub2' && (
              <motion.div
                key="sub2"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="space-y-6 relative z-10"
              >
                
                <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/10">
                  <h3 className="text-lg font-bold font-display text-white mb-1">Pengaturan Parameter Keuangan</h3>
                  <p className="text-xs text-slate-400 mb-6">Atur secara dinamis Kategori, Sub-Kategori, Batas Limit Pengeluaran Bulanan, serta Target Goal Pemasukan Anda.</p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* SECTION 2A: CREATE CUSTOM CATEGORIES */}
                    <div className="space-y-6 border-b lg:border-b-0 lg:border-r border-white/5 lg:pr-8 pb-8 lg:pb-0">
                      <div className="flex items-center gap-2 mb-4 text-indigo-400">
                        <Sliders className="w-5 h-5" />
                        <h4 className="font-bold text-sm uppercase tracking-wider">Tambah Kategori Utama Baru</h4>
                      </div>

                      <form onSubmit={handleCreateCategory} className="space-y-4 bg-white/5 p-4 rounded-xl border border-white/10">
                        <div className="grid grid-cols-2 gap-4">
                          {/* TYPE RADIOS */}
                          <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Tipe Kategori</label>
                            <select
                              value={newCatType}
                              onChange={(e) => setNewCatType(e.target.value as TransactionType)}
                              className="w-full py-2 px-3 bg-[#0d1222] border border-white/10 rounded-lg text-xs font-semibold text-white focus:border-indigo-400 outline-none"
                            >
                              <option value="expense" className="bg-[#0c1222] text-white">📉 Pengeluaran</option>
                              <option value="income" className="bg-[#0c1222] text-white">📈 Pemasukan</option>
                            </select>
                          </div>

                          {/* NAME */}
                          <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Nama Kategori</label>
                            <input
                              type="text"
                              required
                              value={newCatName}
                              onChange={(e) => setNewCatName(e.target.value)}
                              placeholder="Kesehatan, Pajak, Pajero..."
                              className="w-full py-2 px-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:border-indigo-400 focus:bg-white/10 outline-none placeholder-slate-500"
                            />
                          </div>
                        </div>

                        {/* LIMIT OR GOALS */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-400 uppercase block">
                            {newCatType === 'expense' ? 'Satelit Batas Limit Pengeluaran (Bulan/Rp)' : 'Goals Target Penghasilan Masuk (Bulan/Rp)'}
                          </label>
                          <input
                            type="number"
                            value={newCatLimitGoal}
                            onChange={(e) => setNewCatLimitGoal(e.target.value)}
                            placeholder="Contoh: 1500000 (Kosongkan jika unlimited)"
                            className="w-full py-2 px-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:border-indigo-400 focus:bg-white/10 outline-none placeholder-slate-500"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Simpan Kategori Utama
                        </button>
                      </form>

                      {/* LIST OF CATEGORIES WITH EDITABLE BUDGETS */}
                      <div className="space-y-4">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Daftar Kategori Terdaftar</h4>
                        
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                          {categories.map(cat => {
                            const isExpense = cat.type === 'expense';
                            const childrenMatch = subCategories.filter(s => s.categoryId === cat.id);
                            
                            // Find corresponding stats for expense
                            const stats = isExpense ? categoryStatsExpense.find(c => c.id === cat.id) : null;
                            const hasLimit = stats ? (stats.limit && stats.limit > 0) : false;
                            const spent = stats ? stats.spentOrReceived : 0;
                            const limitVal = stats ? stats.limit : 0;
                            const isOver = hasLimit && (spent > limitVal!);
                            const isHighSpent = hasLimit && (spent >= limitVal! * 0.9);

                            return (
                              <div 
                                key={cat.id} 
                                className={`p-3 rounded-xl flex flex-col gap-2 shadow-sm transition duration-300 border ${
                                  isOver 
                                    ? 'bg-rose-500/5 border-rose-500/60 shadow-lg shadow-rose-950/20 animate-pulse'
                                    : isHighSpent 
                                      ? 'bg-amber-500/5 border-amber-500/65 shadow-lg shadow-amber-950/10'
                                      : 'bg-white/[0.02] border-white/10 hover:border-indigo-400/50'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className={`w-2.5 h-2.5 rounded-full ${
                                      isExpense 
                                        ? (isOver ? 'bg-rose-500 animate-ping' : isHighSpent ? 'bg-amber-500 animate-pulse' : 'bg-rose-500') 
                                        : 'bg-emerald-500'
                                    }`} />
                                    <span className="font-bold text-white text-sm">{cat.name}</span>
                                    <span className="text-[10px] bg-white/5 border border-white/5 text-slate-350 px-1.5 py-0.2 rounded font-semibold uppercase">
                                      {isExpense ? 'Beban' : 'Kas Masuk'}
                                    </span>
                                    {isExpense && isOver && (
                                      <span className="text-[9px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-bold uppercase flex items-center gap-0.5 border border-rose-500/30">
                                        <AlertTriangle className="w-2.5 h-2.5 text-rose-400" /> Over
                                      </span>
                                    )}
                                    {isExpense && !isOver && isHighSpent && (
                                      <span className="text-[9px] bg-amber-500/20 text-amber-350 px-1.5 py-0.2 rounded font-bold uppercase flex items-center gap-0.5 border border-amber-500/30">
                                        <AlertTriangle className="w-2.5 h-2.5 text-amber-400" /> 90%+
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    onClick={() => handleDeleteCategory(cat.id)}
                                    className="p-1 px-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-white/5 transition cursor-pointer"
                                    title="Hapus Kategori"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {/* EDIT TARGET LIMIT / GOAL BOX */}
                                <div className="flex justify-between items-center text-xs bg-white/5 border border-white/5 p-2 rounded-lg">
                                  <div>
                                    <span className="text-slate-400">
                                      {isExpense ? 'Limit Anggaran: ' : 'Goal Pemasukan: '}
                                    </span>
                                    {editingLimitGoalId === cat.id ? (
                                      <div className="flex items-center gap-1 mt-1">
                                        <input
                                          type="number"
                                          placeholder="Edit value"
                                          value={editingLimitGoalVal}
                                          onChange={(e) => setEditingLimitGoalVal(e.target.value)}
                                          className="py-1 px-2 border border-white/10 rounded text-xs bg-[#0d1222] text-white w-24 focus:outline-none focus:border-indigo-400"
                                        />
                                        <button
                                          onClick={() => handleUpdateLimitGoal(cat.id)}
                                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold cursor-pointer"
                                        >
                                          Set
                                        </button>
                                        <button
                                          onClick={() => setEditingLimitGoalId(null)}
                                          className="text-slate-400 text-[10px] hover:text-white ml-1"
                                        >
                                          Batal
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="font-bold font-mono text-white">
                                        {isExpense 
                                          ? (cat.limit ? formatIDR(cat.limit) : '∞ Unlimited')
                                          : (cat.goal ? formatIDR(cat.goal) : '∞ No Target')
                                        }
                                      </span>
                                    )}
                                  </div>

                                  {editingLimitGoalId !== cat.id && (
                                    <button
                                      onClick={() => {
                                        setEditingLimitGoalId(cat.id);
                                        setEditingLimitGoalVal(isExpense ? String(cat.limit || '') : String(cat.goal || ''));
                                      }}
                                      className="text-[10px] text-indigo-400 hover:text-indigo-300 hover:underline font-bold cursor-pointer"
                                    >
                                      Edit Batas / Goal
                                    </button>
                                  )}
                                </div>

                                {/* Child subcategories counts banner */}
                                {childrenMatch.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 items-center mt-1">
                                    <span className="text-[10px] text-slate-400">Sub:</span>
                                    {childrenMatch.map(s => (
                                      <span key={s.id} className="text-[9px] bg-white/5 border border-white/5 text-slate-300 px-2 py-0.5 rounded-full font-medium">
                                        {s.name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* SECTION 2B: CREATE CUSTOM SUB-CATEGORIES LINKED TO MAIN */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 mb-4 text-emerald-400">
                        <Layers className="w-5 h-5" />
                        <h4 className="font-bold text-sm uppercase tracking-wider">Tambah Sub-Kategori Baru</h4>
                      </div>

                      <form onSubmit={handleCreateSubCategory} className="space-y-4 bg-white/5 p-4 rounded-xl border border-white/10">
                        {/* PARENT CATEGORY SELECT */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Pilih Kategori Utama</label>
                          <select
                            required
                            value={newSubParentId}
                            onChange={(e) => setNewSubParentId(e.target.value)}
                            className="w-full py-2 px-3 bg-[#0d1222] border border-white/10 rounded-lg text-xs font-medium text-white focus:border-indigo-400 outline-none"
                          >
                            <option value="" className="bg-[#0c1222] text-white">-- Hubungkan Ke Kategori Induk --</option>
                            <optgroup label="📉 Kategori Pengeluaran" className="bg-[#0c1222] text-slate-400">
                              {expenseCategories.map(c => (
                                <option key={c.id} value={c.id} className="bg-[#0c1222] text-white">{c.name}</option>
                              ))}
                            </optgroup>
                            <optgroup label="📈 Kategori Pemasukan" className="bg-[#0c1222] text-slate-400">
                              {incomeCategories.map(c => (
                                <option key={c.id} value={c.id} className="bg-[#0c1222] text-white">{c.name}</option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        {/* SUB CATEGORY NAME */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5 font-sans">Nama Sub-Kategori Baru</label>
                          <input
                            type="text"
                            required
                            value={newSubName}
                            onChange={(e) => setNewSubName(e.target.value)}
                            placeholder="Contoh: Kopi Starbuck, Tagihan Wifi..."
                            className="w-full py-2 px-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:border-indigo-400 focus:bg-white/10 outline-none placeholder-slate-500"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Tambah Sub-Kategori
                        </button>
                      </form>

                      {/* SUB CATEGORIES LIST INTERFERRENCE */}
                      <div className="space-y-4">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Daftar Sub-Kategori Terdaftar</h4>
                        
                        <div className="space-y-1.5 max-h-[350px] overflow-y-auto pr-1">
                          {subCategories.length === 0 ? (
                            <p className="text-xs text-slate-500 italic">Belum ada sub-kategori terdaftar.</p>
                          ) : (
                            subCategories.map(sub => {
                              const parent = categories.find(c => c.id === sub.categoryId);
                              return (
                                <div key={sub.id} className="py-2.5 px-3 bg-white/[0.02] border border-white/10 rounded-lg flex items-center justify-between text-xs hover:bg-white/[0.04] transition">
                                  <div>
                                    <span className="font-bold text-white">{sub.name}</span>
                                    <span className="mx-2 text-slate-600">|</span>
                                    <span className="text-[10px] text-slate-450">Anak dari: <strong className="text-slate-300">{parent?.name || 'Misterius'} {parent?.type === 'expense' ? '(📉)' : '(📈)'}</strong></span>
                                  </div>
                                  <button
                                    onClick={() => handleDeleteSubCategory(sub.id)}
                                    className="p-1 text-slate-400 hover:text-rose-400 hover:bg-white/5 rounded cursor-pointer transition"
                                    title="Hapus Sub-Kategori"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                    </div>

                  </div>
                </div>

              </motion.div>
            )}

            {/* ======================================= */}
            {/* TAB 4: SUB DASHBOARD 3 (SECURITY CODE)   */}
            {/* ======================================= */}
            {activeTab === 'sub3' && (
              <motion.div
                key="sub3"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="max-w-md mx-auto w-full relative z-10"
              >
                <div className="bg-white/5 backdrop-blur-md p-6 md:p-8 rounded-3xl shadow-xl border border-white/10 space-y-6">
                  
                  <div className="text-center space-y-2">
                    <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-2">
                      <Lock className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-bold font-display text-white">Ubah Kode Akses Utama</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Ubah sandi rahasia "Kode Khusus" Anda. Sandi ini digunakan untuk masuk saat login cepat serta memvalidasi mata uang nominal pemasukan di layar utama.
                    </p>
                  </div>

                  {passcodeUpdateSuccess && (
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-xl text-xs font-medium space-y-1">
                      <p className="font-bold">✓ Sukses Diperbarui</p>
                      <p className="text-[11px] text-slate-400">{passcodeUpdateSuccess}</p>
                    </div>
                  )}

                  <form onSubmit={handleUpdatePasscode} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400 uppercase block">Kode Khusus Aktif Saat Ini</label>
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-sm font-mono font-bold tracking-widest text-[#6366f1]">
                        {currentUser.passcode}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400 uppercase block">Masukkan Kode Keamanan Baru</label>
                      <input
                        type="text"
                        maxLength={12}
                        required
                        value={newPasscodeSetting}
                        onChange={(e) => setNewPasscodeSetting(e.target.value)}
                        placeholder="Contoh: 1234 atau pin_pribadi_kamu"
                        className="w-full py-2.5 px-4 bg-[#0d1222] border border-white/10 rounded-xl text-white text-sm tracking-widest font-mono font-bold focus:border-indigo-400 outline-none"
                      />
                      <p className="text-[10px] text-slate-400">Gunakan angka/karakter unik yang mudah Anda ingat.</p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-xl text-sm font-semibold transition cursor-pointer shadow-lg shadow-indigo-950/20"
                    >
                      Perbarui Kode Keamanan
                    </button>
                  </form>

                  <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300 text-xs flex gap-2.5 leading-relaxed">
                    <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Mengapa fitur ini penting?</p>
                      <p className="text-[11px] text-slate-350 mt-0.5">
                        Membedakan data secara semi pribadi. Jika orang lain mendaftarkan akun di komputer yang sama melalui formulir registrasi, mereka tidak akan pernah bisa mengintip isi pemasukan rahasia Anda tanpa memiliki password Kode Khusus ini.
                      </p>
                    </div>
                  </div>

                </div>
              </motion.div>
            )}
          </AnimatePresence>

          </main>
        </>
      )}

      {/* --- REUSABLE SECURITY PASSCODE UNMASKING MODAL --- */}
      <AnimatePresence>
        {passcodeModalOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0c1222]/95 backdrop-blur-xl rounded-2xl w-full max-w-sm p-6 shadow-2xl border border-white/15 space-y-4"
            >
              <div className="text-center space-y-1">
                <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full mx-auto flex items-center justify-center mb-1">
                  <Lock className="w-5 h-5" />
                </div>
                <h4 className="font-bold font-display text-base text-white">Verifikasi Proteksi Akun</h4>
                <p className="text-xs text-slate-400">Ketik sandi "Kode Khusus" login Anda untuk melihat nominal pemasukan.</p>
              </div>

              {passcodeError && (
                <p className="text-xs font-semibold text-center text-rose-400 bg-rose-500/10 border border-rose-500/25 py-2 rounded-lg">
                  {passcodeError}
                </p>
              )}

              <form onSubmit={handleVerifyIncomePasscode} className="space-y-3">
                <input
                  type="password"
                  required
                  placeholder="••••"
                  value={tempPasscodeAttempt}
                  onChange={(e) => setTempPasscodeAttempt(e.target.value)}
                  className="w-full py-2.5 px-4 text-center text-xl font-mono border border-white/15 rounded-xl tracking-widest focus:border-indigo-400 outline-none bg-white/5 text-white font-bold"
                  autoFocus
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasscodeModalOpen(false);
                      setTempPasscodeAttempt('');
                      setPasscodeError('');
                    }}
                    className="py-2 px-3 border border-white/10 hover:bg-white/5 font-semibold text-slate-300 rounded-lg text-xs transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="py-2 px-3 bg-indigo-600 hover:bg-indigo-500 font-semibold text-white rounded-lg text-xs transition shadow-md shadow-indigo-950/25 cursor-pointer"
                  >
                    Buka Data
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRM TRANSACTION DELETION MODAL --- */}
      <AnimatePresence>
        {transactionToDelete && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-sm rounded-2xl p-6 shadow-2xl border ${styles.card} space-y-4`}
            >
              <div className="text-center space-y-1">
                <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-full mx-auto flex items-center justify-center mb-1">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h4 className={`font-bold font-display text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>Konfirmasi Hapus Transaksi</h4>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Apakah Anda yakin ingin menghapus catatan transaksi ini? Tindakan ini tidak dapat dibatalkan.</p>
              </div>

              {/* Transaction Detail Card */}
              <div className={`border rounded-xl p-3.5 space-y-2 text-xs ${
                isDark ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-100'
              }`}>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Tipe</span>
                  <span className={`font-bold uppercase ${transactionToDelete.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {transactionToDelete.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Kategori</span>
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {categories.find(c => c.id === transactionToDelete.categoryId)?.name || 'Umum'}
                    {transactionToDelete.subCategoryId && (
                      <span className={`${isDark ? 'text-slate-400' : 'text-slate-505'} ml-1 font-normal`}>
                        ↳ {subCategories.find(s => s.id === transactionToDelete.subCategoryId)?.name || ''}
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Tanggal</span>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{transactionToDelete.date}</span>
                </div>
                {transactionToDelete.note && (
                  <div className="flex justify-between gap-4">
                    <span className={`shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Catatan</span>
                    <span className={`font-medium text-right truncate max-w-[180px] ${isDark ? 'text-white' : 'text-slate-900'}`} title={transactionToDelete.note}>
                      {transactionToDelete.note}
                    </span>
                  </div>
                )}
                <div className={`flex justify-between pt-2 border-t ${isDark ? 'border-white/5' : 'border-slate-200'}`}>
                  <span className={`font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Nominal</span>
                  <span className={`font-mono font-extrabold ${transactionToDelete.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {transactionToDelete.type === 'income' ? '+' : '-'}{formatIDR(transactionToDelete.amount, transactionToDelete.type === 'income')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTransactionToDelete(null)}
                  className="py-2.5 px-3 border border-white/10 hover:bg-white/5 font-semibold text-slate-300 rounded-lg text-xs transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteTransaction(transactionToDelete.id);
                    setTransactionToDelete(null);
                  }}
                  className="py-2.5 px-3 bg-rose-600 hover:bg-rose-500 font-semibold text-white rounded-lg text-xs transition shadow-md shadow-rose-950/25 cursor-pointer"
                >
                  Ya, Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
