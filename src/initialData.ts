import { Category, SubCategory, Transaction, User } from './types';

// Helper to generate IDs
const genId = () => Math.random().toString(36).substring(2, 11);

// Static defaults for new users
export const createDefaultCategoriesAndSubs = (userId: string): { categories: Category[], subCategories: SubCategory[] } => {
  const categories: Category[] = [
    { id: 'cat-gaji-' + userId, type: 'income', name: 'Gaji Bulanan', goal: 10000000, userId },
    { id: 'cat-side-' + userId, type: 'income', name: 'Freelance & Side Job', goal: 3000000, userId },
    { id: 'cat-invest-' + userId, type: 'income', name: 'Hasil Investasi', goal: 1000000, userId },
    
    { id: 'cat-makan-' + userId, type: 'expense', name: 'Makanan & Minuman', limit: 2500000, userId },
    { id: 'cat-transport-' + userId, type: 'expense', name: 'Transportasi', limit: 800000, userId },
    { id: 'cat-kos-' + userId, type: 'expense', name: 'Tagihan & Kost/Sewa', limit: 2000000, userId },
    { id: 'cat-hiburan-' + userId, type: 'expense', name: 'Hiburan & Liburan', limit: 1000000, userId },
    { id: 'cat-belanja-' + userId, type: 'expense', name: 'Belanja Bulanan', limit: 1500000, userId },
  ];

  const subCategories: SubCategory[] = [
    { id: 'sub-gaji-pokok-' + userId, categoryId: 'cat-gaji-' + userId, name: 'Gaji Pokok', userId },
    { id: 'sub-bonus-' + userId, categoryId: 'cat-gaji-' + userId, name: 'Bonus & Overtime', userId },
    
    { id: 'sub-freelance-design-' + userId, categoryId: 'cat-side-' + userId, name: 'Desain Grafis', userId },
    { id: 'sub-freelance-web-' + userId, categoryId: 'cat-side-' + userId, name: 'Pembuatan Web', userId },
    
    { id: 'sub-reksadana-' + userId, categoryId: 'cat-invest-' + userId, name: 'Reksa Dana', userId },
    { id: 'sub-saham-' + userId, categoryId: 'cat-invest-' + userId, name: 'Dividen Saham', userId },

    { id: 'sub-cafe-' + userId, categoryId: 'cat-makan-' + userId, name: 'Restoran & Cafe', userId },
    { id: 'sub-gojek-' + userId, categoryId: 'cat-makan-' + userId, name: 'Ojek Online Food', userId },
    { id: 'sub-sembako-' + userId, categoryId: 'cat-makan-' + userId, name: 'Bahan Dapur', userId },

    { id: 'sub-mrt-' + userId, categoryId: 'cat-transport-' + userId, name: 'MRT & KRL', userId },
    { id: 'sub-bensin-' + userId, categoryId: 'cat-transport-' + userId, name: 'Bahan Bakar & Tol', userId },

    { id: 'sub-internet-' + userId, categoryId: 'cat-kos-' + userId, name: 'Wifi & Kuota', userId },
    { id: 'sub-listrik-' + userId, categoryId: 'cat-kos-' + userId, name: 'Token Listrik', userId },

    { id: 'sub-netflix-' + userId, categoryId: 'cat-hiburan-' + userId, name: 'Netflix & Spotify', userId },
    { id: 'sub-cinema-' + userId, categoryId: 'cat-hiburan-' + userId, name: 'Bioskop', userId },

    { id: 'sub-baju-' + userId, categoryId: 'cat-belanja-' + userId, name: 'Pakaian', userId },
    { id: 'sub-skincare-' + userId, categoryId: 'cat-belanja-' + userId, name: 'Perawatan Tubuh', userId },
  ];

  return { categories, subCategories };
};

// Default seed transactions to make the charts start with historical records
export const createDefaultTransactions = (userId: string): Transaction[] => {
  const today = new Date();
  
  // Format as YYYY-MM-DD
  const formatDateOffset = (offsetDays: number): string => {
    const d = new Date();
    d.setDate(today.getDate() - offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  return [
    // Income Transactions (June 2026 - Current and historical)
    {
      id: genId(),
      type: 'income',
      amount: 10000000,
      categoryId: `cat-gaji-${userId}`,
      subCategoryId: `sub-gaji-pokok-${userId}`,
      note: 'Gaji Pokok Juni',
      date: formatDateOffset(16), // 16 days ago
      userId
    },
    {
      id: genId(),
      type: 'income',
      amount: 1500000,
      categoryId: `cat-side-${userId}`,
      subCategoryId: `sub-freelance-web-${userId}`,
      note: 'DP Project Web Landing Page',
      date: formatDateOffset(12),
      userId
    },
    {
      id: genId(),
      type: 'income',
      amount: 450000,
      categoryId: `cat-invest-${userId}`,
      subCategoryId: `sub-reksadana-${userId}`,
      note: 'Redeem Dividen Reksadana',
      date: formatDateOffset(4),
      userId
    },
    {
      id: genId(),
      type: 'income',
      amount: 1200000,
      categoryId: `cat-side-${userId}`,
      subCategoryId: `sub-freelance-design-${userId}`,
      note: 'Branding Logo Toko Baju',
      date: formatDateOffset(1),
      userId
    },

    // Expenses Transactions
    {
      id: genId(),
      type: 'expense',
      amount: 1800000,
      categoryId: `cat-kos-${userId}`,
      subCategoryId: `sub-listrik-${userId}`,
      note: 'Sewa Kamar Kost + Deposit Listrik',
      date: formatDateOffset(15),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 120000,
      categoryId: `cat-makan-${userId}`,
      subCategoryId: `sub-cafe-${userId}`,
      note: 'Makan Malam Steak bersama Teman',
      date: formatDateOffset(14),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 350000,
      categoryId: `cat-belanja-${userId}`,
      subCategoryId: `sub-sembako-${userId}`,
      note: 'Belanja Bulanan Supermarket',
      date: formatDateOffset(13),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 54000,
      categoryId: `cat-transport-${userId}`,
      subCategoryId: `sub-gojek-${userId}`,
      note: 'Gojek ke Stasiun',
      date: formatDateOffset(10),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 159000,
      categoryId: `cat-hiburan-${userId}`,
      subCategoryId: `sub-netflix-${userId}`,
      note: 'Paket Langganan Netflix Premium',
      date: formatDateOffset(9),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 85000,
      categoryId: `cat-makan-${userId}`,
      subCategoryId: `sub-gojek-${userId}`,
      note: 'Beli Nasi Bebek Goreng Grab',
      date: formatDateOffset(8),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 250000,
      categoryId: `cat-transport-${userId}`,
      subCategoryId: `sub-bensin-${userId}`,
      note: 'Beli Bensin Pertamax & Saldo E-toll',
      date: formatDateOffset(6),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 180000,
      categoryId: `cat-hiburan-${userId}`,
      subCategoryId: `sub-cinema-${userId}`,
      note: 'Nonton Bioskop IMAX berdua',
      date: formatDateOffset(5),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 95000,
      categoryId: `cat-makan-${userId}`,
      subCategoryId: `sub-cafe-${userId}`,
      note: 'Kopi & Croissant Meeting Client',
      date: formatDateOffset(3),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 350000,
      categoryId: `cat-belanja-${userId}`,
      subCategoryId: `sub-skincare-${userId}`,
      note: 'Beli Serum & Sabun Pencuci Muka',
      date: formatDateOffset(2),
      userId
    },
    {
      id: genId(),
      type: 'expense',
      amount: 45000,
      categoryId: `cat-makan-${userId}`,
      subCategoryId: `sub-gojek-${userId}`,
      note: 'Makan Ketoprak malam',
      date: formatDateOffset(0), // Today
      userId
    }
  ];
};

// Hardcoded seed user so the app has an account already available to check out immediately!
export const PRE_REG_USER: User = {
  id: 'user-id-demo',
  username: 'demo',
  fullName: 'Sugeng Prayitno',
  passcode: '1234' // default easy passcode
};
