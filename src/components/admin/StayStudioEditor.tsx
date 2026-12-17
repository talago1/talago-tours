'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useDropzone } from 'react-dropzone';
import {
  ArrowLeft,
  Building2,
  MapPin,
  BedDouble,
  Sparkles,
  Image as ImageIcon,
  DollarSign,
  ShieldCheck,
  Languages,
  Rocket,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  Home,
  KeyRound,
  Landmark,
  FolderOpen,
  UploadCloud,
  X,
} from 'lucide-react';

const MediaLibraryModal = dynamic(() => import('@/components/admin/MediaLibraryModal'), { ssr: false });

interface DestinationOption {
  id: string;
  name: string;
  countryCode?: string | null;
}

export interface StayUnitDraft {
  name: string;
  roomCategory: string;
  roomSizeSqm: number;
  bedConfigText: string;
  quantity: number;
  maxAdults: number;
  maxChildren: number;
  mealPlan: 'ROOM_ONLY' | 'BREAKFAST' | 'HALF_BOARD' | 'ALL_INCLUSIVE';
  amenities: string[];
  photosText: string;
  price: string;
}

export interface StayEditorInitialData {
  id?: string;
  slug?: string;
  purpose?: 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
  propertyType?: 'HOTEL' | 'VILLA' | 'APARTMENT' | 'STUDIO' | 'CHALET' | 'ROOM' | 'HOLIDAY_HOME';
  destinationId?: string | null;
  countryCode?: string;
  city?: string | null;
  address?: string | null;
  addressVisibility?: string;
  bedrooms?: number;
  bathrooms?: number;
  beds?: number;
  maxGuests?: number;
  areaSqm?: number | null;
  amenities?: string[];
  safetyFeatures?: string[];
  houseRules?: string[];
  checkInTime?: string;
  checkOutTime?: string;
  minNights?: number;
  maxNights?: number | null;
  instantConfirm?: boolean;
  purposeSpecs?: Record<string, any> | null;
  cancellationPolicyText?: string | null;
  currency?: string;
  price?: string;
  cleaningFee?: string;
  securityDeposit?: string;
  coverImage?: string | null;
  galleryImages?: string[];
  status?: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'ARCHIVED';
  translations?: Record<string, { title: string; summary?: string; description: string; seoTitle?: string; seoDescription?: string }>;
  units?: StayUnitDraft[];
}

interface StayStudioEditorProps {
  destinations: DestinationOption[];
  initialData?: StayEditorInitialData;
}

const STEPS = [
  { id: 1, title: 'Purpose & Type', icon: Building2 },
  { id: 2, title: 'Location & Privacy', icon: MapPin },
  { id: 3, title: 'Rooms & Space', icon: BedDouble },
  { id: 4, title: 'Amenities & Safety', icon: ShieldCheck },
  { id: 5, title: 'Photos & Media', icon: ImageIcon },
  { id: 6, title: 'Pricing & Fees', icon: DollarSign },
  { id: 7, title: 'Rules & Booking', icon: KeyRound },
  { id: 8, title: 'AI & Languages', icon: Languages },
  { id: 9, title: 'SEO & Publish', icon: Rocket },
];

const LOCALES = ['en', 'de', 'ru', 'it', 'fr', 'pl', 'es', 'uk'] as const;

const AMENITY_GROUPS: Record<string, string[]> = {
  Essentials: ['High-Speed WiFi', 'Air Conditioning', 'Heating', 'TV', 'Washer', 'Workspace'],
  'Kitchen & Dining': ['Full Kitchen', 'Coffee Maker', 'Refrigerator', 'Microwave', 'Dishwasher'],
  'Pool & Outdoor': ['Private Pool', 'Shared Pool', 'Sea View', 'Balcony / Terrace', 'Beach Access', 'Free Parking'],
  'Hotel & Concierge': ['24/7 Reception', 'Room Service', 'Spa & Wellness', 'Fitness Center', 'Airport Shuttle'],
};

const SAFETY_ITEMS = [
  'Smoke Alarm',
  'Carbon Monoxide Alarm',
  'First Aid Kit',
  'Fire Extinguisher',
  '24/7 Security / Gated',
  'Safe Box',
];

const HOUSE_RULE_PRESETS = [
  'No smoking indoors',
  'No parties or events',
  'Pets allowed on request',
  'Quiet hours 23:00 – 07:00',
  'Passport / ID required at check-in',
];

export default function StayStudioEditor({ destinations, initialData }: StayStudioEditorProps) {
  const router = useRouter();
  const isEdit = Boolean(initialData?.id);
  const [step, setStep] = useState(1);
  const [activeLang, setActiveLang] = useState<string>('en');

  // 1. Purpose & Type
  const [purpose, setPurpose] = useState<'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE'>(
    initialData?.purpose || 'SHORT_TERM_STAY'
  );
  const [propertyType, setPropertyType] = useState<
    'HOTEL' | 'VILLA' | 'APARTMENT' | 'STUDIO' | 'CHALET' | 'ROOM' | 'HOLIDAY_HOME'
  >(initialData?.propertyType || 'HOTEL');

  // 2. Location
  const [destinationId, setDestinationId] = useState(initialData?.destinationId || destinations[0]?.id || '');
  const [countryCode, setCountryCode] = useState(initialData?.countryCode || 'EG');
  const [city, setCity] = useState(initialData?.city || destinations[0]?.name || '');
  const [address, setAddress] = useState(initialData?.address || '');
  const [addressVisibility, setAddressVisibility] = useState(initialData?.addressVisibility || 'APPROXIMATE');

  // 3. Space & Hotel Room Categories
  const [bedrooms, setBedrooms] = useState(initialData?.bedrooms ?? 2);
  const [bathrooms, setBathrooms] = useState(initialData?.bathrooms ?? 1);
  const [beds, setBeds] = useState(initialData?.beds ?? 2);
  const [maxGuests, setMaxGuests] = useState(initialData?.maxGuests ?? 4);
  const [areaSqm, setAreaSqm] = useState(initialData?.areaSqm ?? 95);
  const [units, setUnits] = useState<StayUnitDraft[]>(
    initialData?.units && initialData.units.length > 0
      ? initialData.units
      : [
          {
            name: 'Deluxe Sea View Room',
            roomCategory: 'Deluxe',
            roomSizeSqm: 38,
            bedConfigText: '1 King Bed',
            quantity: 5,
            maxAdults: 2,
            maxChildren: 1,
            mealPlan: 'BREAKFAST',
            amenities: ['Balcony / Terrace', 'Sea View', 'Air Conditioning'],
            photosText: '',
            price: '140',
          },
        ]
  );

  // Conditional Specs for Long-Term & Sale
  const [leaseMinMonths, setLeaseMinMonths] = useState<number>(
    Number(initialData?.purposeSpecs?.leaseMinMonths || 6)
  );
  const [furnished, setFurnished] = useState<boolean>(
    initialData?.purposeSpecs?.furnished !== false
  );
  const [utilitiesIncluded, setUtilitiesIncluded] = useState<boolean>(
    Boolean(initialData?.purposeSpecs?.utilitiesIncluded)
  );
  const [ownershipType, setOwnershipType] = useState<string>(
    String(initialData?.purposeSpecs?.ownershipType || 'Freehold / Green Contract')
  );
  const [paymentPlan, setPaymentPlan] = useState<string>(
    String(initialData?.purposeSpecs?.paymentPlan || 'Cash or 24-month installments')
  );
  const [readyStatus, setReadyStatus] = useState<string>(
    String(initialData?.purposeSpecs?.readyStatus || 'Ready to Move')
  );

  // 4. Amenities & Safety
  const [amenities, setAmenities] = useState<string[]>(
    initialData?.amenities?.length ? initialData.amenities : ['High-Speed WiFi', 'Air Conditioning', 'Private Pool']
  );
  const [safetyFeatures, setSafetyFeatures] = useState<string[]>(
    initialData?.safetyFeatures?.length ? initialData.safetyFeatures : ['Smoke Alarm', 'First Aid Kit']
  );

  // 5. Photos
  const [coverImage, setCoverImage] = useState(
    initialData?.coverImage && initialData.coverImage !== '/talago-hero-red-sea-desert.png'
      ? initialData.coverImage
      : ''
  );
  const [galleryText, setGalleryText] = useState(
    (initialData?.galleryImages || []).filter((u) => u && u !== '/talago-hero-red-sea-desert.png').join('\n')
  );

  // 6. Pricing & Fees
  const [currency, setCurrency] = useState(initialData?.currency || 'USD');
  const [price, setPrice] = useState(initialData?.price || '140');
  const [cleaningFee, setCleaningFee] = useState(initialData?.cleaningFee || '0');
  const [securityDeposit, setSecurityDeposit] = useState(initialData?.securityDeposit || '0');

  // 7. Rules & Booking
  const [checkInTime, setCheckInTime] = useState(initialData?.checkInTime || '14:00');
  const [checkOutTime, setCheckOutTime] = useState(initialData?.checkOutTime || '12:00');
  const [minNights, setMinNights] = useState(initialData?.minNights ?? 1);
  const [maxNights, setMaxNights] = useState(initialData?.maxNights ?? 30);
  const [instantConfirm, setInstantConfirm] = useState(Boolean(initialData?.instantConfirm));
  const [houseRules, setHouseRules] = useState<string[]>(
    initialData?.houseRules?.length ? initialData.houseRules : ['No smoking indoors', 'No parties or events']
  );
  const [cancellationPolicyText, setCancellationPolicyText] = useState(
    initialData?.cancellationPolicyText || 'Free cancellation up to 48 hours before check-in.'
  );

  // 8 & 9. Translations + AI + SEO + Status
  const [translations, setTranslations] = useState<
    Record<string, { title: string; summary: string; description: string; seoTitle: string; seoDescription: string }>
  >(() => {
    const base: Record<string, { title: string; summary: string; description: string; seoTitle: string; seoDescription: string }> = {};
    for (const loc of LOCALES) {
      const existing = initialData?.translations?.[loc];
      base[loc] = {
        title: existing?.title || '',
        summary: existing?.summary || '',
        description: existing?.description || '',
        seoTitle: existing?.seoTitle || '',
        seoDescription: existing?.seoDescription || '',
      };
    }
    return base;
  });
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'PAUSED'>(
    (initialData?.status as 'DRAFT' | 'PUBLISHED' | 'PAUSED') || 'PUBLISHED'
  );
  const [aiNotes, setAiNotes] = useState('');
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [translatingAll, setTranslatingAll] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<'cover' | 'gallery' | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const onDropCover = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      if (data.url) setCoverImage(data.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingCover(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropCover,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 1,
  });

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleDestinationChange = (id: string) => {
    setDestinationId(id);
    const dest = destinations.find((d) => d.id === id);
    if (dest) {
      setCity(dest.name);
      if (dest.countryCode) setCountryCode(dest.countryCode);
    }
  };

  const handleAiGenerate = async () => {
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/stay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose,
          propertyType,
          destination: city || 'Hurghada',
          rawNotes:
            aiNotes ||
            `${propertyType} (${purpose}) in ${city}, ${bedrooms} bedrooms, up to ${maxGuests} guests, ${areaSqm} sqm.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI generation failed');
      if (data.draft) {
        const d = data.draft;
        setTranslations((prev) => ({
          ...prev,
          [activeLang]: {
            title: d.title || prev[activeLang].title,
            summary: d.summary || prev[activeLang].summary,
            description: d.description || prev[activeLang].description,
            seoTitle: d.seoTitle || prev[activeLang].seoTitle,
            seoDescription: d.seoDescription || prev[activeLang].seoDescription,
          },
        }));
        if (typeof d.bedrooms === 'number' && d.bedrooms > 0) setBedrooms(d.bedrooms);
        if (typeof d.bathrooms === 'number' && d.bathrooms > 0) setBathrooms(d.bathrooms);
        if (typeof d.beds === 'number' && d.beds > 0) setBeds(d.beds);
        if (typeof d.maxGuests === 'number' && d.maxGuests > 0) setMaxGuests(d.maxGuests);
        if (typeof d.areaSqm === 'number' && d.areaSqm > 0) setAreaSqm(d.areaSqm);
        if (d.checkInTime) setCheckInTime(String(d.checkInTime));
        if (d.checkOutTime) setCheckOutTime(String(d.checkOutTime));
        if (typeof d.minNights === 'number' && d.minNights > 0) setMinNights(d.minNights);
        if (typeof d.instantConfirm === 'boolean') setInstantConfirm(d.instantConfirm);
        if (d.cancellationPolicyText) setCancellationPolicyText(String(d.cancellationPolicyText));
        if (Array.isArray(d.amenities) && d.amenities.length > 0) {
          setAmenities((prev) => Array.from(new Set([...prev, ...d.amenities])));
        }
        if (Array.isArray(d.safetyFeatures) && d.safetyFeatures.length > 0) {
          setSafetyFeatures((prev) => Array.from(new Set([...prev, ...d.safetyFeatures])));
        }
        if (Array.isArray(d.houseRules) && d.houseRules.length > 0) {
          setHouseRules(d.houseRules.map(String));
        }
        if (Array.isArray(d.units) && d.units.length > 0) {
          setUnits(
            d.units.map((u: any) => ({
              name: String(u.name || 'Standard Room'),
              roomCategory: String(u.roomCategory || 'Standard'),
              roomSizeSqm: Number(u.roomSizeSqm) || 32,
              bedConfigText: String(u.bedConfigText || '1 Queen Bed'),
              quantity: Number(u.quantity) || 1,
              maxAdults: Number(u.maxAdults) || 2,
              maxChildren: Number(u.maxChildren) || 0,
              mealPlan: u.mealPlan || 'ROOM_ONLY',
              amenities: Array.isArray(u.amenities) ? u.amenities : ['High-Speed WiFi', 'Air Conditioning'],
              photosText: '',
              price: price || '120',
            }))
          );
        }
        setSuccessMsg('AI populated all Stay fields, amenities, rules, and room options!');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI generation failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiTranslateAll = async () => {
    const en = translations.en;
    if (!en?.title?.trim() && !en?.description?.trim()) {
      setStep(8);
      setActiveLang('en');
      setErrorMsg('Please enter English Title & Description before translating.');
      return;
    }
    setTranslatingAll(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/ai/stay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'translate',
          source: en,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI translation failed');
      if (data.translations && typeof data.translations === 'object') {
        setTranslations((prev) => {
          const next = { ...prev };
          for (const loc of LOCALES) {
            if (loc === 'en') continue;
            const tr = data.translations[loc];
            if (tr) {
              next[loc] = {
                title: tr.title || prev[loc]?.title || '',
                summary: tr.summary || prev[loc]?.summary || '',
                description: tr.description || prev[loc]?.description || '',
                seoTitle: tr.seoTitle || prev[loc]?.seoTitle || '',
                seoDescription: tr.seoDescription || prev[loc]?.seoDescription || '',
              };
            }
          }
          return next;
        });
        setSuccessMsg('Translated Stay content into all 7 languages via AI!');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI translation failed');
    } finally {
      setTranslatingAll(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const enTitle = translations.en?.title?.trim();
      const enDesc = translations.en?.description?.trim();
      if (!enTitle || !enDesc) {
        setStep(8);
        setActiveLang('en');
        throw new Error('Please fill in English Title and Description in Step 8 before saving.');
      }

      const slugBase = enTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'stay';
      const slug = initialData?.slug || `${slugBase}-${Date.now().toString(36)}`;

      const payload = {
        ...(isEdit ? { id: initialData?.id } : {}),
        slug,
        purpose,
        propertyType,
        destinationId: destinationId || null,
        countryCode,
        city,
        address,
        addressVisibility,
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        beds: Number(beds),
        maxGuests: Number(maxGuests),
        areaSqm: Number(areaSqm) || null,
        amenities,
        safetyFeatures,
        houseRules,
        checkInTime,
        checkOutTime,
        minNights: Number(minNights),
        maxNights: maxNights ? Number(maxNights) : null,
        instantConfirm,
        purposeSpecs:
          purpose === 'LONG_TERM_RENTAL'
            ? { leaseMinMonths, furnished, utilitiesIncluded }
            : purpose === 'PROPERTY_FOR_SALE'
              ? { ownershipType, paymentPlan, readyStatus }
              : null,
        cancellationPolicyText,
        currency,
        nightlyPrice: purpose === 'SHORT_TERM_STAY' ? price : null,
        monthlyPrice: purpose === 'LONG_TERM_RENTAL' ? price : null,
        salePrice: purpose === 'PROPERTY_FOR_SALE' ? price : null,
        cleaningFee,
        securityDeposit,
        coverImage,
        galleryImages: galleryText.split('\n').map((s) => s.trim()).filter(Boolean),
        status,
        translations,
        units:
          purpose === 'PROPERTY_FOR_SALE'
            ? []
            : units.map((u) => ({
                name: u.name,
                roomCategory: u.roomCategory,
                roomSizeSqm: Number(u.roomSizeSqm) || null,
                bedConfig: u.bedConfigText,
                quantity: Number(u.quantity) || 1,
                maxGuests: Number(u.maxAdults) + Number(u.maxChildren),
                maxAdults: Number(u.maxAdults) || 2,
                maxChildren: Number(u.maxChildren) || 0,
                mealPlan: u.mealPlan,
                amenities: u.amenities,
                photos: u.photosText.split('\n').map((s) => s.trim()).filter(Boolean),
                price: u.price || price,
              })),
      };

      const res = await fetch('/api/admin/stays', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save stay');

      setSuccessMsg(isEdit ? 'Property updated successfully.' : 'Property published to TALAGO Stays.');
      setTimeout(() => router.push('/admin/stays'), 700);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070F1E] text-white">
      {/* Top Bar */}
      <div className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1528]/95 backdrop-blur-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/stays"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Stays Catalog
          </Link>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#FFD700]">
              TALAGO Stay &amp; Property Studio
            </p>
            <h1 className="text-lg font-extrabold text-white">
              {translations.en?.title || (isEdit ? 'Edit Stay Property' : 'New Stay / Property')}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Top 8-Language Switcher Bar (matching UnifiedTourEditor) */}
          <div className="hidden xl:flex items-center gap-1 rounded-xl border border-white/10 bg-[#070F1E] p-1">
            {LOCALES.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setActiveLang(loc)}
                className={`rounded-lg px-2 py-1 text-[10px] font-black uppercase transition-colors ${
                  activeLang === loc ? 'bg-[#00E5FF] text-[#070F1E]' : 'text-slate-400 hover:text-white'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAiTranslateAll}
            disabled={translatingAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-black text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-60"
          >
            {translatingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
            {translatingAll ? 'Translating...' : 'AI Translate All'}
          </button>

          <button
            type="button"
            onClick={() => {
              const cur = translations[activeLang] || translations.en;
              const existingSummary = [
                'Rewrite, expand, and professionally polish this existing stay/property listing while keeping all factual details:',
                cur?.title ? `Title: ${cur.title}` : '',
                cur?.summary ? `Summary: ${cur.summary}` : '',
                cur?.description ? `Description: ${cur.description}` : '',
                `Type: ${propertyType} | Purpose: ${purpose} | City: ${city || 'Hurghada'} | Bedrooms: ${bedrooms} | Max Guests: ${maxGuests}`,
                amenities.length ? `Amenities: ${amenities.join(', ')}` : '',
              ]
                .filter(Boolean)
                .join('\n\n');
              setAiNotes(existingSummary);
              setAiModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-2 text-xs font-black text-[#00E5FF] hover:bg-[#00E5FF]/20"
            title="Rewrite & polish existing stay details using AI"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Rewrite
          </button>

          <button
            type="button"
            onClick={() => { setAiNotes(''); setAiModalOpen(true); }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD700]/40 bg-[#FFD700]/10 px-3 py-2 text-xs font-black text-[#FFD700] hover:bg-[#FFD700]/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Build Stay
          </button>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED' | 'PAUSED')}
            className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-bold text-white"
          >
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="PAUSED">Paused</option>
          </select>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-amber-500 px-5 py-2.5 text-xs font-black text-[#070F1E] hover:opacity-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            {isEdit ? 'Save Changes' : 'Save & Publish'}
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-6 px-6 py-8">
        {/* Stepper Sidebar */}
        <aside className="lg:col-span-3 space-y-1.5">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left text-xs font-bold transition-all ${
                  active
                    ? 'bg-[#FFD700]/15 text-[#FFD700] border border-[#FFD700]/40'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>
                  {s.id}. {s.title}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {successMsg}
            </div>
          )}

          {/* STEP 1: Purpose & Type */}
          {step === 1 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-6">
              <div>
                <h2 className="text-xl font-black">1. Commercial Purpose &amp; Property Type</h2>
                <p className="text-xs text-slate-400 mt-1">
                  This adapts rooms, pricing, lease terms, and booking behavior automatically.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { id: 'SHORT_TERM_STAY', title: 'Short-Term Stay', desc: 'Nightly hotels, villas & holiday homes', icon: Building2 },
                  { id: 'LONG_TERM_RENTAL', title: 'Long-Term Rental', desc: 'Monthly apartments & residential leases', icon: KeyRound },
                  { id: 'PROPERTY_FOR_SALE', title: 'Property for Sale', desc: 'Real estate sales & buyer enquiries', icon: Landmark },
                ].map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPurpose(p.id as typeof purpose)}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        purpose === p.id
                          ? 'border-[#FFD700] bg-[#FFD700]/10'
                          : 'border-white/10 bg-[#070F1E] hover:border-white/25'
                      }`}
                    >
                      <Icon className={`h-5 w-5 mb-2 ${purpose === p.id ? 'text-[#FFD700]' : 'text-slate-400'}`} />
                      <div className="font-bold text-sm">{p.title}</div>
                      <div className="text-xs text-slate-400 mt-1">{p.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Property Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(['HOTEL', 'VILLA', 'APARTMENT', 'CHALET', 'STUDIO', 'HOLIDAY_HOME', 'ROOM'] as const).map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => setPropertyType(pt)}
                      className={`rounded-xl border px-3 py-3 text-xs font-bold transition-colors flex items-center gap-2 ${
                        propertyType === pt
                          ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                          : 'border-white/10 bg-[#070F1E] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Home className="h-3.5 w-3.5" />
                      {pt.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Location & Privacy */}
          {step === 2 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
              <h2 className="text-xl font-black">2. Location &amp; Address Privacy</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Destination
                  </label>
                  <select
                    value={destinationId}
                    onChange={(e) => handleDestinationChange(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} {d.countryCode ? `(${d.countryCode})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Country Code
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Street Address / Landmark
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Marina Blvd, Sector 4"
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Address Visibility (Airbnb Privacy)
                  </label>
                  <select
                    value={addressVisibility}
                    onChange={(e) => setAddressVisibility(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                  >
                    <option value="APPROXIMATE">Approximate Area (Reveal exact after booking)</option>
                    <option value="CITY_ONLY">City &amp; District Only</option>
                    <option value="EXACT">Exact Address Public</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Conditional Space / Hotel Room Categories / Lease / Sale */}
          {step === 3 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-6">
              <h2 className="text-xl font-black">
                3. {propertyType === 'HOTEL' ? 'Hotel Room Categories & Inventory' : 'Property Space & Specs'}
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Bedrooms</label>
                  <input type="number" min={0} value={bedrooms} onChange={(e) => setBedrooms(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Bathrooms</label>
                  <input type="number" min={1} value={bathrooms} onChange={(e) => setBathrooms(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Beds</label>
                  <input type="number" min={1} value={beds} onChange={(e) => setBeds(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Max Guests</label>
                  <input type="number" min={1} value={maxGuests} onChange={(e) => setMaxGuests(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Area (m²)</label>
                  <input type="number" min={10} value={areaSqm} onChange={(e) => setAreaSqm(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
              </div>

              {/* Long-Term Lease Specs */}
              {purpose === 'LONG_TERM_RENTAL' && (
                <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-teal-300 mb-1">Min Lease (Months)</label>
                    <input type="number" min={1} value={leaseMinMonths} onChange={(e) => setLeaseMinMonths(Number(e.target.value))} className="w-full rounded-lg border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-white pt-5">
                    <input type="checkbox" checked={furnished} onChange={(e) => setFurnished(e.target.checked)} className="h-4 w-4 accent-[#00E5FF]" />
                    Fully Furnished
                  </label>
                  <label className="flex items-center gap-2 text-sm text-white pt-5">
                    <input type="checkbox" checked={utilitiesIncluded} onChange={(e) => setUtilitiesIncluded(e.target.checked)} className="h-4 w-4 accent-[#00E5FF]" />
                    Utilities Included
                  </label>
                </div>
              )}

              {/* Sale Specs */}
              {purpose === 'PROPERTY_FOR_SALE' && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-rose-300 mb-1">Ownership / Title</label>
                    <input type="text" value={ownershipType} onChange={(e) => setOwnershipType(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-rose-300 mb-1">Payment Plan</label>
                    <input type="text" value={paymentPlan} onChange={(e) => setPaymentPlan(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-rose-300 mb-1">Handover Status</label>
                    <input type="text" value={readyStatus} onChange={(e) => setReadyStatus(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                  </div>
                </div>
              )}

              {/* Booking.com Room Categories / Multi-Unit Inventory */}
              {purpose !== 'PROPERTY_FOR_SALE' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-[#FFD700]">
                        {propertyType === 'HOTEL' ? 'Room Categories (Booking.com Style)' : 'Bookable Units'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Configure bed layout, room size, meal plan, and inventory per category.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setUnits((prev) => [
                          ...prev,
                          {
                            name: `Room Category ${prev.length + 1}`,
                            roomCategory: 'Standard',
                            roomSizeSqm: 32,
                            bedConfigText: '1 Queen Bed',
                            quantity: 2,
                            maxAdults: 2,
                            maxChildren: 0,
                            mealPlan: 'ROOM_ONLY',
                            amenities: [],
                            photosText: coverImage,
                            price,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 px-3 py-2 text-xs font-bold text-[#00E5FF]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Room Category
                    </button>
                  </div>

                  {units.map((u, idx) => (
                    <div key={idx} className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-[#00E5FF]">
                          Category #{idx + 1}
                        </span>
                        {units.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setUnits((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-xs text-red-400 hover:underline inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={u.name}
                          onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                          placeholder="Room Name (e.g. Deluxe Sea View)"
                          className="rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                        />
                        <select
                          value={u.roomCategory}
                          onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, roomCategory: e.target.value } : x)))}
                          className="rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                        >
                          <option value="Standard">Standard</option>
                          <option value="Deluxe">Deluxe</option>
                          <option value="Suite">Suite</option>
                          <option value="Family">Family Room</option>
                          <option value="Studio">Studio</option>
                        </select>
                        <select
                          value={u.mealPlan}
                          onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, mealPlan: e.target.value as StayUnitDraft['mealPlan'] } : x)))}
                          className="rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                        >
                          <option value="ROOM_ONLY">Room Only</option>
                          <option value="BREAKFAST">Breakfast Included</option>
                          <option value="HALF_BOARD">Half Board</option>
                          <option value="ALL_INCLUSIVE">All Inclusive</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Bed Config</label>
                          <input type="text" value={u.bedConfigText} onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, bedConfigText: e.target.value } : x)))} className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Size (m²)</label>
                          <input type="number" value={u.roomSizeSqm} onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, roomSizeSqm: Number(e.target.value) } : x)))} className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Rooms Qty</label>
                          <input type="number" min={1} value={u.quantity} onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x)))} className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Adults</label>
                          <input type="number" min={1} value={u.maxAdults} onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, maxAdults: Number(e.target.value) } : x)))} className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Children</label>
                          <input type="number" min={0} value={u.maxChildren} onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, maxChildren: Number(e.target.value) } : x)))} className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Rate ({currency})</label>
                          <input type="number" min={1} value={u.price} onChange={(e) => setUnits((p) => p.map((x, i) => (i === idx ? { ...x, price: e.target.value } : x)))} className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs text-white" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Categorized Amenities & Safety */}
          {step === 4 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-6">
              <h2 className="text-xl font-black">4. Amenities &amp; Safety Features</h2>
              {Object.entries(AMENITY_GROUPS).map(([group, items]) => (
                <div key={group} className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#00E5FF]">{group}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {items.map((item) => {
                      const active = amenities.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleItem(amenities, setAmenities, item)}
                          className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-white'
                              : 'border-white/10 bg-[#070F1E] text-slate-400 hover:text-white'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="space-y-2.5 pt-4 border-t border-white/10">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#FFD700]">Safety &amp; Security</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SAFETY_ITEMS.map((item) => {
                    const active = safetyFeatures.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(safetyFeatures, setSafetyFeatures, item)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#FFD700] bg-[#FFD700]/15 text-white'
                            : 'border-white/10 bg-[#070F1E] text-slate-400 hover:text-white'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Photos & Media (Upload + MediaLibraryModal) */}
          {step === 5 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-black">5. Photos &amp; Media Gallery</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMediaTarget('cover')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-2 text-xs font-bold text-[#00E5FF]"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Choose Cover from Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaTarget('gallery')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD700]/40 bg-[#FFD700]/10 px-3 py-2 text-xs font-bold text-[#FFD700]"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Add Gallery from Studio
                  </button>
                </div>
              </div>

              <div
                {...getRootProps()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  isDragActive ? 'border-[#00E5FF] bg-[#00E5FF]/10' : 'border-white/15 bg-[#070F1E] hover:border-white/30'
                }`}
              >
                <input {...getInputProps()} />
                {uploadingCover ? (
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#00E5FF]" />
                ) : (
                  <UploadCloud className="mx-auto h-7 w-7 text-[#00E5FF]" />
                )}
                <p className="mt-2 text-xs font-bold text-white">
                  Drag &amp; drop Cover Photo here, or click to upload
                </p>
                <p className="mt-1 text-[11px] text-slate-400">PNG, JPG, WebP</p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Cover Image Path / URL
                </label>
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Gallery Images (one path/URL per line)
                </label>
                <textarea
                  rows={5}
                  value={galleryText}
                  onChange={(e) => setGalleryText(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white font-mono"
                />
              </div>
            </div>
          )}

          {/* STEP 6: Pricing & Fees */}
          {step === 6 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
              <h2 className="text-xl font-black">6. Pricing, Cleaning Fee &amp; Security Deposit</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Currency</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white">
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="EGP">EGP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">
                    {purpose === 'PROPERTY_FOR_SALE' ? 'Sale Price' : purpose === 'LONG_TERM_RENTAL' ? 'Monthly Rent' : 'Base Nightly Rate'}
                  </label>
                  <input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Cleaning Fee</label>
                  <input type="number" min={0} value={cleaningFee} onChange={(e) => setCleaningFee(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Security Deposit</label>
                  <input type="number" min={0} value={securityDeposit} onChange={(e) => setSecurityDeposit(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: Rules & Booking */}
          {step === 7 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
              <h2 className="text-xl font-black">7. House Rules, Check-in &amp; Booking Policy</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Check-in</label>
                  <input type="time" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Check-out</label>
                  <input type="time" value={checkOutTime} onChange={(e) => setCheckOutTime(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Min Nights</label>
                  <input type="number" min={1} value={minNights} onChange={(e) => setMinNights(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Max Nights</label>
                  <input type="number" min={1} value={maxNights} onChange={(e) => setMaxNights(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#070F1E] p-4">
                <input type="checkbox" checked={instantConfirm} onChange={(e) => setInstantConfirm(e.target.checked)} className="h-4 w-4 accent-[#00E5FF]" />
                <div>
                  <span className="text-sm font-bold text-white block">Enable Instant Book</span>
                  <span className="text-xs text-slate-400">Guests confirm immediately when unit availability matches.</span>
                </div>
              </label>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">House Rules</label>
                <div className="flex flex-wrap gap-2">
                  {HOUSE_RULE_PRESETS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleItem(houseRules, setHouseRules, r)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        houseRules.includes(r)
                          ? 'border-[#FFD700] bg-[#FFD700]/15 text-[#FFD700]'
                          : 'border-white/10 bg-[#070F1E] text-slate-400'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Cancellation Policy
                </label>
                <textarea
                  rows={3}
                  value={cancellationPolicyText}
                  onChange={(e) => setCancellationPolicyText(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>
          )}

          {/* STEP 8: AI Stay Assistant & 8-Language Translations */}
          {step === 8 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-black">8. AI Stay Assistant &amp; 8-Language Content</h2>
                <div className="flex flex-wrap gap-1.5">
                  {LOCALES.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setActiveLang(loc)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-black uppercase ${
                        activeLang === loc ? 'bg-[#00E5FF] text-[#070F1E]' : 'bg-[#070F1E] text-slate-400 hover:text-white'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#FFD700]/30 bg-[#070F1E] p-4 flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  placeholder="Describe highlights for AI Stay Assistant..."
                  className="flex-1 rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={handleAiGenerate}
                  disabled={aiLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFD700] px-4 py-2 text-xs font-black text-[#070F1E]"
                >
                  {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  AI Generate ({activeLang.toUpperCase()})
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Title ({activeLang.toUpperCase()}) *
                  </label>
                  <input
                    type="text"
                    value={translations[activeLang]?.title || ''}
                    onChange={(e) =>
                      setTranslations((prev) => ({
                        ...prev,
                        [activeLang]: { ...prev[activeLang], title: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Card Summary ({activeLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={translations[activeLang]?.summary || ''}
                    onChange={(e) =>
                      setTranslations((prev) => ({
                        ...prev,
                        [activeLang]: { ...prev[activeLang], summary: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Full Description ({activeLang.toUpperCase()}) *
                  </label>
                  <textarea
                    rows={5}
                    value={translations[activeLang]?.description || ''}
                    onChange={(e) =>
                      setTranslations((prev) => ({
                        ...prev,
                        [activeLang]: { ...prev[activeLang], description: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: SEO & Publish */}
          {step === 9 && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
              <h2 className="text-xl font-black">9. SEO &amp; Publish Review</h2>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  SEO Title ({activeLang.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={translations[activeLang]?.seoTitle || ''}
                  onChange={(e) =>
                    setTranslations((prev) => ({
                      ...prev,
                      [activeLang]: { ...prev[activeLang], seoTitle: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  SEO Meta Description ({activeLang.toUpperCase()})
                </label>
                <textarea
                  rows={3}
                  value={translations[activeLang]?.seoDescription || ''}
                  onChange={(e) =>
                    setTranslations((prev) => ({
                      ...prev,
                      [activeLang]: { ...prev[activeLang], seoDescription: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-[#070F1E] p-4 text-xs text-slate-300 space-y-1">
                <div><strong>Purpose:</strong> {purpose} · <strong>Type:</strong> {propertyType}</div>
                <div><strong>Location:</strong> {city} ({countryCode}) · <strong>Units/Categories:</strong> {units.length}</div>
                <div><strong>Rate:</strong> {price} {currency} · <strong>Status:</strong> {status}</div>
              </div>
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300 disabled:opacity-40"
            >
              Previous Step
            </button>
            {step < 9 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(9, s + 1))}
                className="rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black text-[#070F1E]"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFD700] px-6 py-2.5 text-xs font-black text-[#070F1E]"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? 'Save Changes' : 'Save & Publish Property'}
              </button>
            )}
          </div>
        </div>
      </div>
      {/* Media Library Modal */}
      <MediaLibraryModal
        isOpen={mediaTarget !== null}
        onClose={() => setMediaTarget(null)}
        multiple={mediaTarget === 'gallery'}
        onSelect={(urls) => {
          if (mediaTarget === 'cover' && urls[0]) {
            setCoverImage(urls[0]);
          } else if (mediaTarget === 'gallery' && urls.length > 0) {
            const existing = galleryText.split('\n').map((s) => s.trim()).filter(Boolean);
            setGalleryText(Array.from(new Set([...existing, ...urls])).join('\n'));
          }
          setMediaTarget(null);
        }}
        title={mediaTarget === 'cover' ? 'Select Stay Cover Photo' : 'Add Gallery Photos'}
      />

      {/* AI Build Entire Stay Modal */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-3xl border border-[#FFD700]/30 bg-[#0B1528] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-[#FFD700]">
                <Sparkles className="h-4 w-4" />
                AI Build Entire Stay from Text ({activeLang.toUpperCase()})
              </div>
              <button type="button" onClick={() => setAiModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Paste a hotel brochure, villa listing, or property notes. AI will generate title, summary, description, amenities, and SEO in {activeLang.toUpperCase()}.
            </p>
            <textarea
              rows={5}
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="e.g. 5-star beachfront resort in Hurghada with 120 rooms, Deluxe Sea View suites, private beach, spa, airport shuttle..."
              className="w-full rounded-2xl border border-white/10 bg-[#070F1E] p-4 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={async () => {
                  await handleAiGenerate();
                  setAiModalOpen(false);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFD700] px-5 py-2 text-xs font-black text-[#070F1E]"
              >
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Generate Stay Content
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
