import { AccountRole, AvatarOption, Grade, SubjectId, UserAccount, UserProgressState } from './types';
import { createDefaultProgress } from './storage';

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'tin_bot', name: 'Tin Bot', role: 'Robot Bạn Nhỏ', roleEn: 'Friendly Bot', icon: '🤖', badgeColor: '#38b764' },
  { id: 'cat_explorer', name: 'Miu Thám Hiểm', role: 'Nhà Khám Phá', roleEn: 'Curious Explorer', icon: '🐱', badgeColor: '#feae34' },
  { id: 'wizard_algo', name: 'Pháp Sư Logic', role: 'Bậc Thầy Thuật Toán', roleEn: 'Algorithm Wizard', icon: '🧙‍♂️', badgeColor: '#2ce8f5' },
  { id: 'astro_coder', name: 'Phi Hành Gia Coder', role: 'Du Hành Vũ Trụ', roleEn: 'Space Coder', icon: '🚀', badgeColor: '#fca3ca' },
  { id: 'fox_clever', name: 'Cáo Thông Thái', role: 'Tư Duy Nhạy Bén', roleEn: 'Clever Thinker', icon: '🦊', badgeColor: '#f77622' },
  { id: 'owl_scholar', name: 'Cú Trí Tuệ', role: 'Học Giả Uyên Bác', roleEn: 'Wise Scholar', icon: '🦉', badgeColor: '#eb564b' },
];

export function getAvatarRole(avatar: AvatarOption, lang: 'vi' | 'en' = 'vi'): string {
  return lang === 'en' && avatar.roleEn ? avatar.roleEn : avatar.role;
}

const MASCOT_ALIASES: Record<string, string> = {
  tinbot: 'tin_bot',
  cat: 'cat_explorer',
  wizard: 'wizard_algo',
  astro: 'astro_coder',
  fox: 'fox_clever',
  owl: 'owl_scholar',
};

export function resolveMascotId(id: string): string {
  const mapped = MASCOT_ALIASES[id] || id;
  return AVATAR_OPTIONS.some((a) => a.id === mapped) ? mapped : 'tin_bot';
}

const STORAGE_ACCOUNTS_KEY = 'easytin_accounts_v1';
const STORAGE_ACTIVE_USER_KEY = 'easytin_active_user_id_v1';
const memoryStorage = new Map<string, string>();

const storageOp = (op: 'get' | 'set' | 'rm', key: string, val?: string): string | null => {
  try {
    if (typeof localStorage !== 'undefined') {
      if (op === 'get') return localStorage.getItem(key);
      if (op === 'set' && val !== undefined) localStorage.setItem(key, val);
      if (op === 'rm') localStorage.removeItem(key);
      return null;
    }
  } catch {}
  if (op === 'get') return memoryStorage.get(key) || null;
  if (op === 'set' && val !== undefined) memoryStorage.set(key, val);
  if (op === 'rm') memoryStorage.delete(key);
  return null;
};

export function hashPassword(password: string): string {
  try {
    return 'et_h$' + btoa(encodeURIComponent('easytin_salt_v1_' + password.trim()));
  } catch {
    return 'et_h$' + password.trim();
  }
}

export function getRankTitle(
  xp: number,
  grade: Grade,
  subjectId: SubjectId = 'informatics',
  lang: 'vi' | 'en' = 'vi'
): string {
  const isElem = grade <= 5;
  const isMid = grade >= 6 && grade <= 9;
  if (lang === 'en') {
    if (subjectId === 'intl-informatics') {
      if (xp < 300) return isElem ? 'IC3 Spark Starter' : 'IC3 GS6 Candidate';
      if (xp < 1000) return isElem ? 'IC3 Spark Explorer' : 'IC3 GS6 Practitioner';
      if (xp < 2500) return isElem ? 'IC3 Spark Achiever' : 'IC3 GS6 Specialist';
      return isElem ? 'IC3 Spark Champion' : 'IC3 GS6 Master';
    }
    if (subjectId === 'math') {
      if (xp < 300) return isElem ? 'Math Sprout' : 'Problem Starter';
      if (xp < 1000) return isElem ? 'Number Explorer' : 'Algebra Seeker';
      if (xp < 2500) return isElem ? 'Geometry Knight' : isMid ? 'Equation Master' : 'Calculus Engineer';
      if (xp < 5000) return isElem ? 'Speed Calculator' : isMid ? 'Proof Specialist' : 'Coordinate Master';
      return isElem ? 'Junior Math Scholar' : 'Math Ambassador';
    }
    if (xp < 300) return isElem ? 'Tech Sprout' : 'Digital Starter';
    if (xp < 1000) return isElem ? 'Junior Explorer' : 'Data Scout';
    if (xp < 2500) return isElem ? 'Digital Knight' : isMid ? 'Code Warrior' : 'Algorithm Engineer';
    if (xp < 5000) return isElem ? 'Bug Hunter' : isMid ? 'Algorithm Expert' : 'Systems Architect';
    return isElem ? 'Informatics Champion' : 'Digital Ambassador';
  }
  if (subjectId === 'intl-informatics') {
    if (xp < 300) return isElem ? 'Khởi đầu IC3 Spark' : 'Khởi đầu IC3 GS6';
    if (xp < 1000) return isElem ? 'Công dân Số IC3 Spark' : 'Thực hành IC3 GS6';
    if (xp < 2500) return isElem ? 'Chinh phục IC3 Spark' : 'Chuyên viên IC3 GS6';
    return isElem ? 'Quán quân IC3 Spark' : 'Bậc thầy IC3 GS6';
  }
  if (subjectId === 'math') {
    if (xp < 300) return isElem ? 'Mầm non Toán học' : 'Khởi đầu Tư duy';
    if (xp < 1000) return isElem ? 'Thám hiểm Con số' : 'Chinh phục Đại số';
    if (xp < 2500) return isElem ? 'Chiến sĩ Hình học' : isMid ? 'Cao thủ Phương trình' : 'Kỹ sư Giải tích';
    if (xp < 5000) return isElem ? 'Thần đồng Tính nhanh' : isMid ? 'Chuyên gia Chứng minh' : 'Bậc thầy Tọa độ';
    return isElem ? 'Trạng nguyên Toán nhí' : 'Đại sứ Tri thức Toán';
  }
  if (xp < 300) return isElem ? 'Mầm non Công nghệ' : 'Tập sự Khởi đầu';
  if (xp < 1000) return isElem ? 'Nhà Thám hiểm Nhí' : 'Trinh sát Dữ liệu';
  if (xp < 2500) return isElem ? 'Chiến sĩ Số hóa' : isMid ? 'Chiến binh Mã nguồn' : 'Kỹ sư Thuật toán';
  if (xp < 5000) return isElem ? 'Thợ săn Lỗi Code' : isMid ? 'Chuyên gia Thuật toán' : 'Kiến trúc sư Hệ thống';
  return isElem ? 'Đại hiệp Tin học' : 'Đại sứ Tri thức Số';
}

export const DEFAULT_ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admin123',
  fullName: 'Quản trị viên EasyLearn',
} as const;

export class AccountManager {
  static isAdmin(account?: UserAccount | null): boolean {
    return account?.role === 'admin';
  }

  static ensureDefaultAdmin(): UserAccount {
    const accounts = this.getAccounts();
    const existing = accounts.find((a) => a.username.toLowerCase() === DEFAULT_ADMIN_CREDENTIALS.username);
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        this.saveAccounts(accounts);
      }
      return existing;
    }

    const now = new Date().toISOString();
    const avatarId = resolveMascotId('owl_scholar');
    const avatarChoice = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
    const initialProgress = createDefaultProgress(8);
    initialProgress.nickname = DEFAULT_ADMIN_CREDENTIALS.fullName;
    initialProgress.avatar = { base: avatarId, hat: 'explorer_cap', color: avatarChoice.badgeColor };

    const adminAccount: UserAccount = {
      id: 'usr_admin_root',
      username: DEFAULT_ADMIN_CREDENTIALS.username,
      passwordHash: hashPassword(DEFAULT_ADMIN_CREDENTIALS.password),
      role: 'admin',
      fullName: DEFAULT_ADMIN_CREDENTIALS.fullName,
      grade: 8,
      schoolName: 'EasyLearn System',
      className: 'Administrator',
      avatarId,
      createdAt: now,
      lastLoginAt: now,
      progress: initialProgress,
    };

    accounts.unshift(adminAccount);
    this.saveAccounts(accounts);
    return adminAccount;
  }

  static clearAll(): void {
    storageOp('rm', STORAGE_ACCOUNTS_KEY);
    storageOp('rm', STORAGE_ACTIVE_USER_KEY);
  }

  static getAccounts(): UserAccount[] {
    try {
      const data = storageOp('get', STORAGE_ACCOUNTS_KEY);
      if (!data) return [];
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? (parsed as UserAccount[]) : [];
    } catch {
      return [];
    }
  }

  static saveAccounts(accounts: UserAccount[]): void {
    storageOp('set', STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  static getActiveAccountId(): string | null {
    return storageOp('get', STORAGE_ACTIVE_USER_KEY);
  }

  static setActiveAccountId(id: string | null): void {
    if (id) storageOp('set', STORAGE_ACTIVE_USER_KEY, id);
    else storageOp('rm', STORAGE_ACTIVE_USER_KEY);
  }

  static getActiveAccount(): UserAccount | null {
    const activeId = this.getActiveAccountId();
    return activeId ? this.getAccounts().find((a) => a.id === activeId) || null : null;
  }

  static createAccount(params: {
    username: string;
    password: string;
    fullName: string;
    grade: Grade;
    schoolName?: string;
    className?: string;
    avatarId?: string;
  }): { success: boolean; account?: UserAccount; error?: string } {
    const username = params.username.trim();
    const fullName = params.fullName.trim();
    const password = params.password.trim();

    if (fullName.length < 2) return { success: false, error: 'Họ và tên người học phải có ít nhất 2 ký tự.' };
    if (username.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(username)) {
      return { success: false, error: 'Tên đăng nhập từ 3 ký tự, chỉ gồm chữ không dấu, số, gạch dưới hoặc gạch ngang.' };
    }
    if (password.length < 4) return { success: false, error: 'Mật khẩu phải có ít nhất 4 ký tự.' };
    if (!params.grade || params.grade < 1 || params.grade > 12) {
      return { success: false, error: 'Vui lòng chọn khối lớp hợp lệ từ Lớp 1 đến Lớp 12.' };
    }

    const accounts = this.getAccounts();
    if (accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      return { success: false, error: `Tên đăng nhập "${username}" đã tồn tại trên máy này.` };
    }

    const now = new Date().toISOString();
    const avatarId = resolveMascotId(params.avatarId || 'tin_bot');
    const avatarChoice = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
    const initialProgress = createDefaultProgress(params.grade);
    initialProgress.nickname = fullName;
    initialProgress.avatar = { base: avatarId, hat: 'explorer_cap', color: avatarChoice.badgeColor };

    const newAccount: UserAccount = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      username,
      passwordHash: hashPassword(password),
      role: 'student',
      fullName,
      grade: params.grade,
      schoolName: params.schoolName?.trim() || undefined,
      className: params.className?.trim() || undefined,
      avatarId,
      createdAt: now,
      lastLoginAt: now,
      progress: initialProgress,
    };

    accounts.push(newAccount);
    this.saveAccounts(accounts);
    this.setActiveAccountId(newAccount.id);
    return { success: true, account: newAccount };
  }

  static login(username: string, password: string): { success: boolean; account?: UserAccount; error?: string } {
    const cleanU = username.trim().toLowerCase();
    const cleanP = password.trim();
    if (!cleanU || !cleanP) return { success: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };

    const accounts = this.getAccounts();
    const account = accounts.find((a) => a.username.toLowerCase() === cleanU);
    if (!account) return { success: false, error: `Không tìm thấy tài khoản "${username}".` };
    if (account.passwordHash !== hashPassword(cleanP)) {
      return { success: false, error: 'Mật khẩu không chính xác. Vui lòng thử lại.' };
    }

    account.lastLoginAt = new Date().toISOString();
    this.saveAccounts(accounts);
    this.setActiveAccountId(account.id);
    return { success: true, account };
  }

  static logout(): void {
    this.setActiveAccountId(null);
  }

  static updateAccountProgress(accountId: string, progress: UserProgressState): void {
    const accounts = this.getAccounts();
    const idx = accounts.findIndex((a) => a.id === accountId);
    if (idx !== -1) {
      accounts[idx].progress = progress;
      accounts[idx].grade = progress.selectedGrade;
      this.saveAccounts(accounts);
    }
  }

  static updateProfile(
    accountId: string,
    updates: { fullName?: string; grade?: Grade; schoolName?: string; className?: string; avatarId?: string; newPassword?: string }
  ): { success: boolean; account?: UserAccount; error?: string } {
    const accounts = this.getAccounts();
    const account = accounts.find((a) => a.id === accountId);
    if (!account) return { success: false, error: 'Không tìm thấy tài khoản.' };

    if (updates.fullName !== undefined) {
      const cleanName = updates.fullName.trim();
      if (cleanName.length < 2) return { success: false, error: 'Họ và tên phải có ít nhất 2 ký tự.' };
      account.fullName = cleanName;
      account.progress.nickname = cleanName;
    }
    if (updates.grade !== undefined) {
      account.grade = updates.grade;
      account.progress.selectedGrade = updates.grade;
    }
    if (updates.schoolName !== undefined) account.schoolName = updates.schoolName.trim() || undefined;
    if (updates.className !== undefined) account.className = updates.className.trim() || undefined;
    if (updates.avatarId !== undefined) {
      const resolved = resolveMascotId(updates.avatarId);
      account.avatarId = resolved;
      const choice = AVATAR_OPTIONS.find((a) => a.id === resolved);
      if (choice) {
        account.progress.avatar.base = resolved;
        account.progress.avatar.color = choice.badgeColor;
      }
    }
    if (updates.newPassword) {
      const cleanPass = updates.newPassword.trim();
      if (cleanPass.length < 4) return { success: false, error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' };
      account.passwordHash = hashPassword(cleanPass);
    }

    this.saveAccounts(accounts);
    return { success: true, account };
  }

  static setAccountRole(accountId: string, role: AccountRole): { success: boolean; account?: UserAccount; error?: string } {
    const accounts = this.getAccounts();
    const account = accounts.find((a) => a.id === accountId);
    if (!account) return { success: false, error: 'Không tìm thấy tài khoản.' };
    if (account.username.toLowerCase() === DEFAULT_ADMIN_CREDENTIALS.username && role !== 'admin') {
      return { success: false, error: 'Không thể hạ quyền tài khoản Admin gốc.' };
    }
    account.role = role;
    this.saveAccounts(accounts);
    return { success: true, account };
  }

  static deleteAccount(accountId: string): void {
    const target = this.getAccounts().find((a) => a.id === accountId);
    if (target?.username.toLowerCase() === DEFAULT_ADMIN_CREDENTIALS.username) {
      return; // Bảo vệ tài khoản Admin gốc
    }
    this.saveAccounts(this.getAccounts().filter((a) => a.id !== accountId));
    if (this.getActiveAccountId() === accountId) this.setActiveAccountId(null);
  }
}
