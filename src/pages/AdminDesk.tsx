import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  type FormEvent,
  type ChangeEvent,
} from 'react';
import {
  LayoutGrid,
  ShoppingBag,
  MessageSquare,
  BookOpen,
  Clock,
  Mail,
  Lock,
  LogOut,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Search,
  Sparkles,
  Calendar,
  Menu as MenuIcon,
  X,
  Plus,
  Trash2,
  Upload,
  Settings,
  Download,
  Copy,
  Check,
  Printer,
  Pencil,
  Truck,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BAKERY_PRODUCTS, DAILY_OVEN_SCHEDULE } from '../data/products';
import { BUSINESS_CONFIG, DEFAULT_SITE_SETTINGS } from '../data/business';
import { BrandMark } from '../components/BrandMark';
import type {
  BakeryProduct,
  BakerySiteSettings,
  ContactInquiryRecord,
  InquiryStatus,
  NewsletterSubscriber,
  OrderInquiryPayload,
  OrderStatus,
  ProductCategory,
} from '../types/bakery';

type DashboardView =
  | 'overview'
  | 'orders'
  | 'inquiries'
  | 'catalog'
  | 'schedule'
  | 'newsletter'
  | 'settings';

interface AdminDeskProps {
  onBackToStore: () => void;
  onCatalogUpdated?: () => Promise<void> | void;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Pending Confirmation',
  'Confirmed',
  'Ready for Pickup',
  'Delivered',
  'Completed',
  'Cancelled',
];

const INQUIRY_STATUS_OPTIONS: InquiryStatus[] = [
  'New',
  'Reviewed',
  'Scheduled',
  'Closed',
];

const OVEN_SLOT_IMAGES: Record<string, string> = {
  '7:00 AM': '/src/assets/images/hero_croissant_plate_1795693779083.jpg',
  '8:30 AM': '/src/assets/images/card_artisan_breads_1795693780742.jpg',
  '11:00 AM': '/src/assets/images/gallery_seasonal_tart_1795693807282.jpg',
  '2:00 PM': '/src/assets/images/visit_artisan_cookies_1795693782561.jpg',
};

const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  'Pending Confirmation': 'bg-[#875039]/12 text-[#875039]',
  Confirmed: 'bg-[#B88652]/18 text-[#7A5229]',
  'Ready for Pickup': 'bg-[#3E7C59]/14 text-[#2F6345]',
  Delivered: 'bg-[#2F6345]/18 text-[#2F6345]',
  Completed: 'bg-[#3E7C59]/10 text-[#3E7C59]',
  Cancelled: 'bg-[#EDE2D3] text-[#746357]',
};

const INQUIRY_STATUS_BADGE: Record<InquiryStatus, string> = {
  New: 'bg-[#875039]/12 text-[#875039]',
  Reviewed: 'bg-[#B88652]/18 text-[#7A5229]',
  Scheduled: 'bg-[#3E7C59]/14 text-[#2F6345]',
  Closed: 'bg-[#EDE2D3] text-[#746357]',
};

const CATEGORY_COLORS: Record<Exclude<ProductCategory, 'All'>, string> = {
  'Artisan Breads': '#875039',
  'Croissants & Pastries': '#B88652',
  'Custom Cakes': '#3E7C59',
  'Cookies & Desserts': '#5A493D',
};

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

const CURATED_BAKERY_PHOTOS: Array<{ label: string; src: string }> = [
  {
    label: 'Butter Croissant',
    src: '/src/assets/images/hero_croissant_plate_1795693779083.jpg',
  },
  {
    label: 'Country Sourdough',
    src: '/src/assets/images/card_artisan_breads_1795693780742.jpg',
  },
  {
    label: 'Rosemary Focaccia',
    src: '/src/assets/images/product_rosemary_focaccia_1795695782480.jpg',
  },
  {
    label: 'Pain au Chocolat',
    src: '/src/assets/images/product_pain_au_chocolat_1795695783659.jpg',
  },
  {
    label: 'Pistachio Danish',
    src: '/src/assets/images/product_pistachio_danish_1795695782207.jpg',
  },
  {
    label: 'Celebration Cake',
    src: '/src/assets/images/card_custom_cakes_1795693782081.jpg',
  },
  {
    label: 'Chocolate Torte',
    src: '/src/assets/images/product_chocolate_torte_1795695783150.jpg',
  },
  {
    label: 'Lemon Tartlets',
    src: '/src/assets/images/product_lemon_tartlets_1795695783691.jpg',
  },
];

function resolveOrderThumbnail(
  order: OrderInquiryPayload,
  catalog: BakeryProduct[]
): string {
  const firstId = order.items[0]?.productId;
  const match = catalog.find((p) => p.id === firstId);
  return match?.image || '/src/assets/images/hero_croissant_plate_1795693779083.jpg';
}

function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, rows: Array<Array<unknown>>): void {
  const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminDesk({ onBackToStore, onCatalogUpdated }: AdminDeskProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [envManaged, setEnvManaged] = useState(false);

  // Token lives strictly in React state memory (never localStorage/sessionStorage)
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [showRecoveryPanel, setShowRecoveryPanel] = useState(false);
  const [currentPasscodeInput, setCurrentPasscodeInput] = useState('');
  const [newPasscodeInput, setNewPasscodeInput] = useState('');
  const [confirmNewPasscodeInput, setConfirmNewPasscodeInput] = useState('');
  const [passcodeUpdateMsg, setPasscodeUpdateMsg] = useState('');
  const [passcodeUpdateErr, setPasscodeUpdateErr] = useState('');
  const [passcodeUpdating, setPasscodeUpdating] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeView, setActiveView] = useState<DashboardView>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [valueScope, setValueScope] = useState<'all' | 'pickup'>('all');
  const [hoveredWindowIdx, setHoveredWindowIdx] = useState<number | null>(null);

  const [orders, setOrders] = useState<OrderInquiryPayload[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [newsletter, setNewsletter] = useState<NewsletterSubscriber[]>([]);
  const [customProducts, setCustomProducts] = useState<BakeryProduct[]>([]);
  const [serverProducts, setServerProducts] = useState<BakeryProduct[] | null>(null);
  const [siteSettings, setSiteSettings] = useState<BakerySiteSettings>(
    DEFAULT_SITE_SETTINGS
  );
  const [settingsForm, setSettingsForm] = useState<BakerySiteSettings>(
    DEFAULT_SITE_SETTINGS
  );
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [dashLoading, setDashLoading] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [dashError, setDashError] = useState('');

  // Order Quick-Action State
  const [copiedOrderRef, setCopiedOrderRef] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<OrderInquiryPayload | null>(null);
  const [togglingSoldOutId, setTogglingSoldOutId] = useState<string | null>(null);

  // Add / Edit Item Modal State
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<BakeryProduct | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] =
    useState<Exclude<ProductCategory, 'All'>>('Croissants & Pastries');
  const [itemPrice, setItemPrice] = useState('');
  const [itemUnit, setItemUnit] = useState('Single pastry');
  const [itemOvenTime, setItemOvenTime] = useState('7:30 AM');
  const [itemFeaturedNote, setItemFeaturedNote] = useState('');
  const [itemAllergens, setItemAllergens] = useState('Wheat, Dairy, Eggs');
  const [itemNutFree, setItemNutFree] = useState(true);
  const [itemIsSignature, setItemIsSignature] = useState(false);
  const [itemSoldOut, setItemSoldOut] = useState(false);
  const [itemDescription, setItemDescription] = useState('');
  const [itemTastingNotes, setItemTastingNotes] = useState('');
  const [itemImage, setItemImage] = useState(CURATED_BAKERY_PHOTOS[0].src);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [itemSaving, setItemSaving] = useState(false);
  const [itemError, setItemError] = useState('');

  // List filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<'All' | InquiryStatus>('All');
  const [catalogCategory, setCatalogCategory] = useState<ProductCategory>('All');
  const [subscriberSearch, setSubscriberSearch] = useState('');

  const fetchAuthStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as {
        configured: boolean;
        envManaged: boolean;
      };
      setConfigured(Boolean(data.configured));
      setEnvManaged(Boolean(data.envManaged));
    } catch {
      setAuthError('Unable to reach the bakery server.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAuthStatus();
  }, [fetchAuthStatus]);

  const loadDashboard = useCallback(async (token: string) => {
    setDashLoading(true);
    setDashError('');
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setBearerToken(null);
        setAuthError('Your session expired. Please sign in again.');
        return;
      }
      const data = (await res.json()) as {
        orders: OrderInquiryPayload[];
        inquiries: ContactInquiryRecord[];
        newsletter: NewsletterSubscriber[];
        customProducts?: BakeryProduct[];
        products?: BakeryProduct[];
        settings?: BakerySiteSettings;
        error?: string;
      };
      if (!res.ok) {
        setDashError(data.error || 'Failed to load Bakery Desk data.');
        return;
      }
      setOrders(data.orders || []);
      setInquiries(data.inquiries || []);
      setNewsletter(data.newsletter || []);
      setCustomProducts(data.customProducts || []);
      if (Array.isArray(data.products)) {
        setServerProducts(data.products);
      }
      if (data.settings) {
        setSiteSettings(data.settings);
        setSettingsForm(data.settings);
      }
    } catch {
      setDashError('Network error while loading Bakery Desk records.');
    } finally {
      setDashLoading(false);
    }
  }, []);

  useEffect(() => {
    if (bearerToken) {
      void loadDashboard(bearerToken);
    }
  }, [bearerToken, loadDashboard]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    if (passcode.length < 8) {
      setAuthError('Passcode must be at least 8 characters long.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Unable to complete initial setup.');
        await fetchAuthStatus();
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setConfigured(true);
      setBearerToken(data.token);
    } catch {
      setAuthError('Network error while saving setup.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode) {
      setAuthError('Enter your Bakery Desk passcode.');
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid passcode.');
        return;
      }
      setPasscode('');
      setBearerToken(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleChangePasscode = async (e: FormEvent, fromSettings = false) => {
    e.preventDefault();
    setPasscodeUpdateErr('');
    setPasscodeUpdateMsg('');

    if (!currentPasscodeInput) {
      setPasscodeUpdateErr('Please enter your current passcode.');
      return;
    }
    if (newPasscodeInput.length < 8) {
      setPasscodeUpdateErr('New passcode must be at least 8 characters.');
      return;
    }
    if (newPasscodeInput !== confirmNewPasscodeInput) {
      setPasscodeUpdateErr('New passcodes do not match.');
      return;
    }

    setPasscodeUpdating(true);
    try {
      const endpoint = fromSettings
        ? '/api/admin/passcode'
        : '/api/admin/passcode-change';
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (fromSettings && bearerToken) {
        headers.Authorization = `Bearer ${bearerToken}`;
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          currentPasscode: currentPasscodeInput,
          newPasscode: newPasscodeInput,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        error?: string;
      };
      if (!res.ok) {
        setPasscodeUpdateErr(data.error || 'Unable to update passcode.');
        return;
      }
      setCurrentPasscodeInput('');
      setNewPasscodeInput('');
      setConfirmNewPasscodeInput('');
      setPasscodeUpdateMsg('Passcode updated successfully.');
      if (data.token) {
        setBearerToken(data.token);
      }
      if (!fromSettings) {
        setShowRecoveryPanel(false);
      }
    } catch {
      setPasscodeUpdateErr('Network error while updating passcode.');
    } finally {
      setPasscodeUpdating(false);
    }
  };

  const handleSeedDemo = async () => {
    if (!bearerToken || seedingDemo) return;
    setSeedingDemo(true);
    setDashError('');
    try {
      const res = await fetch('/api/admin/seed-demo', {
        method: 'POST',
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (res.status === 401) {
        setBearerToken(null);
        return;
      }
      const data = (await res.json()) as {
        orders?: OrderInquiryPayload[];
        inquiries?: ContactInquiryRecord[];
        newsletter?: NewsletterSubscriber[];
        error?: string;
      };
      if (!res.ok) {
        setDashError(data.error || 'Unable to load sample bakery orders.');
        return;
      }
      setOrders(data.orders || []);
      setInquiries(data.inquiries || []);
      setNewsletter(data.newsletter || []);
    } catch {
      setDashError('Network error while loading sample orders.');
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleOrderStatusChange = async (ref: string, status: OrderStatus) => {
    if (!bearerToken) return;
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(ref)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setBearerToken(null);
        return;
      }
      const data = (await res.json()) as { order?: OrderInquiryPayload };
      if (res.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.inquiryRef === ref ? data.order! : o))
        );
      }
    } catch {
      setDashError('Unable to update order status.');
    }
  };

  const handleInquiryStatusChange = async (id: string, status: InquiryStatus) => {
    if (!bearerToken) return;
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setBearerToken(null);
        return;
      }
      const data = (await res.json()) as { inquiry?: ContactInquiryRecord };
      if (res.ok && data.inquiry) {
        setInquiries((prev) =>
          prev.map((i) => (i.id === id ? data.inquiry! : i))
        );
      }
    } catch {
      setDashError('Unable to update inquiry status.');
    }
  };

  const resetAddItemForm = () => {
    setEditingProduct(null);
    setItemName('');
    setItemCategory('Croissants & Pastries');
    setItemPrice('');
    setItemUnit('Single pastry');
    setItemOvenTime('7:30 AM');
    setItemFeaturedNote('');
    setItemAllergens('Wheat, Dairy, Eggs');
    setItemNutFree(true);
    setItemIsSignature(false);
    setItemSoldOut(false);
    setItemDescription('');
    setItemTastingNotes('');
    setItemImage(CURATED_BAKERY_PHOTOS[0].src);
    setUploadingImage(false);
    setItemError('');
  };

  const openAddItemModal = () => {
    resetAddItemForm();
    setIsAddItemOpen(true);
  };

  const openEditItemModal = (product: BakeryProduct) => {
    setEditingProduct(product);
    setItemName(product.name);
    setItemCategory(product.category);
    setItemPrice(product.price.toFixed(2));
    setItemUnit(product.unit);
    setItemOvenTime(product.ovenTime);
    setItemFeaturedNote(product.featuredNote || '');
    setItemAllergens(product.allergens);
    setItemNutFree(product.nutFree);
    setItemIsSignature(Boolean(product.isSignature));
    setItemSoldOut(Boolean(product.soldOut));
    setItemDescription(product.description);
    setItemTastingNotes(product.tastingNotes);
    setItemImage(product.image);
    setUploadingImage(false);
    setItemError('');
    setIsAddItemOpen(true);
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !bearerToken) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setItemError('Please select a JPG, PNG, or WebP image file.');
      return;
    }

    setUploadingImage(true);
    setItemError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          if (!result) {
            reject(new Error('Invalid image file.'));
            return;
          }
          // Compress large camera photos cleanly if over 2 MB
          if (file.size <= 2.1 * 1024 * 1024) {
            resolve(result);
            return;
          }
          const img = new Image();
          img.onerror = () => resolve(result);
          img.onload = () => {
            const maxDim = 1400;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(result);
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          };
          img.src = result;
        };
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });

      if (res.status === 401) {
        setBearerToken(null);
        setIsAddItemOpen(false);
        return;
      }

      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        setItemError(data.error || 'Could not upload image.');
        return;
      }

      setItemImage(data.imageUrl);
    } catch {
      setItemError('Unable to upload image right now.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddItemSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bearerToken || itemSaving) return;

    const parsedPrice = Number(itemPrice);
    const isEditing = Boolean(editingProduct);
    const isCoreEdit = Boolean(editingProduct && !editingProduct.isCustom);

    if (!isCoreEdit && !itemName.trim()) {
      setItemError('Please enter a name for the baked item.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0.5) {
      setItemError('Please enter a valid price (minimum $0.50).');
      return;
    }
    if (!isCoreEdit && itemDescription.trim().length < 8) {
      setItemError('Please add a short description (at least 8 characters).');
      return;
    }

    setItemSaving(true);
    setItemError('');
    try {
      const endpoint = isEditing
        ? `/api/admin/products/${encodeURIComponent(editingProduct!.id)}`
        : '/api/admin/products';
      const method = isEditing ? 'PATCH' : 'POST';

      const payload = isCoreEdit
        ? {
            price: parsedPrice,
            ovenTime: itemOvenTime.trim() || editingProduct!.ovenTime,
            featuredNote: itemFeaturedNote.trim(),
            soldOut: itemSoldOut,
          }
        : {
            name: itemName.trim(),
            category: itemCategory,
            price: parsedPrice,
            unit: itemUnit.trim() || 'Single item',
            ovenTime: itemOvenTime.trim() || '8:30 AM',
            featuredNote: itemFeaturedNote.trim(),
            allergens: itemAllergens.trim() || 'Wheat, Dairy',
            nutFree: itemNutFree,
            isSignature: itemIsSignature,
            soldOut: itemSoldOut,
            description: itemDescription.trim(),
            tastingNotes: itemTastingNotes.trim() || itemDescription.trim(),
            image: itemImage.trim() || CURATED_BAKERY_PHOTOS[0].src,
          };

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setBearerToken(null);
        setIsAddItemOpen(false);
        return;
      }
      const data = (await res.json()) as {
        product?: BakeryProduct;
        products?: BakeryProduct[];
        customProducts?: BakeryProduct[];
        error?: string;
      };
      if (!res.ok) {
        setItemError(data.error || 'Could not save menu item.');
        return;
      }
      if (data.customProducts) {
        setCustomProducts(data.customProducts);
      }
      if (Array.isArray(data.products)) {
        setServerProducts(data.products);
      } else if (data.product) {
        setServerProducts((prev) =>
          prev ? [data.product!, ...prev] : null
        );
      }
      resetAddItemForm();
      setIsAddItemOpen(false);
      setActiveView('catalog');
      await onCatalogUpdated?.();
    } catch {
      setItemError('Network error while saving menu item.');
    } finally {
      setItemSaving(false);
    }
  };

  const handleToggleSoldOut = async (product: BakeryProduct) => {
    if (!bearerToken || togglingSoldOutId) return;
    setTogglingSoldOutId(product.id);
    try {
      const res = await fetch(
        `/api/admin/products/${encodeURIComponent(product.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${bearerToken}`,
          },
          body: JSON.stringify({ soldOut: !product.soldOut }),
        }
      );
      if (res.status === 401) {
        setBearerToken(null);
        return;
      }
      const data = (await res.json()) as {
        products?: BakeryProduct[];
        customProducts?: BakeryProduct[];
        error?: string;
      };
      if (!res.ok) {
        setDashError(data.error || 'Unable to update stock status.');
        return;
      }
      if (Array.isArray(data.products)) {
        setServerProducts(data.products);
      }
      if (Array.isArray(data.customProducts)) {
        setCustomProducts(data.customProducts);
      }
      await onCatalogUpdated?.();
    } catch {
      setDashError('Network error while updating item stock status.');
    } finally {
      setTogglingSoldOutId(null);
    }
  };

  const handleDeleteCustomProduct = async (id: string) => {
    if (!bearerToken) return;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (res.status === 401) {
        setBearerToken(null);
        return;
      }
      const data = (await res.json()) as {
        customProducts?: BakeryProduct[];
        error?: string;
      };
      if (res.ok) {
        setCustomProducts(data.customProducts || []);
        setServerProducts((prev) =>
          prev ? prev.filter((p) => p.id !== id) : null
        );
        await onCatalogUpdated?.();
      } else if (data.error) {
        setDashError(data.error);
      }
    } catch {
      setDashError('Unable to remove custom menu item.');
    }
  };

  const handleCopyWhatsApp = async (order: OrderInquiryPayload) => {
    const itemsSummary = order.items
      .map((item) => `${item.quantity}x ${item.name}`)
      .join(', ');
    const fulfillmentNote =
      order.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';
    const message = `Hello ${order.customerName}! Your Golden Crumb ${fulfillmentNote} order #${order.inquiryRef} (${itemsSummary}) is currently "${order.status}" for ${order.pickupDate} (${order.pickupWindow}). Estimated total: $${order.estimatedTotal.toFixed(2)}.`;
    try {
      await navigator.clipboard.writeText(message);
      setCopiedOrderRef(order.inquiryRef);
      window.setTimeout(() => {
        setCopiedOrderRef((current) =>
          current === order.inquiryRef ? null : current
        );
      }, 2200);
    } catch {
      setDashError('Clipboard copy was blocked by your browser.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!bearerToken || settingsSaving) return;
    setSettingsSaving(true);
    setSettingsError('');
    setSettingsSavedMsg('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify(settingsForm),
      });
      if (res.status === 401) {
        setBearerToken(null);
        return;
      }
      const data = (await res.json()) as {
        settings?: BakerySiteSettings;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        setSettingsError(data.error || 'Unable to save storefront settings.');
        return;
      }
      setSiteSettings(data.settings);
      setSettingsForm(data.settings);
      setSettingsSavedMsg('Storefront settings saved and live.');
      await onCatalogUpdated?.();
    } catch {
      setSettingsError('Network error while saving settings.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const allProducts = useMemo(
    () => serverProducts ?? [...customProducts, ...BAKERY_PRODUCTS],
    [serverProducts, customProducts]
  );

  const activeOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'Pending Confirmation' ||
          o.status === 'Confirmed' ||
          o.status === 'Ready for Pickup'
      ).length,
    [orders]
  );

  const orderStatusBreakdown = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      'Ready for Pickup': 0,
      Confirmed: 0,
      'Pending Confirmation': 0,
      Delivered: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return [
      { label: 'Ready for Pickup', count: counts['Ready for Pickup'], color: '#3E7C59' },
      { label: 'Delivered', count: counts.Delivered, color: '#2F6345' },
      { label: 'Confirmed', count: counts.Confirmed, color: '#B88652' },
      {
        label: 'Pending',
        count: counts['Pending Confirmation'],
        color: '#875039',
      },
      { label: 'Completed', count: counts.Completed, color: '#5A493D' },
      { label: 'Cancelled', count: counts.Cancelled, color: '#D8C7B3' },
    ];
  }, [orders]);

  const categoryBreakdown = useMemo(() => {
    const totals: Record<Exclude<ProductCategory, 'All'>, number> = {
      'Artisan Breads': 0,
      'Croissants & Pastries': 0,
      'Custom Cakes': 0,
      'Cookies & Desserts': 0,
    };

    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      for (const item of o.items) {
        const product = allProducts.find((p) => p.id === item.productId);
        const cat = product?.category ?? 'Croissants & Pastries';
        totals[cat] += item.lineTotal;
      }
    }

    if (valueScope === 'all') {
      for (const inq of inquiries) {
        if (inq.status !== 'Closed' && inq.cakeConfig?.estimatedPrice) {
          totals['Custom Cakes'] += inq.cakeConfig.estimatedPrice;
        }
      }
    }

    const grand = Object.values(totals).reduce((a, b) => a + b, 0);
    return (Object.keys(totals) as Array<Exclude<ProductCategory, 'All'>>).map(
      (cat) => ({
        category: cat,
        amount: totals[cat],
        percent: grand > 0 ? Math.round((totals[cat] / grand) * 100) : 0,
        color: CATEGORY_COLORS[cat],
      })
    );
  }, [orders, inquiries, valueScope, allProducts]);

  const totalPipelineValue = useMemo(
    () => categoryBreakdown.reduce((sum, entry) => sum + entry.amount, 0),
    [categoryBreakdown]
  );

  const hourlyWindowSeries = useMemo(() => {
    const buckets = [
      { label: '7 AM', amount: 0 },
      { label: '9 AM', amount: 0 },
      { label: '11 AM', amount: 0 },
      { label: '1 PM', amount: 0 },
      { label: '3 PM', amount: 0 },
      { label: '5 PM', amount: 0 },
    ];

    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      const win = o.pickupWindow.toLowerCase();
      if (win.includes('7:') || win.includes('8:')) {
        buckets[1].amount += o.estimatedTotal;
      } else if (win.includes('10:') || win.includes('11:') || win.includes('12:')) {
        buckets[2].amount += o.estimatedTotal;
      } else if (win.includes('1:00') || win.includes('2:00')) {
        buckets[3].amount += o.estimatedTotal;
      } else if (win.includes('3:00') || win.includes('4:00')) {
        buckets[4].amount += o.estimatedTotal;
      } else {
        buckets[0].amount += o.estimatedTotal * 0.4;
        buckets[2].amount += o.estimatedTotal * 0.6;
      }
    }

    if (valueScope === 'all') {
      for (const inq of inquiries) {
        if (inq.status !== 'Closed' && inq.cakeConfig?.estimatedPrice) {
          buckets[3].amount += inq.cakeConfig.estimatedPrice;
        }
      }
    }

    return buckets;
  }, [orders, inquiries, valueScope]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus =
        orderStatusFilter === 'All' || o.status === orderStatusFilter;
      const matchesSearch =
        !q ||
        o.inquiryRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.email || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter(
      (inq) => inquiryStatusFilter === 'All' || inq.status === inquiryStatusFilter
    );
  }, [inquiries, inquiryStatusFilter]);

  const filteredCatalog = useMemo(() => {
    if (catalogCategory === 'All') return allProducts;
    return allProducts.filter((p) => p.category === catalogCategory);
  }, [allProducts, catalogCategory]);

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    if (!q) return newsletter;
    return newsletter.filter((s) => s.email.toLowerCase().includes(q));
  }, [newsletter, subscriberSearch]);

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  // Compute SVG Donut helper
  const renderDonut = (
    segments: Array<{ label: string; value: number; color: string }>,
    centerValue: string,
    centerLabel: string
  ) => {
    const radius = 57;
    const circumference = 2 * Math.PI * radius;
    const total = segments.reduce((acc, s) => acc + s.value, 0);
    let offset = 0;
    const valueSizeClass =
      centerValue.length >= 7
        ? 'text-[17px]'
        : centerValue.length >= 5
          ? 'text-[20px]'
          : 'text-[26px]';

    return (
      <svg
        viewBox="0 0 160 160"
        className="w-36 h-36 @[480px]:w-40 @[480px]:h-40 shrink-0"
        role="img"
        aria-label={`${centerLabel}: ${centerValue}`}
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="#EDE2D3"
          strokeWidth="20"
        />
        {total > 0 && (
          <g transform="rotate(-90 80 80)">
            {segments.map((seg) => {
              if (seg.value <= 0) return null;
              const segLen = (seg.value / total) * circumference;
              const dashArray = `${Math.max(segLen - 2, 1)} ${
                circumference - Math.max(segLen - 2, 1)
              }`;
              const currentOffset = -offset;
              offset += segLen;
              return (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="20"
                  strokeDasharray={dashArray}
                  strokeDashoffset={currentOffset}
                  strokeLinecap="butt"
                />
              );
            })}
          </g>
        )}
        <text
          x="80"
          y="76"
          textAnchor="middle"
          className={`fill-[#281810] font-serif font-semibold ${valueSizeClass}`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {centerValue}
        </text>
        <text
          x="80"
          y="96"
          textAnchor="middle"
          className="fill-[#746357] text-[10px] font-medium"
        >
          {centerLabel}
        </text>
      </svg>
    );
  };

  // Compute SVG Area Chart coordinates
  const areaChartGeometry = useMemo(() => {
    const width = 460;
    const height = 172;
    const padLeft = 44;
    const padRight = 16;
    const padTop = 18;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const rawMax = Math.max(...hourlyWindowSeries.map((b) => b.amount), 100);
    const niceMax = Math.ceil(rawMax / 100) * 100;

    const pts = hourlyWindowSeries.map((bucket, idx) => {
      const x =
        padLeft + (idx / Math.max(hourlyWindowSeries.length - 1, 1)) * plotW;
      const ratio = niceMax > 0 ? bucket.amount / niceMax : 0;
      const y = padTop + plotH - ratio * plotH;
      return { x, y, ...bucket };
    });

    const linePath = buildSmoothPath(pts);
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x} ${padTop + plotH} L ${pts[0].x} ${
            padTop + plotH
          } Z`
        : '';

    const peakIdx = pts.reduce(
      (best, cur, i) => (cur.amount > pts[best].amount ? i : best),
      0
    );

    const yTicks = [0, 0.5, 1].map((fraction) => ({
      y: padTop + plotH - fraction * plotH,
      label: `$${Math.round(niceMax * fraction)}`,
    }));

    return { width, height, padLeft, padTop, plotH, pts, linePath, areaPath, peakIdx, yTicks };
  }, [hourlyWindowSeries]);

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-[#F4EDE2] flex items-center justify-center px-4">
        <p className="text-sm text-[#5A493D]">Loading Bakery Desk status...</p>
      </div>
    );
  }

  // Unauthenticated Sign-In / First-Run Setup View
  if (!bearerToken) {
    return (
      <div className="min-h-screen bg-[#F4EDE2] flex flex-col justify-between py-10 px-4">
        <div className="max-w-md w-full mx-auto">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#5A493D] hover:text-[#875039] mb-8 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>

          <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-8 sm:p-10 shadow-[0_12px_34px_rgba(40,24,16,0.08)]">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-md bg-[#EDE2D3] text-[#875039] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#875039]">
                  {BUSINESS_CONFIG.brandName}
                </p>
                <p className="text-xs text-[#746357]">Bakery Desk Portal</p>
              </div>
            </div>

            <h1 className="font-serif text-3xl font-semibold text-[#281810] mb-2.5">
              {configured ? 'Sign In to Bakery Desk' : 'Set Up Bakery Desk'}
            </h1>
            <p className="text-sm leading-[1.65] text-[#5A493D] mb-6">
              {configured
                ? 'Enter your manager passcode to access live pickup orders, custom cake inquiries, and oven schedules.'
                : 'Create your first manager passcode to protect customer pickup requests and cake inquiries.'}
            </p>

            {configured ? (
              showRecoveryPanel ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] space-y-2.5 text-xs leading-relaxed text-[#3B2419]">
                    <p className="font-semibold text-sm text-[#281810]">
                      {envManaged
                        ? 'Reset Passcode via Server Secrets'
                        : 'Forgot Your Passcode?'}
                    </p>
                    {envManaged ? (
                      <>
                        <p>
                          Your Bakery Desk currently uses the{' '}
                          <code className="font-mono font-semibold text-[#875039]">
                            BAKERY_ADMIN_PASSCODE
                          </code>{' '}
                          secret on the server. To change or reset it:
                        </p>
                        <ol className="list-decimal pl-4 space-y-1 text-[#5A493D]">
                          <li>
                            Open <strong>Settings &rarr; Secrets</strong> (or
                            your host environment variables).
                          </li>
                          <li>
                            Update{' '}
                            <code className="font-mono text-[#281810]">
                              BAKERY_ADMIN_PASSCODE
                            </code>{' '}
                            to your new passcode (8+ characters, no quotes).
                          </li>
                          <li>
                            Save the secret, then click{' '}
                            <strong>Refresh &amp; Sign In</strong> below.
                          </li>
                        </ol>
                      </>
                    ) : (
                      <p className="text-[#5A493D]">
                        If you remember your current passcode, update it below.
                        If you forgot it, set{' '}
                        <code className="font-mono text-[#281810]">
                          BAKERY_ADMIN_PASSCODE
                        </code>{' '}
                        in <strong>Settings &rarr; Secrets</strong> to override it
                        immediately.
                      </p>
                    )}
                  </div>

                  {!envManaged && (
                    <form
                      onSubmit={(e) => void handleChangePasscode(e, false)}
                      className="space-y-3 pt-1"
                    >
                      <div>
                        <label
                          htmlFor="reset-current-pass"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1"
                        >
                          Current Passcode
                        </label>
                        <input
                          id="reset-current-pass"
                          type={showPasscode ? 'text' : 'password'}
                          value={currentPasscodeInput}
                          onChange={(e) =>
                            setCurrentPasscodeInput(e.target.value)
                          }
                          placeholder="Enter current passcode"
                          className="w-full h-10 px-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reset-new-pass"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1"
                        >
                          New Passcode (min 8 chars)
                        </label>
                        <input
                          id="reset-new-pass"
                          type={showPasscode ? 'text' : 'password'}
                          value={newPasscodeInput}
                          onChange={(e) => setNewPasscodeInput(e.target.value)}
                          placeholder="Enter new passcode"
                          className="w-full h-10 px-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reset-confirm-pass"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1"
                        >
                          Confirm New Passcode
                        </label>
                        <input
                          id="reset-confirm-pass"
                          type={showPasscode ? 'text' : 'password'}
                          value={confirmNewPasscodeInput}
                          onChange={(e) =>
                            setConfirmNewPasscodeInput(e.target.value)
                          }
                          placeholder="Re-enter new passcode"
                          className="w-full h-10 px-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>

                      {passcodeUpdateErr && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-[#875039]"
                        >
                          {passcodeUpdateErr}
                        </p>
                      )}

                      {passcodeUpdateMsg && (
                        <p
                          role="status"
                          className="text-xs font-medium text-[#2F6345]"
                        >
                          {passcodeUpdateMsg}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={passcodeUpdating}
                        className="w-full py-3 rounded-full bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] transition-colors"
                      >
                        {passcodeUpdating
                          ? 'UPDATING PASSCODE...'
                          : 'UPDATE PASSCODE & SIGN IN'}
                      </button>
                    </form>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        void fetchAuthStatus();
                        setAuthError('');
                        setPasscodeUpdateErr('');
                        setShowRecoveryPanel(false);
                      }}
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.12em] transition-colors"
                    >
                      Refresh &amp; Back to Sign In
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="admin-passcode"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Bakery Desk Passcode
                    </label>
                    <div className="relative">
                      <input
                        id="admin-passcode"
                        type={showPasscode ? 'text' : 'password'}
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value)}
                        placeholder="Enter manager passcode"
                        className="w-full h-11 pl-4 pr-11 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode((prev) => !prev)}
                        aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-sm text-[#746357] hover:text-[#281810] transition-colors"
                      >
                        {showPasscode ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {envManaged && (
                    <p className="text-xs text-[#746357]">
                      Uses your{' '}
                      <code className="font-mono text-[#3B2419]">
                        BAKERY_ADMIN_PASSCODE
                      </code>{' '}
                      secret value configured on the server.
                    </p>
                  )}

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-[#875039]">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-3.5 rounded-full bg-[#3B2419] hover:bg-[#875039] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                  >
                    {authBusy ? 'VERIFYING...' : 'SIGN IN TO BAKERY DESK'}
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPasscodeUpdateErr('');
                        setPasscodeUpdateMsg('');
                        setShowRecoveryPanel(true);
                      }}
                      className="text-xs font-medium text-[#875039] hover:text-[#3B2419] underline underline-offset-4 transition-colors"
                    >
                      Forgot or change passcode?
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handleBootstrap} className="space-y-4">
                <div>
                  <label
                    htmlFor="setup-passcode"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Create Passcode (min 8 characters)
                  </label>
                  <input
                    id="setup-passcode"
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Choose a strong passcode"
                    className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-passcode-confirm"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="setup-passcode-confirm"
                    type="password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-medium text-[#875039]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                >
                  {authBusy ? 'SECURING PORTAL...' : 'SAVE PASSCODE & OPEN DESK'}
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-[#746357] mt-8">
          {BUSINESS_CONFIG.brandName} · {BUSINESS_CONFIG.fullAddress}
        </p>
      </div>
    );
  }

  const navItems: Array<{
    id: DashboardView;
    label: string;
    icon: typeof LayoutGrid;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: orders.length },
    {
      id: 'inquiries',
      label: 'Custom Cakes',
      icon: MessageSquare,
      badge: inquiries.length,
    },
    {
      id: 'catalog',
      label: 'Menu',
      icon: BookOpen,
      badge: allProducts.length,
    },
    { id: 'schedule', label: 'Oven Schedule', icon: Clock },
    {
      id: 'newsletter',
      label: 'Subscribers',
      icon: Mail,
      badge: newsletter.length,
    },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const viewTitles: Record<DashboardView, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle:
        "Welcome back. Here's what's happening at The Golden Crumb today.",
    },
    orders: {
      title: 'Pickup Orders',
      subtitle:
        'Review reserved loaves, morning boxes, print kitchen tickets, and export records.',
    },
    inquiries: {
      title: 'Custom Cakes & Inquiries',
      subtitle:
        'Manage celebration cake specs, catering trays, and guest notes.',
    },
    catalog: {
      title: 'Menu Catalog',
      subtitle: `Manage pricing, oven times, and today's sold-out toggles across ${allProducts.length} items.`,
    },
    schedule: {
      title: 'Oven Schedule',
      subtitle:
        'Daily deck-oven bake windows paired with active items per batch.',
    },
    newsletter: {
      title: 'Subscribers',
      subtitle:
        'Guests subscribed to seasonal bake drops and holiday menu releases.',
    },
    settings: {
      title: 'Storefront Settings',
      subtitle:
        'Update live announcement banner, bakery hours, address, and online order intake.',
    },
  };

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 sm:p-5">
      <div>
        {/* Brand Row */}
        <div className="flex items-center justify-between pb-5 mb-4 border-b border-[#D8C7B3]/70">
          <button
            type="button"
            onClick={() => {
              setActiveView('overview');
              setMobileSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <BrandMark className="w-6 h-6 text-[#875039]" />
            <div>
              <span className="block font-serif text-sm font-semibold tracking-[0.06em] text-[#281810]">
                THE GOLDEN CRUMB
              </span>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#875039]">
                Bakery Desk
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-sm text-[#5A493D] hover:bg-[#EDE2D3]"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav List */}
        <nav aria-label="Bakery Desk navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-sm transition-colors ${
                  active
                    ? 'bg-[#EDE2D3] text-[#875039] font-medium'
                    : 'text-[#5A493D] hover:bg-[#F4EDE2] hover:text-[#281810]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      active ? 'text-[#875039]' : 'text-[#746357]'
                    }`}
                    strokeWidth={1.8}
                  />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`text-xs tabular-nums ${
                      active ? 'text-[#875039] font-semibold' : 'text-[#746357]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bakery Location Summary Card */}
      <div className="pt-5 mt-6 border-t border-[#D8C7B3]/70 space-y-2.5">
        <div className="bg-[#F4EDE2] border border-[#D8C7B3]/80 rounded-md p-3">
          <div className="aspect-[16/10] w-full rounded-sm overflow-hidden mb-2.5 bg-[#EDE2D3]">
            <img
              src="/src/assets/images/cta_bakery_spread_1795693786732.jpg"
              alt="The Golden Crumb morning bakery counter"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="font-serif text-sm font-semibold text-[#281810]">
            The Golden Crumb
          </p>
          <p className="text-xs text-[#746357] mb-2">
            {siteSettings.addressLine1}
          </p>
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-medium ${
              siteSettings.acceptingOrders
                ? 'bg-[#3E7C59]/12 text-[#2F6345]'
                : 'bg-[#875039]/12 text-[#875039]'
            }`}
          >
            <span>
              {siteSettings.acceptingOrders
                ? 'Online Orders Active'
                : 'Pickup Orders Paused'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md border border-[#D8C7B3] bg-[#FAF6EF] hover:bg-[#EDE2D3] text-[11px] font-medium text-[#281810] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => setBearerToken(null)}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md bg-[#3B2419] hover:bg-[#875039] text-[11px] font-medium text-[#FAF6EF] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  const isDatabaseEmpty = orders.length === 0 && inquiries.length === 0;
  const activePointIdx =
    hoveredWindowIdx !== null ? hoveredWindowIdx : areaChartGeometry.peakIdx;
  const activePoint = areaChartGeometry.pts[activePointIdx];

  return (
    <div className="min-h-screen bg-[#F4EDE2] text-[#281810] p-2 sm:p-4 lg:p-5">
      <div className="max-w-[1440px] mx-auto bg-[#FAF6EF] border border-[#D8C7B3] rounded-lg shadow-[0_14px_40px_rgba(40,24,16,0.06)] flex min-h-[calc(100vh-2.5rem)] overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-[248px] shrink-0 bg-[#FAF6EF] border-r border-[#D8C7B3]">
          {SidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#281810]/40"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-[270px] max-w-[85vw] bg-[#FAF6EF] border-r border-[#D8C7B3] h-full z-10 overflow-y-auto">
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 bg-[#F4EDE2]/55 flex flex-col">
          {/* Top Workspace Header */}
          <header className="px-5 sm:px-7 py-5 bg-[#FAF6EF] border-b border-[#D8C7B3]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden mt-1 p-2 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] text-[#281810]"
                aria-label="Open navigation menu"
              >
                <MenuIcon className="w-4 h-4" />
              </button>
              <div>
                <h1 className="font-serif text-2xl sm:text-[28px] font-semibold text-[#281810] leading-tight">
                  {viewTitles[activeView].title}
                </h1>
                <p className="text-xs sm:text-sm text-[#5A493D] mt-0.5">
                  {viewTitles[activeView].subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openAddItemModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium whitespace-nowrap transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>

              {isDatabaseEmpty && (
                <button
                  type="button"
                  onClick={() => void handleSeedDemo()}
                  disabled={seedingDemo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium whitespace-nowrap transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {seedingDemo ? 'Loading Demo...' : 'Load Sample Demo Orders'}
                  </span>
                </button>
              )}

              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] text-xs text-[#281810] whitespace-nowrap tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#875039]" />
                <span>{todayFormatted}</span>
              </div>

              <button
                type="button"
                onClick={() => void loadDashboard(bearerToken)}
                disabled={dashLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D8C7B3] bg-[#FAF6EF] hover:bg-[#EDE2D3] text-xs font-medium text-[#281810] whitespace-nowrap transition-colors"
                aria-label="Refresh bakery dashboard"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${dashLoading ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </header>

          {/* Main Dashboard Body */}
          <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-5 overflow-y-auto">
            {dashError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-md bg-[#875039]/10 border border-[#875039]/30 text-xs font-medium text-[#875039]"
              >
                {dashError}
              </div>
            )}

            {/* Overview Analytics View */}
            {activeView === 'overview' && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* CARD 1: Live Orders */}
                  <section className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 sm:p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5">
                          <h2 className="font-serif text-lg font-semibold text-[#281810]">
                            Live Orders
                          </h2>
                          <span className="px-2 py-0.5 rounded-sm bg-[#875039]/12 text-[#875039] text-[11px] font-medium tabular-nums">
                            {activeOrdersCount} Active
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveView('orders')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] whitespace-nowrap transition-colors"
                        >
                          <span>View all orders</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {dashLoading && orders.length === 0 ? (
                        <div className="space-y-3">
                          {[0, 1, 2, 3].map((idx) => (
                            <div
                              key={idx}
                              className="h-14 rounded-md bg-[#F4EDE2] animate-pulse"
                            />
                          ))}
                        </div>
                      ) : orders.length === 0 ? (
                        <div className="py-10 px-4 text-center rounded-md bg-[#F4EDE2]/70 border border-dashed border-[#D8C7B3]">
                          <p className="text-sm font-medium text-[#281810] mb-1">
                            No pickup requests yet
                          </p>
                          <p className="text-xs text-[#5A493D] mb-4">
                            Orders submitted from the storefront bag or sample
                            demo records will appear here immediately.
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleSeedDemo()}
                            disabled={seedingDemo}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {seedingDemo
                                ? 'Loading Sample Orders...'
                                : 'Load Sample Demo Orders'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <ul className="divide-y divide-[#D8C7B3]/60">
                          {orders.slice(0, 4).map((order) => {
                            const totalQty = order.items.reduce(
                              (sum, i) => sum + i.quantity,
                              0
                            );
                            return (
                              <li
                                key={order.inquiryRef}
                                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={resolveOrderThumbnail(order, allProducts)}
                                    alt={order.items[0]?.name || 'Bakery order'}
                                    className="w-11 h-11 rounded-md object-cover border border-[#D8C7B3] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#281810] truncate tabular-nums">
                                      #{order.inquiryRef}{' '}
                                      <span className="font-normal text-[#5A493D]">
                                        · {order.customerName}
                                      </span>
                                    </p>
                                    <p className="text-xs text-[#746357] truncate tabular-nums">
                                      {order.fulfillmentType === 'delivery' ? 'Delivery · ' : ''}
                                      {order.pickupWindow} · {totalQty}{' '}
                                      {totalQty === 1 ? 'item' : 'items'}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <span
                                    className={`px-2 py-0.5 rounded-sm text-[11px] font-medium whitespace-nowrap ${
                                      ORDER_STATUS_BADGE[order.status]
                                    }`}
                                  >
                                    {order.status === 'Pending Confirmation'
                                      ? 'Pending'
                                      : order.status}
                                  </span>
                                  <span className="text-sm font-semibold text-[#281810] tabular-nums">
                                    ${order.estimatedTotal.toFixed(2)}
                                  </span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {orders.length > 0 && (
                      <div className="pt-3 mt-3 border-t border-[#D8C7B3]/60 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setActiveView('orders')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] transition-colors"
                        >
                          <span>View all orders</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </section>

                  {/* CARD 2: Order Status Donut */}
                  <section className="@container bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <h2 className="font-serif text-lg font-semibold text-[#281810]">
                        Order Status
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('orders')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] whitespace-nowrap transition-colors"
                      >
                        <span>Manage queue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex-1 flex flex-col @[460px]:flex-row items-center justify-center @[460px]:justify-between gap-5 @[460px]:gap-7 py-2">
                      {renderDonut(
                        orderStatusBreakdown.map((item) => ({
                          label: item.label,
                          value: item.count,
                          color: item.color,
                        })),
                        String(orders.length),
                        'Total Orders'
                      )}

                      <ul className="w-full flex-1 min-w-0 divide-y divide-[#D8C7B3]/45">
                        {orderStatusBreakdown.map((row) => (
                          <li
                            key={row.label}
                            className="flex items-center justify-between gap-4 py-1.5 first:pt-0 last:pb-0 text-xs"
                          >
                            <span className="flex items-center gap-2 text-[#281810] font-medium min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: row.color }}
                              />
                              <span className="truncate">{row.label}</span>
                            </span>
                            <span className="text-[#746357] tabular-nums whitespace-nowrap shrink-0">
                              <strong className="font-semibold text-[#281810]">
                                {row.count}
                              </strong>{' '}
                              {row.count === 1 ? 'order' : 'orders'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>

                  {/* CARD 3: Order Value Overview Area Chart */}
                  <section className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <h2 className="font-serif text-lg font-semibold text-[#281810]">
                          Order Value Overview
                        </h2>
                        <p className="font-serif text-3xl font-semibold text-[#281810] mt-1 tabular-nums">
                          ${totalPipelineValue.toFixed(2)}
                        </p>
                        <p className="text-xs text-[#3E7C59] mt-0.5 tabular-nums">
                          {orders.filter((o) => o.status !== 'Cancelled').length}{' '}
                          pickup orders
                          {valueScope === 'all'
                            ? ` & ${
                                inquiries.filter(
                                  (i) => i.status !== 'Closed' && i.cakeConfig
                                ).length
                              } cake quotes`
                            : ' selected'}
                        </p>
                      </div>

                      <select
                        aria-label="Order value scope"
                        value={valueScope}
                        onChange={(e) =>
                          setValueScope(e.target.value as 'all' | 'pickup')
                        }
                        className="h-8 px-2.5 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] text-xs font-medium text-[#281810] focus:outline-none focus:border-[#875039]"
                      >
                        <option value="all">Orders + Cakes</option>
                        <option value="pickup">Pickup Only</option>
                      </select>
                    </div>

                    <div className="relative mt-2">
                      <svg
                        viewBox={`0 0 ${areaChartGeometry.width} ${areaChartGeometry.height}`}
                        className="w-full h-44 overflow-visible"
                        role="img"
                        aria-label="Order value across bakery pickup windows"
                      >
                        <defs>
                          <linearGradient
                            id="bakeryAreaFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#875039"
                              stopOpacity="0.24"
                            />
                            <stop
                              offset="100%"
                              stopColor="#875039"
                              stopOpacity="0.01"
                            />
                          </linearGradient>
                        </defs>

                        {/* Horizontal Gridlines */}
                        {areaChartGeometry.yTicks.map((tick) => (
                          <g key={tick.label}>
                            <line
                              x1={areaChartGeometry.padLeft}
                              y1={tick.y}
                              x2={areaChartGeometry.width - 16}
                              y2={tick.y}
                              stroke="#D8C7B3"
                              strokeOpacity="0.55"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={areaChartGeometry.padLeft - 8}
                              y={tick.y + 3}
                              textAnchor="end"
                              className="fill-[#746357] text-[10px]"
                              style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                              {tick.label}
                            </text>
                          </g>
                        ))}

                        {/* Area & Curve */}
                        {areaChartGeometry.areaPath && (
                          <path
                            d={areaChartGeometry.areaPath}
                            fill="url(#bakeryAreaFill)"
                          />
                        )}
                        {areaChartGeometry.linePath && (
                          <path
                            d={areaChartGeometry.linePath}
                            fill="none"
                            stroke="#875039"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />
                        )}

                        {/* X-Axis Labels + Interactive Points */}
                        {areaChartGeometry.pts.map((pt, idx) => {
                          const isSelected = idx === activePointIdx;
                          return (
                            <g
                              key={pt.label}
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredWindowIdx(idx)}
                              onMouseLeave={() => setHoveredWindowIdx(null)}
                            >
                              <text
                                x={pt.x}
                                y={areaChartGeometry.height - 6}
                                textAnchor="middle"
                                className="fill-[#746357] text-[10px]"
                                style={{ fontVariantNumeric: 'tabular-nums' }}
                              >
                                {pt.label}
                              </text>
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isSelected ? 5 : 3.2}
                                fill={isSelected ? '#875039' : '#FAF6EF'}
                                stroke="#875039"
                                strokeWidth="2"
                              />
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r="14"
                                fill="transparent"
                              />
                            </g>
                          );
                        })}

                        {/* Floating Callout Pill for Active Window */}
                        {activePoint && activePoint.amount > 0 && (
                          <g
                            transform={`translate(${Math.min(
                              Math.max(activePoint.x, 76),
                              areaChartGeometry.width - 56
                            )}, ${Math.max(activePoint.y - 26, 4)})`}
                          >
                            <rect
                              x="-38"
                              y="-12"
                              width="76"
                              height="22"
                              rx="4"
                              fill="#FAF6EF"
                              stroke="#D8C7B3"
                            />
                            <text
                              x="0"
                              y="3"
                              textAnchor="middle"
                              className="fill-[#281810] text-[11px] font-semibold"
                              style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                              ${activePoint.amount.toFixed(2)}
                            </text>
                          </g>
                        )}
                      </svg>
                    </div>
                  </section>

                  {/* CARD 4: Sales / Requests by Category Donut */}
                  <section className="@container bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <h2 className="font-serif text-lg font-semibold text-[#281810]">
                        Orders by Category
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('catalog')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] whitespace-nowrap transition-colors"
                      >
                        <span>View catalog</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex-1 flex flex-col @[460px]:flex-row items-center justify-center @[460px]:justify-between gap-5 @[460px]:gap-7 py-2">
                      {renderDonut(
                        categoryBreakdown.map((c) => ({
                          label: c.category,
                          value: c.amount,
                          color: c.color,
                        })),
                        totalPipelineValue >= 1000
                          ? `$${(totalPipelineValue / 1000).toFixed(1)}k`
                          : `$${totalPipelineValue.toFixed(2)}`,
                        'Est. Value'
                      )}

                      <ul className="w-full flex-1 min-w-0 divide-y divide-[#D8C7B3]/45">
                        {categoryBreakdown.map((row) => (
                          <li
                            key={row.category}
                            className="flex items-center justify-between gap-4 py-1.5 first:pt-0 last:pb-0 text-xs"
                          >
                            <span className="flex items-center gap-2 text-[#281810] font-medium min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: row.color }}
                              />
                              <span className="truncate">{row.category}</span>
                            </span>
                            <span className="text-[#5A493D] tabular-nums whitespace-nowrap shrink-0 flex items-center gap-2">
                              <strong className="font-semibold text-[#281810]">
                                ${row.amount.toFixed(2)}
                              </strong>
                              <span className="text-[#746357] w-8 text-right">
                                {row.percent}%
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 mt-3 border-t border-[#D8C7B3]/60 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setActiveView('inquiries')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] transition-colors"
                      >
                        <span>View cake &amp; catering requests</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </section>
                </div>

                {/* Today's Oven Schedule Strip */}
                <section className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 className="font-serif text-lg font-semibold text-[#281810]">
                      Today&apos;s Oven Schedule
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveView('schedule')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] whitespace-nowrap transition-colors"
                    >
                      <span>View full schedule</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {DAILY_OVEN_SCHEDULE.map((slot) => (
                      <div
                        key={slot.time}
                        className="flex items-start gap-3 p-3.5 rounded-md bg-[#F4EDE2]/75 border border-[#D8C7B3]/80"
                      >
                        <img
                          src={
                            OVEN_SLOT_IMAGES[slot.time] ||
                            '/src/assets/images/hero_croissant_plate_1795693779083.jpg'
                          }
                          alt={slot.title}
                          className="w-11 h-11 rounded-full object-cover border border-[#D8C7B3] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#281810] truncate">
                              {slot.title}
                            </p>
                          </div>
                          <p className="text-[11px] font-medium text-[#3E7C59] mt-0.5 tabular-nums">
                            Batch Window · {slot.time}
                          </p>
                          <p className="text-xs text-[#5A493D] mt-1 line-clamp-2">
                            {slot.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* PICKUP ORDERS FULL VIEW */}
            {activeView === 'orders' && (
              <section className="space-y-4">
                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 text-[#746357] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search ref (#GC-1001), name, or email..."
                      className="w-full h-9 pl-9 pr-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-xs text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['All', ...ORDER_STATUS_OPTIONS] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderStatusFilter(status)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          orderStatusFilter === status
                            ? 'bg-[#875039] text-[#FAF6EF]'
                            : 'bg-[#F4EDE2] text-[#5A493D] hover:bg-[#EDE2D3]'
                        }`}
                      >
                        {status === 'Pending Confirmation' ? 'Pending' : status}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={filteredOrders.length === 0}
                      onClick={() =>
                        downloadCsvFile(
                          `golden-crumb-orders-${new Date().toISOString().slice(0, 10)}.csv`,
                          [
                            [
                              'Reference',
                              'Customer',
                              'Email',
                              'Phone',
                              'Fulfillment',
                              'Delivery Address',
                              'Pickup Date',
                              'Pickup Window',
                              'Status',
                              'Items',
                              'Estimated Total',
                              'Notes',
                            ],
                            ...filteredOrders.map((o) => [
                              o.inquiryRef,
                              o.customerName,
                              o.email || '',
                              o.phone || '',
                              o.fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup',
                              o.deliveryAddress || '',
                              o.pickupDate,
                              o.pickupWindow,
                              o.status,
                              o.items
                                .map((i) => `${i.quantity}x ${i.name}`)
                                .join('; '),
                              o.estimatedTotal.toFixed(2),
                              o.notes || '',
                            ]),
                          ]
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D8C7B3] bg-[#FAF6EF] hover:bg-[#EDE2D3] disabled:opacity-50 text-xs font-medium text-[#281810] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#875039]" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-10 text-center">
                    <p className="font-serif text-xl font-semibold text-[#281810] mb-1.5">
                      No matching pickup orders
                    </p>
                    <p className="text-xs text-[#5A493D] mb-4">
                      {orders.length === 0
                        ? 'Load sample demo orders or submit a test order from the storefront bag.'
                        : 'Try clearing your search or choosing another status filter.'}
                    </p>
                    {orders.length === 0 && (
                      <button
                        type="button"
                        onClick={() => void handleSeedDemo()}
                        disabled={seedingDemo}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Load Sample Demo Orders</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredOrders.map((order) => {
                      const totalItemsCount = order.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      );
                      return (
                        <article
                          key={order.inquiryRef}
                          className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="flex items-start gap-4 flex-1 min-w-0">
                              <img
                                src={resolveOrderThumbnail(order, allProducts)}
                                alt={order.items[0]?.name || 'Pickup order item'}
                                className="w-14 h-14 rounded-md object-cover border border-[#D8C7B3] shrink-0"
                              />
                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                  <span className="font-semibold text-[#875039] tabular-nums whitespace-nowrap">
                                    #{order.inquiryRef}
                                  </span>
                                  <span className="text-[#746357]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-[#5A493D] tabular-nums">
                                    {order.pickupDate} ({order.pickupWindow})
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-sm text-[11px] font-medium whitespace-nowrap ${
                                      ORDER_STATUS_BADGE[order.status]
                                    }`}
                                  >
                                    {order.status}
                                  </span>
                                  {order.fulfillmentType === 'delivery' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#B88652]/18 text-[#7A5229] text-[11px] font-medium whitespace-nowrap">
                                      <Truck className="w-3 h-3" />
                                      <span>Delivery</span>
                                    </span>
                                  )}
                                </div>

                                <h2 className="font-serif text-lg font-semibold text-[#281810] leading-snug">
                                  {order.customerName}
                                </h2>
                                <p className="text-xs text-[#746357] break-words">
                                  {order.email}
                                  {order.phone ? ` · ${order.phone}` : ''}
                                </p>

                                {order.fulfillmentType === 'delivery' &&
                                  order.deliveryAddress && (
                                    <p className="text-xs text-[#5A493D] pt-0.5">
                                      <span className="font-medium text-[#281810]">
                                        Delivery Address:
                                      </span>{' '}
                                      {order.deliveryAddress}
                                    </p>
                                  )}

                                <ul className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#3B2419]">
                                  {order.items.map((item) => (
                                    <li
                                      key={item.productId}
                                      className="tabular-nums"
                                    >
                                      {item.quantity} &times; {item.name} ($
                                      {item.lineTotal.toFixed(2)})
                                    </li>
                                  ))}
                                </ul>

                                {order.notes && (
                                  <p className="text-xs italic text-[#5A493D] pt-0.5">
                                    Note: {order.notes}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0 sm:text-right">
                              <span className="font-serif text-2xl font-semibold text-[#281810] tabular-nums">
                                ${order.estimatedTotal.toFixed(2)}
                              </span>
                              <span className="text-[11px] text-[#746357] tabular-nums">
                                {totalItemsCount}{' '}
                                {totalItemsCount === 1 ? 'item' : 'items'}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 pt-3.5 border-t border-[#D8C7B3]/60 flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              {order.status !== 'Delivered' &&
                                order.status !== 'Completed' &&
                                order.status !== 'Cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleOrderStatusChange(
                                        order.inquiryRef,
                                        'Delivered'
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-[#2F6345] hover:bg-[#3E7C59] text-[#FAF6EF] text-[11px] font-medium whitespace-nowrap transition-colors"
                                    aria-label={`Mark order ${order.inquiryRef} as delivered`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Mark Delivered</span>
                                  </button>
                                )}

                              <button
                                type="button"
                                onClick={() => void handleCopyWhatsApp(order)}
                                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] hover:bg-[#EDE2D3] text-[11px] font-medium text-[#281810] whitespace-nowrap transition-colors"
                                aria-label={`Copy pickup message for ${order.inquiryRef}`}
                              >
                                {copiedOrderRef === order.inquiryRef ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#3E7C59]" />
                                    <span className="text-[#2F6345]">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5 text-[#875039]" />
                                    <span>WhatsApp Msg</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setPrintOrder(order)}
                                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] hover:bg-[#EDE2D3] text-[11px] font-medium text-[#281810] whitespace-nowrap transition-colors"
                                aria-label={`Print kitchen ticket for ${order.inquiryRef}`}
                              >
                                <Printer className="w-3.5 h-3.5 text-[#875039]" />
                                <span>Print Ticket</span>
                              </button>
                            </div>

                            <div className="sm:ml-auto">
                              <label
                                htmlFor={`order-status-${order.inquiryRef}`}
                                className="sr-only"
                              >
                                Status for {order.inquiryRef}
                              </label>
                              <select
                                id={`order-status-${order.inquiryRef}`}
                                value={order.status}
                                onChange={(e) =>
                                  void handleOrderStatusChange(
                                    order.inquiryRef,
                                    e.target.value as OrderStatus
                                  )
                                }
                                className="h-9 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-xs font-medium text-[#281810] focus:outline-none focus:border-[#875039]"
                              >
                                {ORDER_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* CUSTOM CAKES & CONTACT INQUIRIES VIEW */}
            {activeView === 'inquiries' && (
              <section className="space-y-4">
                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-4 flex flex-wrap items-center gap-1.5">
                  {(['All', ...INQUIRY_STATUS_OPTIONS] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setInquiryStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        inquiryStatusFilter === status
                          ? 'bg-[#875039] text-[#FAF6EF]'
                          : 'bg-[#F4EDE2] text-[#5A493D] hover:bg-[#EDE2D3]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {filteredInquiries.length === 0 ? (
                  <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-10 text-center">
                    <p className="font-serif text-xl font-semibold text-[#281810] mb-1.5">
                      No custom cake or contact inquiries
                    </p>
                    <p className="text-xs text-[#5A493D] mb-4">
                      Celebration cake requests and morning catering trays
                      submitted via Contact will show here.
                    </p>
                    {inquiries.length === 0 && (
                      <button
                        type="button"
                        onClick={() => void handleSeedDemo()}
                        disabled={seedingDemo}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Load Sample Demo Orders</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredInquiries.map((inq) => (
                      <article
                        key={inq.id}
                        className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                      >
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#875039] tabular-nums">
                              #{inq.id}
                            </span>
                            <span className="text-[#746357]">·</span>
                            <span className="font-medium text-[#281810]">
                              {inq.topic}
                            </span>
                            {inq.eventDate && (
                              <>
                                <span className="text-[#746357]">·</span>
                                <span className="text-[#5A493D] tabular-nums">
                                  Event: {inq.eventDate}
                                </span>
                              </>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-sm text-[11px] font-medium ${
                                INQUIRY_STATUS_BADGE[inq.status]
                              }`}
                            >
                              {inq.status}
                            </span>
                          </div>

                          <h2 className="font-serif text-lg font-semibold text-[#281810]">
                            {inq.name}
                          </h2>
                          <p className="text-xs text-[#746357]">
                            {inq.email}
                            {inq.phone ? ` · ${inq.phone}` : ''}
                          </p>

                          {inq.cakeConfig && (
                            <div className="mt-2 p-3.5 rounded-md bg-[#F4EDE2] border border-[#D8C7B3]/80 text-xs text-[#3B2419] space-y-1">
                              <p className="font-semibold tabular-nums">
                                {inq.cakeConfig.sizeLabel} ({inq.cakeConfig.serves}
                                ) · Est. ${inq.cakeConfig.estimatedPrice.toFixed(2)}
                              </p>
                              <p>
                                Flavor: {inq.cakeConfig.flavor} · Finish:{' '}
                                {inq.cakeConfig.finish}
                              </p>
                              {inq.cakeConfig.inscription && (
                                <p>
                                  Inscription: &ldquo;{inq.cakeConfig.inscription}
                                  &rdquo;
                                </p>
                              )}
                            </div>
                          )}

                          {inq.message && (
                            <p className="text-sm text-[#5A493D] pt-1">
                              {inq.message}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0">
                          <label
                            htmlFor={`inq-status-${inq.id}`}
                            className="sr-only"
                          >
                            Status for {inq.id}
                          </label>
                          <select
                            id={`inq-status-${inq.id}`}
                            value={inq.status}
                            onChange={(e) =>
                              void handleInquiryStatusChange(
                                inq.id,
                                e.target.value as InquiryStatus
                              )
                            }
                            className="h-9 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-xs font-medium text-[#281810] focus:outline-none focus:border-[#875039]"
                          >
                            {INQUIRY_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* MENU CATALOG VIEW */}
            {activeView === 'catalog' && (
              <section className="space-y-4">
                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        'All',
                        'Artisan Breads',
                        'Croissants & Pastries',
                        'Custom Cakes',
                        'Cookies & Desserts',
                      ] as ProductCategory[]
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCatalogCategory(cat)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          catalogCategory === cat
                            ? 'bg-[#875039] text-[#FAF6EF]'
                            : 'bg-[#F4EDE2] text-[#5A493D] hover:bg-[#EDE2D3]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={openAddItemModal}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium whitespace-nowrap transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Menu Item</span>
                  </button>
                </div>

                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#D8C7B3] text-[11px] uppercase tracking-[0.12em] text-[#746357] bg-[#F4EDE2]/60">
                        <th className="py-3 px-4 font-medium">Item</th>
                        <th className="py-3 px-4 font-medium">Category</th>
                        <th className="py-3 px-4 font-medium">Oven Time</th>
                        <th className="py-3 px-4 font-medium">Availability</th>
                        <th className="py-3 px-4 font-medium text-right">
                          Price
                        </th>
                        <th className="py-3 px-4 font-medium text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D8C7B3]/60 text-xs">
                      {filteredCatalog.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[#F4EDE2]/50 transition-colors"
                        >
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image}
                                alt={item.imageAlt}
                                className={`w-10 h-10 rounded-md object-cover border border-[#D8C7B3] shrink-0 ${
                                  item.soldOut ? 'opacity-60 grayscale-[35%]' : ''
                                }`}
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-semibold text-[#281810]">
                                    {item.name}
                                  </p>
                                  {item.isCustom && (
                                    <span className="px-1.5 py-0.5 rounded-sm bg-[#3E7C59]/12 text-[#2F6345] text-[10px] font-medium">
                                      Added
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#746357]">
                                  {item.unit} · {item.allergens}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-[#5A493D]">
                            {item.category}
                          </td>
                          <td className="py-2.5 px-4 text-[#3E7C59] font-medium tabular-nums">
                            {item.ovenTime}
                          </td>
                          <td className="py-2.5 px-4">
                            <button
                              type="button"
                              disabled={togglingSoldOutId === item.id}
                              onClick={() => void handleToggleSoldOut(item)}
                              className={`px-2.5 py-1 rounded-sm text-[11px] font-medium transition-colors whitespace-nowrap ${
                                item.soldOut
                                  ? 'bg-[#875039]/15 text-[#875039] hover:bg-[#875039]/25'
                                  : 'bg-[#3E7C59]/14 text-[#2F6345] hover:bg-[#3E7C59]/24'
                              }`}
                            >
                              {togglingSoldOutId === item.id
                                ? 'Updating...'
                                : item.soldOut
                                  ? 'Sold Out Today'
                                  : 'In Stock'}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 text-right font-semibold text-[#281810] tabular-nums">
                            ${item.price.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditItemModal(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-[11px] font-medium text-[#281810] hover:bg-[#EDE2D3] transition-colors"
                                aria-label={`Edit ${item.name}`}
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#875039]" />
                                <span>Edit</span>
                              </button>
                              {item.isCustom && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteCustomProduct(item.id)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-[11px] font-medium text-[#875039] hover:bg-[#875039]/12 transition-colors"
                                  aria-label={`Remove ${item.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* OVEN SCHEDULE VIEW */}
            {activeView === 'schedule' && (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {DAILY_OVEN_SCHEDULE.map((slot) => {
                  const matchingItems = allProducts.filter((p) =>
                    p.ovenTime.includes(slot.time.split(' ')[0])
                  );
                  return (
                    <article
                      key={slot.time}
                      className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-5 space-y-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={
                            OVEN_SLOT_IMAGES[slot.time] ||
                            '/src/assets/images/hero_croissant_plate_1795693779083.jpg'
                          }
                          alt={slot.title}
                          className="w-14 h-14 rounded-md object-cover border border-[#D8C7B3] shrink-0"
                        />
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-sm bg-[#3E7C59]/12 text-[#2F6345] text-[11px] font-medium tabular-nums">
                            {slot.time} Bake Wave
                          </span>
                          <h2 className="font-serif text-xl font-semibold text-[#281810] mt-1">
                            {slot.title}
                          </h2>
                          <p className="text-xs text-[#5A493D]">
                            {slot.detail}
                          </p>
                        </div>
                      </div>

                      {matchingItems.length > 0 && (
                        <div className="pt-3 border-t border-[#D8C7B3]/70">
                          <p className="text-[11px] uppercase tracking-[0.14em] text-[#746357] mb-2">
                            Menu Items Out of Oven
                          </p>
                          <ul className="space-y-1.5 text-xs">
                            {matchingItems.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-center justify-between text-[#281810]"
                              >
                                <span>{m.name}</span>
                                <span className="text-[#746357] tabular-nums">
                                  ${m.price.toFixed(2)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>
            )}

            {/* SUBSCRIBERS VIEW */}
            {activeView === 'newsletter' && (
              <section className="space-y-4">
                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 text-[#746357] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={subscriberSearch}
                      onChange={(e) => setSubscriberSearch(e.target.value)}
                      placeholder="Filter subscribers by email..."
                      className="w-full h-9 pl-9 pr-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-xs text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={filteredSubscribers.length === 0}
                    onClick={() =>
                      downloadCsvFile(
                        `golden-crumb-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
                        [
                          ['Email', 'Subscribed At'],
                          ...filteredSubscribers.map((sub) => [
                            sub.email,
                            sub.subscribedAt,
                          ]),
                        ]
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#D8C7B3] bg-[#FAF6EF] hover:bg-[#EDE2D3] disabled:opacity-50 text-xs font-medium text-[#281810] transition-colors shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#875039]" />
                    <span>Export Subscribers CSV</span>
                  </button>
                </div>

                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md overflow-hidden">
                  {filteredSubscribers.length === 0 ? (
                    <p className="p-10 text-center text-sm text-[#5A493D]">
                      No newsletter subscribers match yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#D8C7B3]/70">
                      {filteredSubscribers.map((sub) => (
                        <li
                          key={sub.email}
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                        >
                          <span className="font-medium text-[#281810]">
                            {sub.email}
                          </span>
                          <span className="text-xs text-[#746357] tabular-nums">
                            Subscribed{' '}
                            {new Date(sub.subscribedAt).toLocaleDateString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            )}

            {/* STOREFRONT SETTINGS VIEW */}
            {activeView === 'settings' && (
              <section className="max-w-3xl space-y-6">
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-6 sm:p-8 space-y-6"
                >
                  <div className="p-4 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#281810]">
                        Accepting Online Pickup Orders
                      </p>
                      <p className="text-xs text-[#5A493D] mt-0.5">
                        Pause this when morning batches reach capacity. Guests can still browse the menu and contact you directly.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={settingsForm.acceptingOrders}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            acceptingOrders: e.target.checked,
                          }))
                        }
                        className="accent-[#875039] w-4 h-4"
                      />
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#281810]">
                        {settingsForm.acceptingOrders ? 'Open' : 'Paused'}
                      </span>
                    </label>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-announcement"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Top Announcement Banner
                    </label>
                    <input
                      id="settings-announcement"
                      type="text"
                      maxLength={140}
                      value={settingsForm.announcement}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          announcement: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="settings-hours"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Opening Hours Summary
                      </label>
                      <input
                        id="settings-hours"
                        type="text"
                        maxLength={80}
                        value={settingsForm.hoursShort}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            hoursShort: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="settings-phone"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Bakery Phone Number
                      </label>
                      <input
                        id="settings-phone"
                        type="text"
                        maxLength={40}
                        value={settingsForm.phoneDisplay}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            phoneDisplay: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="settings-email"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Public Contact Email
                      </label>
                      <input
                        id="settings-email"
                        type="email"
                        maxLength={120}
                        value={settingsForm.email}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="settings-address-1"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Street Address
                      </label>
                      <input
                        id="settings-address-1"
                        type="text"
                        maxLength={100}
                        value={settingsForm.addressLine1}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            addressLine1: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-address-2"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Neighborhood / City &amp; ZIP
                    </label>
                    <input
                      id="settings-address-2"
                      type="text"
                      maxLength={100}
                      value={settingsForm.addressLine2}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          addressLine2: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>

                  {settingsError && (
                    <p role="alert" className="text-xs font-medium text-[#875039]">
                      {settingsError}
                    </p>
                  )}

                  {settingsSavedMsg && (
                    <p role="status" className="text-xs font-medium text-[#2F6345]">
                      {settingsSavedMsg}
                    </p>
                  )}

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={settingsSaving}
                      className="px-6 py-2.5 rounded-md bg-[#3B2419] hover:bg-[#875039] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] transition-colors"
                    >
                      {settingsSaving ? 'Saving Settings...' : 'Save Storefront Settings'}
                    </button>
                  </div>
                </form>

                {/* Bakery Desk Passcode & Security */}
                <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-md p-6 sm:p-8 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-md bg-[#EDE2D3] text-[#875039] flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-[#281810]">
                        Bakery Desk Passcode &amp; Security
                      </h2>
                      <p className="text-xs text-[#5A493D] mt-0.5">
                        {envManaged
                          ? 'Your portal passcode is controlled by the BAKERY_ADMIN_PASSCODE secret on the server. Update that secret in Settings > Secrets anytime to change your passcode.'
                          : 'Update your Bakery Desk manager passcode below.'}
                      </p>
                    </div>
                  </div>

                  {!envManaged && (
                    <form
                      onSubmit={(e) => void handleChangePasscode(e, true)}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2"
                    >
                      <div>
                        <label
                          htmlFor="dash-current-pass"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          Current Passcode
                        </label>
                        <input
                          id="dash-current-pass"
                          type="password"
                          value={currentPasscodeInput}
                          onChange={(e) =>
                            setCurrentPasscodeInput(e.target.value)
                          }
                          placeholder="Current passcode"
                          className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dash-new-pass"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          New Passcode (8+ chars)
                        </label>
                        <input
                          id="dash-new-pass"
                          type="password"
                          value={newPasscodeInput}
                          onChange={(e) => setNewPasscodeInput(e.target.value)}
                          placeholder="New passcode"
                          className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dash-confirm-pass"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          Confirm New Passcode
                        </label>
                        <input
                          id="dash-confirm-pass"
                          type="password"
                          value={confirmNewPasscodeInput}
                          onChange={(e) =>
                            setConfirmNewPasscodeInput(e.target.value)
                          }
                          placeholder="Confirm passcode"
                          className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>

                      <div className="sm:col-span-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <div>
                          {passcodeUpdateErr && (
                            <p
                              role="alert"
                              className="text-xs font-medium text-[#875039]"
                            >
                              {passcodeUpdateErr}
                            </p>
                          )}
                          {passcodeUpdateMsg && (
                            <p
                              role="status"
                              className="text-xs font-medium text-[#2F6345]"
                            >
                              {passcodeUpdateMsg}
                            </p>
                          )}
                        </div>
                        <button
                          type="submit"
                          disabled={passcodeUpdating}
                          className="px-6 py-2.5 rounded-md bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] transition-colors self-end"
                        >
                          {passcodeUpdating ? 'Updating...' : 'Update Passcode'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* ADD / EDIT MENU ITEM MODAL */}
      {isAddItemOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#281810]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-item-modal-title"
        >
          <div className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-[0_24px_60px_rgba(40,24,16,0.22)]">
            <div className="px-6 py-4 border-b border-[#D8C7B3] flex items-center justify-between sticky top-0 bg-[#FAF6EF] z-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#875039] font-medium">
                  MENU CATALOG
                </p>
                <h2
                  id="add-item-modal-title"
                  className="font-serif text-xl font-semibold text-[#281810]"
                >
                  {editingProduct
                    ? `Edit ${editingProduct.name}`
                    : 'Add New Bakery Item'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddItemOpen(false)}
                className="p-2 rounded-md text-[#5A493D] hover:bg-[#EDE2D3]"
                aria-label="Close menu item modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddItemSubmit} className="p-6 space-y-5">
              {editingProduct && !editingProduct.isCustom && (
                <p className="px-3.5 py-2.5 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-xs text-[#5A493D]">
                  Core bakery item: you can adjust today&apos;s price, oven window, highlight tag, and sold-out availability.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="new-item-name"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Item Name *
                  </label>
                  <input
                    id="new-item-name"
                    type="text"
                    required
                    disabled={Boolean(editingProduct && !editingProduct.isCustom)}
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g., Salted Honey Brioche Loaf"
                    className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] disabled:opacity-65 text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-item-category"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Category *
                  </label>
                  <select
                    id="new-item-category"
                    disabled={Boolean(editingProduct && !editingProduct.isCustom)}
                    value={itemCategory}
                    onChange={(e) =>
                      setItemCategory(
                        e.target.value as Exclude<ProductCategory, 'All'>
                      )
                    }
                    className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] disabled:opacity-65 text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  >
                    <option value="Artisan Breads">Artisan Breads</option>
                    <option value="Croissants & Pastries">
                      Croissants &amp; Pastries
                    </option>
                    <option value="Custom Cakes">Custom Cakes</option>
                    <option value="Cookies & Desserts">
                      Cookies &amp; Desserts
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-item-price"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Price (USD) *
                  </label>
                  <input
                    id="new-item-price"
                    type="number"
                    step="0.25"
                    min="0.50"
                    max="2500"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="6.50"
                    className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] tabular-nums focus:outline-none focus:border-[#875039]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-item-unit"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Unit / Size *
                  </label>
                  <input
                    id="new-item-unit"
                    type="text"
                    required
                    disabled={Boolean(editingProduct && !editingProduct.isCustom)}
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    placeholder="Single pastry / 850g loaf / Box of 6"
                    className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] disabled:opacity-65 text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-item-oven"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Oven Time / Lead Time
                  </label>
                  <input
                    id="new-item-oven"
                    type="text"
                    value={itemOvenTime}
                    onChange={(e) => setItemOvenTime(e.target.value)}
                    placeholder="7:30 AM"
                    className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-item-badge"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Highlight Tag (Optional)
                  </label>
                  <input
                    id="new-item-badge"
                    type="text"
                    value={itemFeaturedNote}
                    onChange={(e) => setItemFeaturedNote(e.target.value)}
                    placeholder="Chef Special / Seasonal Batch"
                    className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>
              </div>

              {(!editingProduct || editingProduct.isCustom) && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="new-item-allergens"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Allergens
                      </label>
                      <input
                        id="new-item-allergens"
                        type="text"
                        value={itemAllergens}
                        onChange={(e) => setItemAllergens(e.target.value)}
                        placeholder="Wheat, Dairy, Eggs"
                        className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="new-item-notes"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Tasting Notes (Optional)
                      </label>
                      <input
                        id="new-item-notes"
                        type="text"
                        value={itemTastingNotes}
                        onChange={(e) => setItemTastingNotes(e.target.value)}
                        placeholder="Warm brown butter, floral honey..."
                        className="w-full h-10 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="new-item-desc"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Description *
                    </label>
                    <textarea
                      id="new-item-desc"
                      rows={2}
                      required
                      value={itemDescription}
                      onChange={(e) => setItemDescription(e.target.value)}
                      placeholder="Describe the crumb, glaze, flour, or baking style..."
                      className="w-full p-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>

                  {/* Photo Upload & Picker */}
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-2">
                      Item Photo (Upload or Choose from Bakery Gallery)
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-md bg-[#F4EDE2] border border-dashed border-[#B88652] mb-3">
                      <img
                        src={itemImage}
                        alt="Selected item preview"
                        className="w-16 h-16 rounded-md object-cover border border-[#D8C7B3] shrink-0 bg-[#EDE2D3]"
                      />
                      <div className="flex-1 min-w-0">
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingImage
                              ? 'Uploading Photo...'
                              : 'Upload Photo from Device'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploadingImage}
                            onChange={(e) => void handleImageFileChange(e)}
                            className="sr-only"
                          />
                        </label>
                        <p className="text-[11px] text-[#746357] mt-1.5">
                          Supports JPG, PNG, or WebP (stored securely on the server).
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mb-2.5">
                      {CURATED_BAKERY_PHOTOS.map((photo) => {
                        const selected = itemImage === photo.src;
                        return (
                          <button
                            key={photo.src}
                            type="button"
                            onClick={() => setItemImage(photo.src)}
                            title={photo.label}
                            className={`rounded-md overflow-hidden border-2 aspect-square transition-all ${
                              selected
                                ? 'border-[#875039] ring-2 ring-[#875039]/30'
                                : 'border-[#D8C7B3] opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={photo.src}
                              alt={photo.label}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      aria-label="Image path or HTTPS URL"
                      value={itemImage}
                      onChange={(e) => setItemImage(e.target.value)}
                      placeholder="Or paste an https:// image URL"
                      className="w-full h-9 px-3 rounded-md bg-[#F4EDE2] border border-[#D8C7B3] text-xs text-[#5A493D] focus:outline-none focus:border-[#875039]"
                    />
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center gap-6 pt-1">
                {(!editingProduct || editingProduct.isCustom) && (
                  <>
                    <label className="inline-flex items-center gap-2 text-xs text-[#281810] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={itemNutFree}
                        onChange={(e) => setItemNutFree(e.target.checked)}
                        className="accent-[#875039] w-4 h-4"
                      />
                      <span>Nut-Free Recipe</span>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs text-[#281810] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={itemIsSignature}
                        onChange={(e) => setItemIsSignature(e.target.checked)}
                        className="accent-[#875039] w-4 h-4"
                      />
                      <span>Mark as House Signature</span>
                    </label>
                  </>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-[#875039] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemSoldOut}
                    onChange={(e) => setItemSoldOut(e.target.checked)}
                    className="accent-[#875039] w-4 h-4"
                  />
                  <span>Mark Sold Out Today</span>
                </label>
              </div>

              {itemError && (
                <p role="alert" className="text-xs font-medium text-[#875039]">
                  {itemError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8C7B3]/70">
                <button
                  type="button"
                  onClick={() => setIsAddItemOpen(false)}
                  className="px-4 py-2.5 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] hover:bg-[#EDE2D3] text-xs font-medium text-[#281810] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={itemSaving || uploadingImage}
                  className="px-5 py-2.5 rounded-md bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium transition-colors"
                >
                  {itemSaving
                    ? 'Saving Changes...'
                    : editingProduct
                      ? 'Save Item Changes'
                      : 'Publish to Bakery Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE KITCHEN & PICKUP TICKET MODAL */}
      {printOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#281810]/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-modal-title"
        >
          <div
            id="printable-order-ticket"
            className="bg-[#FAF6EF] border border-[#D8C7B3] rounded-lg w-full max-w-md p-6 sm:p-8 shadow-[0_24px_60px_rgba(40,24,16,0.24)] text-[#281810]"
          >
            <div className="text-center pb-4 border-b border-dashed border-[#B88652]">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#875039] font-semibold">
                {BUSINESS_CONFIG.brandName} · KITCHEN TICKET
              </p>
              <h2
                id="ticket-modal-title"
                className="font-serif text-2xl font-semibold mt-1 tabular-nums"
              >
                #{printOrder.inquiryRef}
              </h2>
              <p className="text-xs text-[#5A493D] mt-1">
                {siteSettings.addressLine1} · {siteSettings.phoneDisplay}
              </p>
            </div>

            <div className="py-4 border-b border-dashed border-[#D8C7B3] text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-[#746357]">Customer:</span>
                <span className="font-semibold text-[#281810]">
                  {printOrder.customerName}
                </span>
              </div>
              {printOrder.phone && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#746357]">Phone:</span>
                  <span className="tabular-nums">{printOrder.phone}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[#746357]">Fulfillment:</span>
                <span className="font-semibold">
                  {printOrder.fulfillmentType === 'delivery'
                    ? 'Local Delivery'
                    : 'Bakery Pickup'}
                </span>
              </div>
              {printOrder.fulfillmentType === 'delivery' &&
                printOrder.deliveryAddress && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#746357] shrink-0">Address:</span>
                    <span className="text-right font-medium">
                      {printOrder.deliveryAddress}
                    </span>
                  </div>
                )}
              <div className="flex justify-between gap-2">
                <span className="text-[#746357]">
                  {printOrder.fulfillmentType === 'delivery'
                    ? 'Delivery Slot:'
                    : 'Pickup Slot:'}
                </span>
                <span className="font-semibold tabular-nums">
                  {printOrder.pickupDate} ({printOrder.pickupWindow})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#746357]">Status:</span>
                <span className="font-semibold">{printOrder.status}</span>
              </div>
            </div>

            <div className="py-4 border-b border-dashed border-[#D8C7B3]">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#746357] mb-2">
                Baked Items
              </p>
              <ul className="space-y-2 text-xs">
                {printOrder.items.map((item) => (
                  <li
                    key={item.productId}
                    className="flex items-start justify-between gap-3 tabular-nums"
                  >
                    <span>
                      <strong className="font-semibold">{item.quantity}x</strong>{' '}
                      {item.name}
                    </span>
                    <span className="font-medium shrink-0">
                      ${item.lineTotal.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {printOrder.notes && (
              <div className="py-3 border-b border-dashed border-[#D8C7B3] text-xs">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#746357] mb-1">
                  Baker Notes
                </p>
                <p className="italic text-[#3B2419]">{printOrder.notes}</p>
              </div>
            )}

            <div className="pt-4 flex items-center justify-between text-base font-serif font-semibold tabular-nums">
              <span>Estimated Total (Pay at Pickup)</span>
              <span>${printOrder.estimatedTotal.toFixed(2)}</span>
            </div>

            <div className="no-print pt-6 mt-5 border-t border-[#D8C7B3] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPrintOrder(null)}
                className="px-4 py-2 rounded-md border border-[#D8C7B3] bg-[#F4EDE2] hover:bg-[#EDE2D3] text-xs font-medium text-[#281810] transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Kitchen Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
