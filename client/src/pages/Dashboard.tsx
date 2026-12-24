import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/client';
import { DUC_FACULTIES } from '../constants/academicStructure';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import {
  BookOpen,
  Layers,
  CheckCircle,
  Repeat,
  AlertCircle,
  Scan,
  Users,
  BarChart3,
  ArrowRight,
  UserCheck,
  Search,
  Tag,
  Calendar,
  MapPin,
  X,
  ExternalLink,
  Sparkles,
  XCircle,
  Clock,
  Send,
  ChevronDown,
  Check,
  RotateCw,
  Heart,
  ArrowUp,
} from 'lucide-react';

// Faculty Filter Categories
const FACULTY_FILTERS = [
  { code: 'ALL', labelKhmer: 'សៀវភៅទាំងអស់', icon: '📚' },
  { code: 'GEN_CULTURE', labelKhmer: 'វប្បធម៌ទូទៅ & ប្រវត្តិសាស្ត្រ', icon: '🏛️' },
  { code: 'FDI', labelKhmer: 'ឧស្សាហកម្មឌីជីថល', icon: '💻' },
  { code: 'FLP', labelKhmer: 'នីតិសាស្ត្រ & នយោបាយ', icon: '⚖️' },
  { code: 'FDES', labelKhmer: 'សេដ្ឋកិច្ចឌីជីថល', icon: '📈' },
  { code: 'FARD', labelKhmer: 'កសិកម្ម & ជនបទ', icon: '🌾' },
  { code: 'FEA', labelKhmer: 'វិស្វកម្ម & ស្ថាបត្យកម្ម', icon: '⚙️' },
  { code: 'FOE', labelKhmer: 'ភាសាអង់គ្លេស', icon: '🇬🇧' },
];

// Reusable Book Cover Component with 3D Effect & Fallback
export const BookCoverCard: React.FC<{
  book: any;
  className?: string;
}> = ({ book, className = 'h-48' }) => {
  const [imgError, setImgError] = useState(false);

  // If coverImageUrl exists and has not failed to load
  if (book?.coverImageUrl && !imgError) {
    let src = book.coverImageUrl;
    // If it's a relative /api path and we have a backend origin configured, prepend it
    if (src.startsWith('/api')) {
      const apiBase = import.meta.env.VITE_API_URL || '';
      if (apiBase) {
        const origin = apiBase.replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');
        src = `${origin}${src}`;
      }
    }

    return (
      <div className={`relative overflow-hidden rounded-xl shadow-md border border-slate-200/80 bg-slate-100 group ${className}`}>
        <img
          src={src}
          alt={book.titleKhmer || 'Book Cover'}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={() => setImgError(true)}
        />
        {/* Book spine glossy reflection */}
        <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/30 via-white/10 to-transparent pointer-events-none" />
      </div>
    );
  }

  // Fallback: Authentic Academic DUC Cover (shown when no image OR when image fails to load)
  return (
    <div
      className={`relative overflow-hidden rounded-xl shadow-md border border-slate-200/80 bg-gradient-to-br from-duc-navy via-duc-blue to-slate-900 text-white p-3 flex flex-col justify-between ${className}`}
    >
      <div className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/40 via-white/10 to-transparent pointer-events-none" />
      
      <div className="pl-2">
        <div className="flex items-center gap-1.5 opacity-90">
          <img src="/logo.png" alt="DUC" className="w-5 h-5 object-contain" />
          <span className="text-[9px] font-bold tracking-wider text-duc-gold uppercase">DUC Library</span>
        </div>
        <div className="text-[10px] font-semibold text-duc-gold/90 mt-1.5 line-clamp-1">
          {book?.category?.nameKhmer || 'សៀវភៅបណ្ណាល័យ'}
        </div>
      </div>

      <div className="pl-2 my-auto py-2">
        <h4 className="font-extrabold text-xs sm:text-sm text-white line-clamp-3 leading-snug drop-shadow-sm">
          {book?.titleKhmer}
        </h4>
        {book?.titleEnglish && book?.titleEnglish !== book?.titleKhmer && (
          <p className="text-[10px] text-slate-300 italic line-clamp-1 mt-0.5">
            {book.titleEnglish}
          </p>
        )}
      </div>

      <div className="pl-2 border-t border-white/10 pt-1.5 flex items-center justify-between text-[10px] text-slate-300">
        <span className="truncate max-w-[100px]">
          {Array.isArray(book?.authors) ? book.authors[0] : book?.authors || 'DUC Faculty'}
        </span>
        <span className="font-mono text-duc-gold text-[9px]">{book?.publicationYear || '2024'}</span>
      </div>
    </div>
  );
};

export const Dashboard: React.FC<{ onOpenLoginModal: () => void }> = ({ onOpenLoginModal }) => {
  const { t, language } = useLanguage();
  const { isStaff } = useAuth();
  const navigate = useNavigate();

  // Metrics with instant local cache (0ms display)
  const [loading, setLoading] = useState(false);
  const [inventory, setInventory] = useState<any>(() => {
    try {
      const c = localStorage.getItem('duc_inv_cache');
      return c ? JSON.parse(c) : null;
    } catch {
      return null;
    }
  });
  const [circulation, setCirculation] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);

  // Book Showcase State with Instant Local Cache (0ms load)
  const [books, setBooks] = useState<any[]>(() => {
    try {
      const c = localStorage.getItem('duc_featured_books_cache');
      return c ? JSON.parse(c) : [];
    } catch {
      return [];
    }
  });
  const [loadingBooks, setLoadingBooks] = useState<boolean>(() => {
    try {
      const c = localStorage.getItem('duc_featured_books_cache');
      return !(c && JSON.parse(c).length > 0);
    } catch {
      return true;
    }
  });
  const [selectedFaculty, setSelectedFaculty] = useState('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Admin-favorited books (shared across all users via SystemSetting)
  const [favoriteBookIds, setFavoriteBookIds] = useState<string[]>(() => {
    try {
      const c = localStorage.getItem('duc_favorite_books_cache');
      return c ? JSON.parse(c) : [];
    } catch {
      return [];
    }
  });

  // Book Detail Preview Modal
  const [previewBook, setPreviewBook] = useState<any | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Filter available departments dynamically based on chosen faculty
  const availableDepartments = useMemo(() => {
    if (selectedFaculty === 'ALL') {
      return DUC_FACULTIES.flatMap((f) => f.departments);
    }
    const faculty = DUC_FACULTIES.find((f) => f.code === selectedFaculty);
    return faculty ? faculty.departments : [];
  }, [selectedFaculty]);

  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false);
  const deptDropdownRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const marqueePausedRef = useRef(false);
  const marqueeResumeTimerRef = useRef<number | null>(null);

  const selectedDepartmentLabel = useMemo(() => {
    if (selectedDepartment === 'ALL') {
      return `-- 📚 គ្រប់ដេប៉ាតឺម៉ង់ទាំងអស់ (${availableDepartments.length}) --`;
    }
    const dept = availableDepartments.find((d) => d.code === selectedDepartment);
    return dept ? `↳ ${dept.nameKhmer}` : '-- 📚 គ្រប់ដេប៉ាតឺម៉ង់ --';
  }, [selectedDepartment, availableDepartments]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (deptDropdownRef.current && !deptDropdownRef.current.contains(e.target as Node)) {
        setIsDeptDropdownOpen(false);
      }
    };
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 360);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleSelectFaculty = (code: string) => {
    setSelectedFaculty(code);
    setSelectedDepartment('ALL');
  };

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        const [invRes, circRes, analyticsRes] = await Promise.all([
          api.get('/reports/inventory').catch(() => ({ data: { data: null } })),
          isStaff ? api.get('/reports/circulation').catch(() => ({ data: { data: null } })) : Promise.resolve({ data: { data: null } }),
          isStaff ? api.get('/reports/analytics').catch(() => ({ data: { data: null } })) : Promise.resolve({ data: { data: null } }),
        ]);
        if (isMounted) {
          if (invRes.data?.data) {
            setInventory(invRes.data.data);
            try { localStorage.setItem('duc_inv_cache', JSON.stringify(invRes.data.data)); } catch {}
          }
          setCirculation(circRes.data?.data);
          setAnalytics(analyticsRes.data?.data);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [isStaff]);

  // Fetch Books for Showcase (SWR - Stale While Revalidate)
  useEffect(() => {
    let isMounted = true;
    const fetchBooks = async () => {
      try {
        if (books.length === 0) {
          setLoadingBooks(true);
        }
        const res = await api.get('/books', {
          params: { limit: 100, sortBy: 'createdAt', sortOrder: 'desc' },
        });
        const items = Array.isArray(res.data?.data)
          ? res.data.data
          : (res.data?.data?.items || []);
        if (isMounted && items.length > 0) {
          setBooks(items);
          try {
            localStorage.setItem('duc_featured_books_cache', JSON.stringify(items));
          } catch {}
        }

        const favRes = await api.get('/settings/favorites').catch(() => null);
        const favIds = favRes?.data?.data?.favoriteBookIds;
        if (isMounted && Array.isArray(favIds)) {
          setFavoriteBookIds(favIds);
          try {
            localStorage.setItem('duc_favorite_books_cache', JSON.stringify(favIds));
          } catch {}
        }
      } catch (err) {
        console.error('Failed to load books for showcase', err);
      } finally {
        if (isMounted) setLoadingBooks(false);
      }
    };
    fetchBooks();
    return () => { isMounted = false; };
  }, []);

  // Admin-only toggle favorite heart on a book
  const handleToggleFavorite = async (bookId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isStaff) return;

    const wasFav = favoriteBookIds.includes(bookId);
    const optimistic = wasFav
      ? favoriteBookIds.filter((id) => id !== bookId)
      : [bookId, ...favoriteBookIds];

    setFavoriteBookIds(optimistic);
    try {
      localStorage.setItem('duc_favorite_books_cache', JSON.stringify(optimistic));
    } catch {}

    try {
      const res = await api.post(`/settings/favorites/${bookId}`);
      const serverIds = res.data?.data?.favoriteBookIds;
      if (Array.isArray(serverIds)) {
        setFavoriteBookIds(serverIds);
        try {
          localStorage.setItem('duc_favorite_books_cache', JSON.stringify(serverIds));
        } catch {}
      }
    } catch (err) {
      console.error('Failed to toggle favorite book:', err);
    }
  };

  // Spotlight books for Right-to-Left Marquee (Admin favorites first, fallback to latest books)
  const spotlightBooks = useMemo(() => {
    if (books.length === 0) return [];
    const favSet = new Set(favoriteBookIds);
    const favBooks = books.filter((b) => favSet.has(b.id));
    if (favBooks.length > 0) {
      return favBooks;
    }
    return books.slice(0, 10);
  }, [books, favoriteBookIds]);

  // Repeat items cleanly (x3) so both auto-scroll and manual left/right swipe loop infinitely
  const spotlightTrackItems = useMemo(() => {
    if (spotlightBooks.length === 0) return [];
    const base: any[] = [];
    while (base.length < 8) {
      base.push(...spotlightBooks);
    }
    return [...base, ...base, ...base];
  }, [spotlightBooks]);

  // Keep scroll position inside the middle segment for seamless infinite manual swipe & auto-scroll
  const handleMarqueeScroll = () => {
    const el = marqueeRef.current;
    if (!el) return;
    const segmentWidth = el.scrollWidth / 3;
    if (segmentWidth <= 0) return;

    if (el.scrollLeft >= segmentWidth * 2) {
      el.scrollLeft -= segmentWidth;
    } else if (el.scrollLeft <= 10) {
      el.scrollLeft += segmentWidth;
    }
  };

  // Smooth slow auto-scroll (Right-to-Left) that also supports infinite touch-swipe & hover pause
  useEffect(() => {
    if (spotlightTrackItems.length === 0) return;
    const elInit = marqueeRef.current;
    if (elInit) {
      const seg = elInit.scrollWidth / 3;
      if (seg > 0 && elInit.scrollLeft < seg) {
        elInit.scrollLeft = seg;
      }
    }

    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;

    const step = (now: number) => {
      const dt = Math.min(now - lastTime, 64);
      lastTime = now;

      const el = marqueeRef.current;
      if (el && !marqueePausedRef.current) {
        const segmentWidth = el.scrollWidth / 3;
        if (segmentWidth > 0) {
          carry += dt * 0.04; // ~40px/s smooth pace; accumulate sub-pixels so mobile integer scrollLeft always advances
          if (carry >= 1) {
            const px = Math.floor(carry);
            carry -= px;
            el.scrollLeft += px;
            if (el.scrollLeft >= segmentWidth * 2) {
              el.scrollLeft -= segmentWidth;
            }
          }
        }
      } else {
        carry = 0;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      if (marqueeResumeTimerRef.current) {
        window.clearTimeout(marqueeResumeTimerRef.current);
      }
    };
  }, [spotlightTrackItems.length]);

  // Helper to hide "Unknown" / "មិនស្គាល់" placeholder authors
  const getCleanAuthor = (book: any): string | null => {
    const raw = Array.isArray(book.authors) ? book.authors[0] : book.authors;
    const text = String(raw || '').trim();
    if (!text) return null;
    const lower = text.toLowerCase();
    if (lower.includes('មិនស្គាល់') || lower === 'unknown' || lower === 'n/a') {
      return null;
    }
    return text;
  };

  // Filter books based on selected faculty, department and search query
  const filteredBooks = books.filter((b) => {
    const catCode = b.category?.code || '';

    // Faculty filter
    if (selectedFaculty !== 'ALL') {
      if (selectedFaculty === 'GEN_CULTURE') {
        if (!catCode.startsWith('CUL_') && !catCode.startsWith('GEN_CULTURE')) {
          return false;
        }
      } else if (!catCode.startsWith(selectedFaculty)) {
        return false;
      }
    }

    // Department filter
    if (selectedDepartment !== 'ALL') {
      if (catCode !== selectedDepartment) {
        return false;
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchKhmer = b.titleKhmer?.toLowerCase().includes(q);
      const matchEnglish = b.titleEnglish?.toLowerCase().includes(q);
      const matchAuthors = Array.isArray(b.authors)
        ? b.authors.some((a: string) => a.toLowerCase().includes(q))
        : String(b.authors || '').toLowerCase().includes(q);
      const matchIsbn = b.isbn13?.includes(q) || b.isbn10?.includes(q);
      const matchDept = b.category?.nameKhmer?.toLowerCase().includes(q) || b.category?.nameEnglish?.toLowerCase().includes(q);
      if (!matchKhmer && !matchEnglish && !matchAuthors && !matchIsbn && !matchDept) {
        return false;
      }
    }

    return true;
  });

  // Open Preview Modal
  const handleOpenPreview = async (bookId: string) => {
    try {
      setPreviewLoading(true);
      const res = await api.get(`/books/${bookId}`);
      setPreviewBook(res.data?.data);
    } catch (err) {
      console.error('Failed to load book preview', err);
    } finally {
      setPreviewLoading(false);
    }
  };

  // One-Click Borrow Action
  const handleBorrowRequest = (book: any) => {
    const bookTitle = book.titleKhmer || book.titleEnglish || 'សៀវភៅ';
    navigate(`/checkin?book=${encodeURIComponent(bookTitle)}`);
  };

  return (
    <div className="space-y-3 sm:space-y-5 pb-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-duc-blue via-duc-accent to-duc-navy rounded-2xl sm:rounded-3xl p-3 sm:p-5 lg:p-6 text-white shadow-xl border border-duc-gold/35 flex items-center justify-center md:justify-between gap-4 animate-fadeInDown">
        {/* Luxury Ambient Shine Sweep */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-duc-gold/15 to-transparent animate-shine-sweep" />
        <div className="w-full md:w-auto md:max-w-2xl text-center md:text-left relative z-10">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight leading-snug drop-shadow-sm">
            {isStaff
              ? t.systemTitle
              : language === 'km'
              ? 'បណ្ណាល័យសាកលវិទ្យាល័យ'
              : 'UNIVERSITY LIBRARY'}
          </h1>
        </div>

        {/* University Official Crest */}
        <div className="hidden md:flex flex-col items-center justify-center p-3.5 bg-gradient-to-br from-duc-gold/25 via-white/10 to-duc-navy/50 rounded-2xl border border-duc-gold/45 backdrop-blur-md shadow-[0_0_22px_rgba(197,168,128,0.3)] shrink-0 text-center transition-all duration-300 hover:scale-105">
          <img
            src="/logo.png"
            alt="Digital University of Cambodia Official Crest"
            className="w-16 h-16 lg:w-20 lg:h-20 object-contain animate-pulseGlow"
          />
        </div>
      </div>

      {/* KPI Cards (Live Database Metrics for Staff) */}
      {isStaff && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4 animate-fadeInUp">
          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300 cursor-default">
            <div className="flex items-center justify-between text-slate-500 mb-1.5 sm:mb-2">
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">{t.statsTotalTitles}</span>
              <BookOpen className="w-4 h-4 text-duc-blue shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {inventory?.totalBooks ?? '—'}
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300 cursor-default">
            <div className="flex items-center justify-between text-slate-500 mb-1.5 sm:mb-2">
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">{t.statsTotalCopies}</span>
              <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {inventory?.totalCopies ?? '—'}
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300 cursor-default">
            <div className="flex items-center justify-between text-slate-500 mb-1.5 sm:mb-2">
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">{t.statsAvailableCopies}</span>
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-600">
              {inventory?.copiesByStatus?.available ?? '—'}
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300 cursor-default">
            <div className="flex items-center justify-between text-slate-500 mb-1.5 sm:mb-2">
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">{t.statsActiveLoans}</span>
              <Repeat className="w-4 h-4 text-blue-600 shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-blue-600">
              {circulation?.summary?.totalActiveLoans ?? '—'}
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300 cursor-default col-span-2 sm:col-span-1 lg:col-span-1">
            <div className="flex items-center justify-between text-slate-500 mb-1.5 sm:mb-2">
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">{t.statsOverdueLoans}</span>
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-red-600">
              {circulation?.summary?.overdueLoans ?? '—'}
            </div>
          </div>
        </div>
      )}



      {/* 📊 QUICK LIBRARY ANALYTICS & VISUAL INSIGHTS (STAFF ONLY) */}
      {isStaff && analytics && (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-sm space-y-4 animate-fadeInUp">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-blue-50 text-duc-blue">
                  <BarChart3 className="w-5 h-5 text-duc-blue" />
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                  ក្រាហ្វិកសង្ខេបទិន្នន័យបណ្ណាល័យ (Quick Library Analytics)
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                ទិដ្ឋភាពទូទៅនៃកាតាឡុកសៀវភៅតាមមហាវិទ្យាល័យ និងអត្រាសៀវភៅទំនេរដែលអាចខ្ចីបាន
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              <Link
                to="/reports"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-duc-blue/10 hover:bg-duc-blue hover:text-white text-duc-blue text-xs font-bold rounded-xl transition shadow-2xs cursor-pointer"
              >
                <span>📊 មើលក្រាហ្វិកវិភាគលម្អិត</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
            {/* Faculty Distribution Mini Bar Chart */}
            <div className="lg:col-span-7 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-duc-blue" />
                  <span>សៀវភៅតាមមហាវិទ្យាល័យ (Books by Faculty)</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium">សរុប {analytics.kpis?.totalBooks || 0} ចំណងជើង</span>
              </div>

              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.facultyBreakdown || []} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis dataKey="short" type="category" tick={{ fontSize: 10, fontWeight: 'bold', fill: '#334155' }} width={55} />
                    <RechartsTooltip
                      content={({ active, payload }: any) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-2 rounded-lg text-xs shadow-lg">
                              <p className="font-bold text-duc-gold">{item.name}</p>
                              <p className="text-slate-200">ចំនួន: <span className="font-bold text-white">{item.count} ចំណងជើង</span></p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                      {(analytics.facultyBreakdown || []).map((entry: any, index: number) => (
                        <Cell key={`dash-cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Copies Availability Mini Donut */}
            <div className="lg:col-span-5 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>ភាពទំនេរនៃក្បាលសៀវភៅ (Copy Status)</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                  អាចខ្ចីបាន {analytics.kpis?.availableRate || 100}%
                </span>
              </div>

              <div className="relative h-44 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={(analytics.copyStatusBreakdown || []).filter((c: any) => c.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={68}
                      paddingAngle={4}
                    >
                      {(analytics.copyStatusBreakdown || []).filter((c: any) => c.value > 0).map((entry: any, index: number) => (
                        <Cell key={`dash-status-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-lg font-black text-slate-800">{analytics.kpis?.totalCopies || 0}</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase">ក្បាលសរុប</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-200/60">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>អាចខ្ចីបាន:</span>
                  </span>
                  <span className="font-bold font-mono text-emerald-700">{analytics.kpis?.availableCopies ?? 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    <span>កំពុងខ្ចី:</span>
                  </span>
                  <span className="font-bold font-mono text-blue-700">{analytics.kpis?.activeLoans ?? 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✨ RIGHT-TO-LEFT ANIMATED SPOTLIGHT MARQUEE (FAVORITE / RECOMMENDED BOOKS) */}
      {spotlightBooks.length > 0 && (
        <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-duc-navy via-duc-blue to-[#081529] p-3.5 sm:p-5 border border-duc-gold/40 shadow-[0_10px_35px_rgba(11,25,44,0.35)] overflow-hidden relative">
          {/* Ambient Golden & Royal Glow Orbs */}
          <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-duc-gold/25 blur-2xl animate-orb-pulse" />
          <div className="pointer-events-none absolute -bottom-12 -right-10 w-44 h-44 rounded-full bg-sky-400/20 blur-2xl animate-orb-pulse" />

          <div className="flex items-center justify-between gap-2 mb-3 px-1 relative z-10">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-rose-500/25 border border-rose-400/50 flex items-center justify-center shadow-sm">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 animate-heart-pop" />
              </span>
              <span className="text-xs sm:text-sm font-extrabold tracking-tight bg-gradient-to-r from-white via-amber-200 to-white bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer-text">
                {favoriteBookIds.length > 0
                  ? 'សៀវភៅពេញនិយម & ណែនាំដោយបណ្ណាល័យ (Admin Picks)'
                  : 'សៀវភៅថ្មីៗប្រចាំបណ្ណាល័យ (New Arrivals)'}
              </span>
            </div>
            <span className="text-[10px] sm:text-xs font-semibold text-duc-gold/90 hidden sm:inline">
              អូសឆ្វេង-ស្តាំ ឬចុចមើលលម្អិត ✨
            </span>
          </div>

          <div
            ref={marqueeRef}
            onScroll={handleMarqueeScroll}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                marqueePausedRef.current = true;
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') {
                marqueePausedRef.current = false;
              }
            }}
            onTouchStart={() => {
              if (marqueeResumeTimerRef.current) {
                window.clearTimeout(marqueeResumeTimerRef.current);
              }
              marqueePausedRef.current = true;
            }}
            onTouchEnd={() => {
              marqueeResumeTimerRef.current = window.setTimeout(() => {
                marqueePausedRef.current = false;
              }, 1200);
            }}
            onTouchCancel={() => {
              marqueePausedRef.current = false;
            }}
            className="overflow-x-auto scrollbar-none relative"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 3.5%, black 96.5%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, black 3.5%, black 96.5%, transparent 100%)',
            }}
          >
            <div className="flex w-max gap-3 sm:gap-4 py-2">
              {spotlightTrackItems.map((book, idx) => {
                const isFav = favoriteBookIds.includes(book.id);
                const isAvail = (book.availability?.availableCopies ?? 0) > 0;
                const floatClass = idx % 2 === 0 ? 'animate-float-even' : 'animate-float-odd';
                return (
                  <div
                    key={`${book.id}-${idx}`}
                    onClick={() => handleOpenPreview(book.id)}
                    className={`w-40 sm:w-48 shrink-0 bg-white/95 hover:bg-white rounded-xl p-2 shadow-lg hover:shadow-[0_10px_25px_rgba(197,168,128,0.4)] hover:-translate-y-1.5 transition-all duration-300 cursor-pointer border border-white/50 hover:border-duc-gold group flex flex-col justify-between relative overflow-hidden ${floatClass}`}
                  >
                    <div className="relative mb-2 overflow-hidden rounded-lg">
                      <BookCoverCard book={book} className="h-28 sm:h-32 w-full transition-transform duration-500 group-hover:scale-105" />
                      {/* Subtle Glass Shine Sweep */}
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shine-sweep" />
                      {isFav && (
                        <span className="absolute top-1.5 left-1.5 bg-rose-600/95 text-white p-1 rounded-full shadow-md">
                          <Heart className="w-3 h-3 fill-white" />
                        </span>
                      )}
                      <span
                        className={`absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow ${
                          isAvail ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {isAvail ? `សល់ ${book.availability?.availableCopies}` : 'អស់'}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-[11px] sm:text-xs line-clamp-1 group-hover:text-duc-blue transition">
                        {book.titleKhmer}
                      </h4>
                      <p className="text-[10px] text-slate-500 line-clamp-1">
                        {getCleanAuthor(book) || book.category?.nameKhmer || book.category?.code || ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🌟 FEATURED BOOKS & VISUAL SHOWCASE (FOR USERS & STUDENTS) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-2 sm:p-5 lg:p-6 shadow-sm space-y-3.5 sm:space-y-5">
        {/* Showcase Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 border-b border-slate-100 pb-3.5 sm:pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 sm:p-2 rounded-xl bg-duc-blue/10 text-duc-blue shrink-0">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-duc-gold" />
              </span>
              <h2 className="text-base sm:text-xl font-extrabold text-slate-800 tracking-tight leading-snug">
                សៀវភៅលេចធ្លោ & ឯកសារសិក្សាថ្មីៗ <span className="hidden sm:inline text-slate-400 font-semibold text-sm">(Featured Books)</span>
              </h2>
            </div>
          </div>

          {/* Quick Search on Dashboard */}
          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 top-2.5 sm:top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកចំណងជើង, អ្នកនិពន្ធ..."
              className="w-full pl-8 sm:pl-9 pr-8 sm:pr-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-duc-blue focus:outline-none bg-slate-50/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 sm:top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Faculty Filter Category Pills & Department Selector */}
        <div className="space-y-2.5 sm:space-y-3">
          <div className="-mx-1 px-1 flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 scrollbar-none">
            {FACULTY_FILTERS.map((f) => {
              const isSelected = selectedFaculty === f.code;
              return (
                <button
                  key={f.code}
                  onClick={() => handleSelectFaculty(f.code)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition whitespace-nowrap active:scale-95 ${
                    isSelected
                      ? 'bg-duc-blue text-duc-gold shadow-xs ring-2 ring-duc-gold/40'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{f.icon}</span>
                  <span>{f.labelKhmer}</span>
                </button>
              );
            })}
          </div>

          {/* Department Sub-filter & Book Count Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/90 p-2.5 sm:px-3.5 rounded-xl sm:rounded-2xl border border-slate-200/80 text-xs">
            <div className="flex flex-col xs:flex-row xs:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
              <span className="font-bold text-slate-600 flex items-center gap-1 shrink-0 text-[11px] sm:text-xs">
                <Tag className="w-3.5 h-3.5 text-duc-blue" />
                <span>ដេប៉ាតឺម៉ង់ (Department):</span>
              </span>
              <div className="flex items-center gap-1.5 flex-1 min-w-0 relative" ref={deptDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDeptDropdownOpen(!isDeptDropdownOpen)}
                  className="w-full sm:w-auto min-w-[200px] text-[11px] sm:text-xs font-medium bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-duc-blue cursor-pointer shadow-xs flex items-center justify-between gap-1.5 text-left"
                >
                  <span className="truncate">{selectedDepartmentLabel}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isDeptDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isDeptDropdownOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-64 sm:max-h-72 overflow-y-auto text-[11px] sm:text-xs divide-y divide-slate-100 animate-fadeIn">
                    <div
                      onClick={() => {
                        setSelectedDepartment('ALL');
                        setIsDeptDropdownOpen(false);
                      }}
                      className={`px-3 py-2 font-bold cursor-pointer hover:bg-blue-50 transition flex items-center justify-between ${
                        selectedDepartment === 'ALL' ? 'text-duc-blue bg-blue-50 font-black' : 'text-slate-700'
                      }`}
                    >
                      <span>-- 📚 គ្រប់ដេប៉ាតឺម៉ង់ទាំងអស់ ({availableDepartments.length}) --</span>
                      {selectedDepartment === 'ALL' && <Check className="w-3.5 h-3.5 text-duc-blue shrink-0" />}
                    </div>

                    {(selectedFaculty === 'ALL'
                      ? DUC_FACULTIES
                      : DUC_FACULTIES.filter((f) => f.code === selectedFaculty)
                    ).map((fac) => (
                      <div key={fac.code} className="py-1">
                        <div className="px-2.5 py-1 text-[10px] font-extrabold text-duc-blue bg-slate-50 flex items-center gap-1">
                          <span>🏛️</span>
                          <span className="truncate">{fac.nameKhmer}</span>
                        </div>
                        <div className="space-y-0.5">
                          {fac.departments.map((dept) => {
                            const isSelected = selectedDepartment === dept.code;
                            return (
                              <div
                                key={dept.code}
                                onClick={() => {
                                  setSelectedDepartment(dept.code);
                                  setIsDeptDropdownOpen(false);
                                }}
                                className={`pl-5 pr-3 py-1.5 cursor-pointer hover:bg-blue-50 transition flex items-center justify-between ${
                                  isSelected ? 'text-duc-blue bg-blue-50/80 font-bold' : 'text-slate-600'
                                }`}
                              >
                                <span className="truncate">↳ {dept.nameKhmer}</span>
                                {isSelected && <Check className="w-3 h-3 text-duc-blue shrink-0" />}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedDepartment !== 'ALL' && (
                  <button
                    onClick={() => setSelectedDepartment('ALL')}
                    className="text-[10px] sm:text-[11px] text-rose-600 hover:text-rose-700 font-semibold px-2 py-1 rounded bg-rose-50 border border-rose-200 active:scale-95 transition whitespace-nowrap shrink-0"
                  >
                    សម្អាត
                  </button>
                )}
              </div>
            </div>

            {isStaff && (
              <div className="text-[10px] sm:text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs self-start sm:self-auto">
                បង្ហាញសៀវភៅ <span className="font-bold text-duc-blue">{filteredBooks.length}</span> ក្បាល
              </div>
            )}
          </div>
        </div>

        {/* Books Grid with Visual Covers */}
        {loadingBooks ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 p-3 bg-amber-50/80 border border-amber-200/80 rounded-xl text-xs text-amber-800 animate-pulse">
              <RotateCw className="w-3.5 h-3.5 animate-spin text-amber-600 shrink-0" />
              <span>
                កំពុងទាញយកទិន្នន័យពី Server បណ្ណាល័យ (កុំបារម្ភ ប្រព័ន្ធនឹងបង្ហាញភ្លាមៗ)...
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="bg-slate-50/80 rounded-xl sm:rounded-2xl border border-slate-200/80 p-2 sm:p-3 space-y-3 animate-pulse"
                >
                  <div className="h-44 sm:h-56 w-full bg-slate-200/70 rounded-lg sm:rounded-xl" />
                  <div className="h-3 bg-slate-200 rounded w-4/5" />
                  <div className="h-2 bg-slate-200/80 rounded w-1/2" />
                  <div className="h-7 bg-slate-200/60 rounded-lg mt-2" />
                </div>
              ))}
            </div>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="py-16 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <h4 className="font-bold text-slate-700">មិនមានសៀវភៅត្រូវនឹងការស្វែងរកទេ</h4>
            <p className="text-xs text-slate-400 mt-1">សូមសាកល្បងជ្រើសរើសមហាវិទ្យាល័យ ឬពាក្យគន្លឹះផ្សេងទៀត</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-4">
            {filteredBooks.map((book) => {
              const isAvail = (book.availability?.availableCopies ?? 0) > 0;
              const isFavorite = favoriteBookIds.includes(book.id);
              return (
                <div
                  key={book.id}
                  className={`bg-white rounded-xl sm:rounded-2xl border shadow-xs hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 p-2 sm:p-3 flex flex-col justify-between group relative overflow-hidden ${
                    isFavorite
                      ? 'border-rose-300 ring-1 ring-rose-200/70'
                      : 'border-slate-200/90 hover:border-duc-gold/60'
                  }`}
                >
                  <div>
                    {/* Visual Book Cover with 3D Effect */}
                    <div
                      onClick={() => handleOpenPreview(book.id)}
                      className="cursor-pointer mb-2 sm:mb-3 relative"
                    >
                      <BookCoverCard book={book} className="h-44 sm:h-56 w-full" />

                      {/* Floating Category Tag */}
                      <span className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 text-[8px] sm:text-[10px] font-bold text-white bg-slate-900/80 backdrop-blur-md px-1.5 py-0.5 rounded shadow-xs max-w-[85px] sm:max-w-[140px] truncate">
                        {book.category?.nameKhmer || book.category?.code}
                      </span>

                      {/* Availability Badge */}
                      <span
                        className={`absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 text-[8px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full shadow-md flex items-center gap-1 ${
                          isAvail
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {isAvail ? (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                            <span>នៅសល់ {book.availability?.availableCopies}</span>
                          </>
                        ) : (
                          <span>ខ្ចីអស់</span>
                        )}
                      </span>

                      {/* Heart Badge / Admin Favorite Toggle */}
                      {isStaff ? (
                        <button
                          type="button"
                          onClick={(e) => handleToggleFavorite(book.id, e)}
                          title={
                            isFavorite
                              ? 'ដកចេញពីសៀវភៅពេញចិត្ត'
                              : 'ចុច ❤️ ដើម្បីណែនាំសៀវភៅនេះនៅរបារខាងលើ'
                          }
                          className={`absolute bottom-2 right-2 p-1.5 sm:p-2 rounded-full shadow-lg backdrop-blur-md transition-all duration-200 active:scale-90 z-10 ${
                            isFavorite
                              ? 'bg-rose-600 text-white ring-2 ring-white/80'
                              : 'bg-white/90 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                              isFavorite ? 'fill-white animate-heart-pop' : ''
                            }`}
                          />
                        </button>
                      ) : (
                        isFavorite && (
                          <span
                            title="ណែនាំដោយបណ្ណាល័យ"
                            className="absolute bottom-2 right-2 p-1.5 rounded-full bg-rose-600/95 text-white shadow-lg ring-2 ring-white/80 z-10"
                          >
                            <Heart className="w-3.5 h-3.5 fill-white animate-heart-pop" />
                          </span>
                        )
                      )}
                    </div>

                    {/* Book Metadata */}
                    <h3
                      onClick={() => handleOpenPreview(book.id)}
                      className="font-bold text-slate-800 text-xs sm:text-sm group-hover:text-duc-blue transition line-clamp-2 cursor-pointer leading-snug mb-1"
                      title={book.titleKhmer}
                    >
                      {book.titleKhmer}
                    </h3>
                    {book.titleEnglish && book.titleEnglish !== book.titleKhmer && (
                      <p className="text-[10px] sm:text-[11px] text-slate-400 italic line-clamp-1 mb-1">
                        {book.titleEnglish}
                      </p>
                    )}

                    {getCleanAuthor(book) && (
                      <p className="text-[10px] sm:text-[11px] text-slate-500 line-clamp-1 flex items-center gap-1 mb-1.5 sm:mb-2">
                        <span className="text-slate-400">អ្នកនិពន្ធ:</span>
                        <span className="font-semibold text-slate-700 truncate">
                          {getCleanAuthor(book)}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Actions: Preview & 1-Click Borrow */}
                  <div className="pt-2 sm:pt-3 border-t border-slate-100 flex items-center gap-1.5 sm:gap-2">
                    <button
                      onClick={() => handleOpenPreview(book.id)}
                      className="px-2 py-1 sm:px-2.5 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] sm:text-xs font-semibold rounded-lg transition"
                      title="ពិនិត្យព័ត៌មានលម្អិត & ទីតាំងធ្នើ"
                    >
                      លម្អិត
                    </button>

                    <button
                      onClick={() => handleBorrowRequest(book)}
                      className="flex-1 py-1 sm:py-1.5 px-2 sm:px-3 bg-duc-blue hover:bg-duc-navy text-duc-gold font-bold text-[10px] sm:text-xs rounded-lg transition flex items-center justify-center gap-1 shadow-xs active:scale-95"
                    >
                      <span>ស្នើសុំខ្ចី</span>
                      <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* View All in Catalog Link */}
        <div className="text-center pt-2">
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-duc-blue hover:text-duc-gold text-slate-700 font-bold rounded-xl text-xs sm:text-sm transition group shadow-sm"
          >
            <span>ចូលមើលកាតាឡុកសៀវភៅទាំងអស់</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* QUICK BOOK PREVIEW MODAL */}
      {/* ========================================================================= */}
      {previewBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-scaleIn">
            {/* Header */}
            <div className="bg-duc-blue p-5 text-white flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-duc-gold" />
                <h3 className="font-bold text-base">ព័ត៌មានលម្អិតសៀវភៅ</h3>
              </div>
              <button
                onClick={() => setPreviewBook(null)}
                className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-duc-accent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Cover & Main Info */}
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="w-36 sm:w-44 shrink-0 mx-auto sm:mx-0">
                  <BookCoverCard book={previewBook} className="h-56 w-full shadow-lg" />
                </div>

                <div className="flex-1 space-y-2">
                  <span className="text-xs font-bold text-duc-blue bg-blue-50 px-2.5 py-0.5 rounded-md inline-block">
                    {previewBook.category?.nameKhmer || previewBook.category?.nameEnglish || ''}
                  </span>

                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                    {previewBook.titleKhmer}
                  </h2>
                  {previewBook.titleEnglish && (
                    <p className="text-xs text-slate-500 italic">
                      {previewBook.titleEnglish}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400 block font-semibold">អ្នកនិពន្ធ:</span>
                      <span className="font-medium">
                        {Array.isArray(previewBook.authors)
                          ? previewBook.authors.join(', ')
                          : previewBook.authors}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold">រោងពុម្ព:</span>
                      <span className="font-medium">{previewBook.publisher || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold">ឆ្នាំបោះពុម្ព:</span>
                      <span className="font-medium">{previewBook.publicationYear || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold">ISBN-13:</span>
                      <span className="font-mono">{previewBook.isbn13 || '—'}</span>
                    </div>
                  </div>

                  {/* 1-Click Borrow Button */}
                  <div className="pt-3">
                    <button
                      onClick={() => {
                        handleBorrowRequest(previewBook);
                        setPreviewBook(null);
                      }}
                      className="w-full py-2.5 px-4 bg-duc-blue hover:bg-duc-navy text-duc-gold font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-md active:scale-95"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>ស្នើសុំខ្ចីសៀវភៅនេះ ➜</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Description */}
              {previewBook.descriptionKhmer && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                  <div className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-duc-gold" />
                    <span>សង្ខេបខ្លឹមសារ៖</span>
                  </div>
                  <p>{previewBook.descriptionKhmer}</p>
                </div>
              )}

              {/* Physical Copies & Shelf Location */}
              <div>
                <h4 className="font-bold text-slate-800 text-xs sm:text-sm mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  <span>ទីតាំងធ្នើ និងក្បាលសៀវភៅរូបវន្ត ({previewBook.copies?.length || 0} ក្បាល)</span>
                </h4>

                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">លេខកូដបាកូដ</th>
                        <th className="py-2 px-3">ទីតាំងធ្នើ (Shelf)</th>
                        <th className="py-2 px-3 text-right">ស្ថានភាព</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewBook.copies?.map((copy: any) => (
                        <tr key={copy.id}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-700">
                            {copy.accessionNumber}
                          </td>
                          <td className="py-2 px-3 text-slate-600 font-medium">
                            📍 {copy.shelfLocation || 'ធ្នើទូទៅ'}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                copy.status === 'AVAILABLE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {copy.status === 'AVAILABLE' ? 'នៅសល់លើធ្នើ' : 'ត្រូវបានខ្ចី'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Back-to-Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="ត្រឡប់ទៅខាងលើ"
          className="fixed bottom-20 lg:bottom-6 right-4 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-duc-blue hover:bg-duc-navy text-duc-gold border border-duc-gold/40 shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 animate-fadeIn"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};
export default Dashboard;

