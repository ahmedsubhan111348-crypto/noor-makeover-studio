import { updateProfile, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_SALON_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
} from '../data/seedData';
import {
  FIELD_LIMITS,
  OperationType,
  type AppointmentInquiry,
  type GalleryAspectRatio,
  type GalleryCategory,
  type GalleryItem,
  type InquirySource,
  type InquiryStatus,
  type SalonSettings,
  type ServiceCategory,
  type ServiceItem,
  type TestimonialItem,
  type UserProfile,
} from '../types';
import { auth, db, handleFirestoreError, storage } from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}-${stamp}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function isAllowedUrlOrEmpty(val: string, maxLen: number): boolean {
  const trimmed = val.trim();
  if (trimmed.length > maxLen) return false;
  if (trimmed === '') return true;
  return (
    /^https:\/\/.+/.test(trimmed) ||
    /^\/src\/assets\/images\/[a-zA-Z0-9_\-.]+$/.test(trimmed)
  );
}

export function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export interface SeedDatabaseResult {
  createdServices: number;
  createdGallery: number;
  createdTestimonials: number;
  createdSettings: boolean;
  skippedCount: number;
}

/**
 * Idempotently seeds missing default salon services, gallery showcase, demo testimonials,
 * and settings into Firestore without overwriting existing documents or immutable createdAt
 * timestamps. Admin-only action executed from the Admin Dashboard.
 */
export async function seedInitialDatabase(): Promise<SeedDatabaseResult> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Please sign in with your verified Google administrator account first.');
  }

  // Ensure the freshest verified ID token is attached before writing
  try {
    await currentUser.getIdToken(true);
  } catch {
    // Proceed with current cached token if offline refresh momentarily fails
  }

  const readExistingIds = async (colName: string): Promise<Set<string>> => {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(200)));
      return new Set(snap.docs.map((d) => d.id));
    } catch {
      return new Set<string>();
    }
  };

  const [existingServiceIds, existingGalleryIds, existingReviewIds, settingsSnap] =
    await Promise.all([
      readExistingIds('services'),
      readExistingIds('gallery'),
      readExistingIds('testimonials'),
      getDoc(doc(db, 'settings', 'salon')).catch(() => null),
    ]);

  const missingServices = DEFAULT_SERVICES.filter((s) => !existingServiceIds.has(s.id));
  const missingGallery = DEFAULT_GALLERY_ITEMS.filter((g) => !existingGalleryIds.has(g.id));
  const missingReviews = DEFAULT_TESTIMONIALS.filter((r) => !existingReviewIds.has(r.id));
  const shouldCreateSettings = !settingsSnap || !settingsSnap.exists();

  const skippedCount =
    (DEFAULT_SERVICES.length - missingServices.length) +
    (DEFAULT_GALLERY_ITEMS.length - missingGallery.length) +
    (DEFAULT_TESTIMONIALS.length - missingReviews.length) +
    (shouldCreateSettings ? 0 : 1);

  const CHUNK_SIZE = 10;

  // 1. Seed missing services in safe 10-document batches
  for (let i = 0; i < missingServices.length; i += CHUNK_SIZE) {
    const chunk = missingServices.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const service of chunk) {
      batch.set(doc(db, 'services', service.id), {
        title: sanitizeText(service.title, FIELD_LIMITS.service.titleMax),
        category: service.category,
        description: sanitizeText(service.description, FIELD_LIMITS.service.descriptionMax),
        priceLabel: sanitizeText(service.priceLabel, FIELD_LIMITS.service.priceLabelMax),
        duration: sanitizeText(service.duration, FIELD_LIMITS.service.durationMax),
        imageUrl: sanitizeText(service.imageUrl, FIELD_LIMITS.service.imageUrlMax),
        featured: Boolean(service.featured),
        isActive: Boolean(service.isActive),
        sortOrder: Math.max(0, Math.min(1000, Number(service.sortOrder) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `services/seed-batch-${Math.floor(i / CHUNK_SIZE) + 1}`);
    }
  }

  // 2. Seed missing gallery items
  if (missingGallery.length > 0) {
    const batch = writeBatch(db);
    for (const item of missingGallery) {
      batch.set(doc(db, 'gallery', item.id), {
        title: sanitizeText(item.title, FIELD_LIMITS.gallery.titleMax),
        category: item.category,
        caption: sanitizeText(item.caption, FIELD_LIMITS.gallery.captionMax),
        imageUrl: sanitizeText(item.imageUrl, FIELD_LIMITS.gallery.imageUrlMax),
        beforeImageUrl: sanitizeText(item.beforeImageUrl, FIELD_LIMITS.gallery.imageUrlMax),
        isBeforeAfter: Boolean(item.isBeforeAfter),
        isDemo: Boolean(item.isDemo),
        isPublished: Boolean(item.isPublished),
        aspectRatio: item.aspectRatio,
        sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'gallery/seed-batch');
    }
  }

  // 3. Seed missing demo testimonials
  if (missingReviews.length > 0) {
    const batch = writeBatch(db);
    for (const review of missingReviews) {
      batch.set(doc(db, 'testimonials', review.id), {
        clientName: sanitizeText(review.clientName, FIELD_LIMITS.testimonial.clientNameMax),
        serviceName: sanitizeText(review.serviceName, FIELD_LIMITS.testimonial.serviceNameMax),
        quote: sanitizeText(review.quote, FIELD_LIMITS.testimonial.quoteMax),
        rating: Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5))),
        isDemo: Boolean(review.isDemo),
        isPublished: Boolean(review.isPublished),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'testimonials/seed-batch');
    }
  }

  // 4. Create salon settings singleton only if it does not already exist
  if (shouldCreateSettings) {
    try {
      await setDoc(doc(db, 'settings', 'salon'), {
        brandName: DEFAULT_SALON_SETTINGS.brandName,
        tagline: DEFAULT_SALON_SETTINGS.tagline,
        whatsappNumber: DEFAULT_SALON_SETTINGS.whatsappNumber,
        whatsappLink: DEFAULT_SALON_SETTINGS.whatsappLink,
        address: DEFAULT_SALON_SETTINGS.address,
        city: DEFAULT_SALON_SETTINGS.city,
        googleMapsEmbedUrl: DEFAULT_SALON_SETTINGS.googleMapsEmbedUrl,
        googleMapsLink: DEFAULT_SALON_SETTINGS.googleMapsLink,
        businessHours: DEFAULT_SALON_SETTINGS.businessHours,
        instagramUrl: DEFAULT_SALON_SETTINGS.instagramUrl,
        facebookUrl: DEFAULT_SALON_SETTINGS.facebookUrl,
        aboutHeading: DEFAULT_SALON_SETTINGS.aboutHeading,
        aboutDescription: DEFAULT_SALON_SETTINGS.aboutDescription,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'settings/salon');
    }
  }

  return {
    createdServices: missingServices.length,
    createdGallery: missingGallery.length,
    createdTestimonials: missingReviews.length,
    createdSettings: shouldCreateSettings,
    skippedCount,
  };
}

// --- SERVICES CRUD ---

export interface ServiceInput {
  title: string;
  category: ServiceCategory;
  description: string;
  priceLabel: string;
  duration: string;
  imageUrl: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export async function createService(input: ServiceInput): Promise<string> {
  const id = makeSafeId('svc');
  const title = sanitizeText(input.title, FIELD_LIMITS.service.titleMax);
  const description = sanitizeText(input.description, FIELD_LIMITS.service.descriptionMax);
  const imageUrl = sanitizeText(input.imageUrl, FIELD_LIMITS.service.imageUrlMax);

  if (title.length < FIELD_LIMITS.service.titleMin) {
    throw new Error('Service title must be at least 2 characters.');
  }
  if (description.length < FIELD_LIMITS.service.descriptionMin) {
    throw new Error('Service description must be at least 5 characters.');
  }
  if (!isAllowedUrlOrEmpty(imageUrl, FIELD_LIMITS.service.imageUrlMax)) {
    throw new Error('Image URL must start with https:// or be left blank.');
  }

  try {
    await setDoc(doc(db, 'services', id), {
      title,
      category: input.category,
      description,
      priceLabel: sanitizeText(input.priceLabel, FIELD_LIMITS.service.priceLabelMax),
      duration: sanitizeText(input.duration, FIELD_LIMITS.service.durationMax),
      imageUrl,
      featured: Boolean(input.featured),
      isActive: Boolean(input.isActive),
      sortOrder: Math.max(0, Math.min(1000, Number(input.sortOrder) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `services/${id}`);
  }
}

export async function updateService(
  id: string,
  input: Partial<ServiceInput>,
  existing?: ServiceItem,
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.title !== undefined) {
    const clean = sanitizeText(input.title, FIELD_LIMITS.service.titleMax);
    if (clean.length < FIELD_LIMITS.service.titleMin) {
      throw new Error('Service title must be at least 2 characters.');
    }
    payload.title = clean;
  }
  if (input.category !== undefined) payload.category = input.category;
  if (input.description !== undefined) {
    const clean = sanitizeText(input.description, FIELD_LIMITS.service.descriptionMax);
    if (clean.length < FIELD_LIMITS.service.descriptionMin) {
      throw new Error('Service description must be at least 5 characters.');
    }
    payload.description = clean;
  }
  if (input.priceLabel !== undefined) {
    payload.priceLabel = sanitizeText(input.priceLabel, FIELD_LIMITS.service.priceLabelMax);
  }
  if (input.duration !== undefined) {
    payload.duration = sanitizeText(input.duration, FIELD_LIMITS.service.durationMax);
  }
  if (input.imageUrl !== undefined) {
    const clean = sanitizeText(input.imageUrl, FIELD_LIMITS.service.imageUrlMax);
    if (!isAllowedUrlOrEmpty(clean, FIELD_LIMITS.service.imageUrlMax)) {
      throw new Error('Image URL must start with https:// or be left blank.');
    }
    payload.imageUrl = clean;
  }
  if (input.featured !== undefined) payload.featured = Boolean(input.featured);
  if (input.isActive !== undefined) payload.isActive = Boolean(input.isActive);
  if (input.sortOrder !== undefined) {
    payload.sortOrder = Math.max(0, Math.min(1000, Number(input.sortOrder) || 0));
  }

  try {
    if (existing && !existing.createdAt) {
      // Seeded locally only — create the doc first.
      await setDoc(doc(db, 'services', id), {
        title: (payload.title as string) ?? existing.title,
        category: (payload.category as ServiceCategory) ?? existing.category,
        description: (payload.description as string) ?? existing.description,
        priceLabel: (payload.priceLabel as string) ?? existing.priceLabel,
        duration: (payload.duration as string) ?? existing.duration,
        imageUrl: (payload.imageUrl as string) ?? existing.imageUrl,
        featured: (payload.featured as boolean) ?? existing.featured,
        isActive: (payload.isActive as boolean) ?? existing.isActive,
        sortOrder: (payload.sortOrder as number) ?? existing.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'services', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `services/${id}`);
  }
}

export async function deleteService(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

// --- GALLERY CRUD & STORAGE UPLOAD ---

export async function uploadGalleryImageFile(file: File): Promise<string> {
  const maxBytes = 8 * 1024 * 1024;
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > maxBytes) {
    throw new Error('Image file must be smaller than 8 MB.');
  }

  const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'jpg';
  const fileName = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, fileName);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export interface GalleryInput {
  title: string;
  category: GalleryCategory;
  caption: string;
  imageUrl: string;
  beforeImageUrl: string;
  isBeforeAfter: boolean;
  isDemo: boolean;
  isPublished: boolean;
  aspectRatio: GalleryAspectRatio;
  sortOrder: number;
}

export async function createGalleryItem(input: GalleryInput): Promise<string> {
  const id = makeSafeId('gal');
  const title = sanitizeText(input.title, FIELD_LIMITS.gallery.titleMax);
  const imageUrl = sanitizeText(input.imageUrl, FIELD_LIMITS.gallery.imageUrlMax);
  const beforeImageUrl = sanitizeText(input.beforeImageUrl, FIELD_LIMITS.gallery.imageUrlMax);

  if (title.length < FIELD_LIMITS.gallery.titleMin) {
    throw new Error('Title must be at least 2 characters.');
  }
  if (imageUrl.length < FIELD_LIMITS.gallery.imageUrlMin || !isAllowedUrlOrEmpty(imageUrl, FIELD_LIMITS.gallery.imageUrlMax)) {
    throw new Error('Primary image URL must start with https://');
  }
  if (!isAllowedUrlOrEmpty(beforeImageUrl, FIELD_LIMITS.gallery.imageUrlMax)) {
    throw new Error('Before image URL must start with https:// or be left blank.');
  }

  try {
    await setDoc(doc(db, 'gallery', id), {
      title,
      category: input.category,
      caption: sanitizeText(input.caption, FIELD_LIMITS.gallery.captionMax),
      imageUrl,
      beforeImageUrl,
      isBeforeAfter: Boolean(input.isBeforeAfter && beforeImageUrl),
      isDemo: Boolean(input.isDemo),
      isPublished: Boolean(input.isPublished),
      aspectRatio: input.aspectRatio,
      sortOrder: Math.max(0, Math.min(1000, Number(input.sortOrder) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gallery/${id}`);
  }
}

export async function updateGalleryItem(
  id: string,
  input: Partial<GalleryInput>,
  existing?: GalleryItem,
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.title !== undefined) payload.title = sanitizeText(input.title, FIELD_LIMITS.gallery.titleMax);
  if (input.category !== undefined) payload.category = input.category;
  if (input.caption !== undefined) payload.caption = sanitizeText(input.caption, FIELD_LIMITS.gallery.captionMax);
  if (input.imageUrl !== undefined) {
    const clean = sanitizeText(input.imageUrl, FIELD_LIMITS.gallery.imageUrlMax);
    if (!clean || !isAllowedUrlOrEmpty(clean, FIELD_LIMITS.gallery.imageUrlMax)) {
      throw new Error('Image URL must start with https://');
    }
    payload.imageUrl = clean;
  }
  if (input.beforeImageUrl !== undefined) {
    const clean = sanitizeText(input.beforeImageUrl, FIELD_LIMITS.gallery.imageUrlMax);
    if (!isAllowedUrlOrEmpty(clean, FIELD_LIMITS.gallery.imageUrlMax)) {
      throw new Error('Before image URL must start with https:// or be blank.');
    }
    payload.beforeImageUrl = clean;
  }
  if (input.isBeforeAfter !== undefined) payload.isBeforeAfter = Boolean(input.isBeforeAfter);
  if (input.isDemo !== undefined) payload.isDemo = Boolean(input.isDemo);
  if (input.isPublished !== undefined) payload.isPublished = Boolean(input.isPublished);
  if (input.aspectRatio !== undefined) payload.aspectRatio = input.aspectRatio;
  if (input.sortOrder !== undefined) {
    payload.sortOrder = Math.max(0, Math.min(1000, Number(input.sortOrder) || 0));
  }

  try {
    if (existing && !existing.createdAt) {
      await setDoc(doc(db, 'gallery', id), {
        title: (payload.title as string) ?? existing.title,
        category: (payload.category as GalleryCategory) ?? existing.category,
        caption: (payload.caption as string) ?? existing.caption,
        imageUrl: (payload.imageUrl as string) ?? existing.imageUrl,
        beforeImageUrl: (payload.beforeImageUrl as string) ?? existing.beforeImageUrl,
        isBeforeAfter: (payload.isBeforeAfter as boolean) ?? existing.isBeforeAfter,
        isDemo: (payload.isDemo as boolean) ?? existing.isDemo,
        isPublished: (payload.isPublished as boolean) ?? existing.isPublished,
        aspectRatio: (payload.aspectRatio as GalleryAspectRatio) ?? existing.aspectRatio,
        sortOrder: (payload.sortOrder as number) ?? existing.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'gallery', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gallery/${id}`);
  }
}

export async function deleteGalleryItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

// --- TESTIMONIALS CRUD ---

export interface TestimonialInput {
  clientName: string;
  serviceName: string;
  quote: string;
  rating: number;
  isDemo: boolean;
  isPublished: boolean;
}

export async function createTestimonial(input: TestimonialInput): Promise<string> {
  const id = makeSafeId('rev');
  const clientName = sanitizeText(input.clientName, FIELD_LIMITS.testimonial.clientNameMax);
  const serviceName = sanitizeText(input.serviceName, FIELD_LIMITS.testimonial.serviceNameMax);
  const quote = sanitizeText(input.quote, FIELD_LIMITS.testimonial.quoteMax);

  if (clientName.length < FIELD_LIMITS.testimonial.clientNameMin) {
    throw new Error('Client name must be at least 2 characters.');
  }
  if (serviceName.length < FIELD_LIMITS.testimonial.serviceNameMin) {
    throw new Error('Service name must be at least 2 characters.');
  }
  if (quote.length < FIELD_LIMITS.testimonial.quoteMin) {
    throw new Error('Review quote must be at least 10 characters.');
  }

  try {
    await setDoc(doc(db, 'testimonials', id), {
      clientName,
      serviceName,
      quote,
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
      isDemo: Boolean(input.isDemo),
      isPublished: Boolean(input.isPublished),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `testimonials/${id}`);
  }
}

export async function updateTestimonial(
  id: string,
  input: Partial<TestimonialInput>,
  existing?: TestimonialItem,
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.clientName !== undefined) {
    payload.clientName = sanitizeText(input.clientName, FIELD_LIMITS.testimonial.clientNameMax);
  }
  if (input.serviceName !== undefined) {
    payload.serviceName = sanitizeText(input.serviceName, FIELD_LIMITS.testimonial.serviceNameMax);
  }
  if (input.quote !== undefined) {
    payload.quote = sanitizeText(input.quote, FIELD_LIMITS.testimonial.quoteMax);
  }
  if (input.rating !== undefined) {
    payload.rating = Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5)));
  }
  if (input.isDemo !== undefined) payload.isDemo = Boolean(input.isDemo);
  if (input.isPublished !== undefined) payload.isPublished = Boolean(input.isPublished);

  try {
    if (existing && !existing.createdAt) {
      await setDoc(doc(db, 'testimonials', id), {
        clientName: (payload.clientName as string) ?? existing.clientName,
        serviceName: (payload.serviceName as string) ?? existing.serviceName,
        quote: (payload.quote as string) ?? existing.quote,
        rating: (payload.rating as number) ?? existing.rating,
        isDemo: (payload.isDemo as boolean) ?? existing.isDemo,
        isPublished: (payload.isPublished as boolean) ?? existing.isPublished,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'testimonials', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `testimonials/${id}`);
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
  }
}

// --- SALON SETTINGS ---

export async function saveSalonSettings(settings: SalonSettings): Promise<void> {
  const brandName = sanitizeText(settings.brandName, FIELD_LIMITS.settings.brandNameMax);
  const whatsappNumber = sanitizeText(settings.whatsappNumber, FIELD_LIMITS.settings.whatsappMax);
  if (brandName.length < FIELD_LIMITS.settings.brandNameMin) {
    throw new Error('Brand name must be at least 2 characters.');
  }
  if (
    whatsappNumber.length < FIELD_LIMITS.settings.whatsappMin ||
    !FIELD_LIMITS.settings.whatsappPattern.test(whatsappNumber)
  ) {
    throw new Error('WhatsApp number may only contain +, digits, and spaces (8–24 chars).');
  }

  const urlsToCheck: [string, string, number][] = [
    ['WhatsApp Link', settings.whatsappLink, FIELD_LIMITS.settings.whatsappLinkMax],
    ['Google Maps Embed URL', settings.googleMapsEmbedUrl, FIELD_LIMITS.settings.mapsEmbedMax],
    ['Google Maps Link', settings.googleMapsLink, FIELD_LIMITS.settings.mapsLinkMax],
    ['Instagram URL', settings.instagramUrl, FIELD_LIMITS.settings.socialMax],
    ['Facebook URL', settings.facebookUrl, FIELD_LIMITS.settings.socialMax],
  ];
  for (const [label, val, max] of urlsToCheck) {
    if (!isAllowedUrlOrEmpty(val, max)) {
      throw new Error(`${label} must begin with https:// or be left blank.`);
    }
  }

  try {
    await setDoc(doc(db, 'settings', 'salon'), {
      brandName,
      tagline: sanitizeText(settings.tagline, FIELD_LIMITS.settings.taglineMax),
      whatsappNumber,
      whatsappLink: sanitizeText(settings.whatsappLink, FIELD_LIMITS.settings.whatsappLinkMax),
      address: sanitizeText(settings.address, FIELD_LIMITS.settings.addressMax),
      city: sanitizeText(settings.city, FIELD_LIMITS.settings.cityMax),
      googleMapsEmbedUrl: sanitizeText(
        settings.googleMapsEmbedUrl,
        FIELD_LIMITS.settings.mapsEmbedMax,
      ),
      googleMapsLink: sanitizeText(settings.googleMapsLink, FIELD_LIMITS.settings.mapsLinkMax),
      businessHours: sanitizeText(settings.businessHours, FIELD_LIMITS.settings.hoursMax),
      instagramUrl: sanitizeText(settings.instagramUrl, FIELD_LIMITS.settings.socialMax),
      facebookUrl: sanitizeText(settings.facebookUrl, FIELD_LIMITS.settings.socialMax),
      aboutHeading: sanitizeText(settings.aboutHeading, FIELD_LIMITS.settings.aboutHeadingMax),
      aboutDescription: sanitizeText(
        settings.aboutDescription,
        FIELD_LIMITS.settings.aboutDescriptionMax,
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/salon');
  }
}

// --- APPOINTMENT INQUIRIES ---

export interface InquiryInput {
  clientName: string;
  phone: string;
  serviceName: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  source?: InquirySource;
}

export async function submitAppointmentInquiry(input: InquiryInput): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Please sign in with a verified account to submit an appointment request.');
  }

  const id = makeSafeId('inq');
  const clientName = sanitizeText(input.clientName, FIELD_LIMITS.inquiry.clientNameMax);
  const phone = sanitizeText(input.phone, FIELD_LIMITS.inquiry.phoneMax);
  const serviceName = sanitizeText(input.serviceName, FIELD_LIMITS.inquiry.serviceNameMax);

  if (clientName.length < FIELD_LIMITS.inquiry.clientNameMin) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (
    phone.length < FIELD_LIMITS.inquiry.phoneMin ||
    !FIELD_LIMITS.inquiry.phonePattern.test(phone)
  ) {
    throw new Error('Please enter a valid phone or WhatsApp number.');
  }
  if (serviceName.length < FIELD_LIMITS.inquiry.serviceNameMin) {
    throw new Error('Please select a service.');
  }

  try {
    await setDoc(doc(collection(db, 'inquiries'), id), {
      userId: currentUser.uid,
      clientName,
      phone,
      serviceName,
      preferredDate: sanitizeText(input.preferredDate, FIELD_LIMITS.inquiry.dateMax),
      preferredTime: sanitizeText(input.preferredTime, FIELD_LIMITS.inquiry.timeMax),
      notes: sanitizeText(input.notes, FIELD_LIMITS.inquiry.notesMax),
      status: 'new',
      source: input.source ?? 'website',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

// --- USER PROFILES (/users/{uid}, locked customer role) ---

export interface UserProfileUpdateInput {
  fullName: string;
  phone: string;
  city: string;
}

export async function ensureUserProfile(user: User): Promise<UserProfile | null> {
  if (!user.emailVerified || !user.email) return null;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (!data.emailVerified && user.emailVerified) {
        await updateDoc(userRef, {
          emailVerified: true,
          updatedAt: serverTimestamp(),
        });
        return { ...data, emailVerified: true };
      }
      return data;
    }

    const fallbackName = user.email.split('@')[0] || 'Salon Member';
    const rawName = (user.displayName || fallbackName).trim();
    const safeName =
      rawName.length >= FIELD_LIMITS.user.fullNameMin
        ? rawName.slice(0, FIELD_LIMITS.user.fullNameMax)
        : 'Salon Member';

    const newProfile: UserProfile = {
      uid: user.uid,
      fullName: safeName,
      email: user.email,
      phone: '',
      city: '',
      role: 'customer',
      emailVerified: true,
    };

    await setDoc(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  input: UserProfileUpdateInput,
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified || currentUser.uid !== uid) {
    throw new Error('You must be signed in with a verified account to update your profile.');
  }

  const fullName = sanitizeText(input.fullName, FIELD_LIMITS.user.fullNameMax);
  const phone = sanitizeText(input.phone, FIELD_LIMITS.user.phoneMax);
  const city = sanitizeText(input.city, FIELD_LIMITS.user.cityMax);

  if (fullName.length < FIELD_LIMITS.user.fullNameMin) {
    throw new Error('Full name must be at least 2 characters.');
  }
  if (!FIELD_LIMITS.user.phonePattern.test(phone)) {
    throw new Error('Phone number may only include +, digits, spaces, hyphens, and parentheses.');
  }

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      await updateDoc(userRef, {
        fullName,
        phone,
        city,
        emailVerified: true,
        updatedAt: serverTimestamp(),
      });
    } else if (currentUser.email) {
      await setDoc(userRef, {
        uid,
        fullName,
        email: currentUser.email,
        phone,
        city,
        role: 'customer',
        emailVerified: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (currentUser.displayName !== fullName) {
      await updateProfile(currentUser, { displayName: fullName });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryStatus,
  notes?: string,
  existing?: AppointmentInquiry,
): Promise<void> {
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (notes !== undefined) {
    payload.notes = sanitizeText(notes, FIELD_LIMITS.inquiry.notesMax);
  } else if (existing) {
    payload.notes = existing.notes;
  }

  try {
    await updateDoc(doc(db, 'inquiries', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}

export async function deleteInquiry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${id}`);
  }
}
