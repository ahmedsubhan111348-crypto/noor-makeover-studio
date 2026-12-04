export type ServiceCategory =
  | 'MAKEUP'
  | 'HAIR'
  | 'SKINCARE'
  | 'GROOMING'
  | 'NAILS'
  | 'OTHER';

export type GalleryCategory =
  | 'Bridal'
  | 'Makeup'
  | 'Hairstyles'
  | 'Interior'
  | 'Transformations'
  | 'Nails & Mehndi';

export type GalleryAspectRatio = 'portrait' | 'landscape' | 'square';

export type InquiryStatus =
  | 'new'
  | 'contacted'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type InquirySource = 'website' | 'whatsapp';

export interface ServiceItem {
  id: string;
  title: string;
  category: ServiceCategory;
  description: string;
  priceLabel: string;
  duration: string;
  imageUrl: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GalleryItem {
  id: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  serviceName: string;
  quote: string;
  rating: number;
  isDemo: boolean;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SalonSettings {
  brandName: string;
  tagline: string;
  whatsappNumber: string;
  whatsappLink: string;
  address: string;
  city: string;
  googleMapsEmbedUrl: string;
  googleMapsLink: string;
  businessHours: string;
  instagramUrl: string;
  facebookUrl: string;
  aboutHeading: string;
  aboutDescription: string;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  role: 'customer';
  emailVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppointmentInquiry {
  id: string;
  userId?: string;
  clientName: string;
  phone: string;
  serviceName: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: InquiryStatus;
  source: InquirySource;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

/**
 * Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const FIELD_LIMITS = {
  user: {
    fullNameMin: 2,
    fullNameMax: 80,
    emailMin: 5,
    emailMax: 120,
    passwordMin: 8,
    passwordMax: 128,
    phoneMax: 25,
    phonePattern: /^$|^\+?[0-9 \-()]+$/,
    cityMax: 80,
  },
  service: {
    titleMin: 2,
    titleMax: 100,
    descriptionMin: 5,
    descriptionMax: 500,
    priceLabelMax: 60,
    durationMax: 40,
    imageUrlMax: 2000,
  },
  gallery: {
    titleMin: 2,
    titleMax: 120,
    captionMax: 400,
    imageUrlMin: 5,
    imageUrlMax: 2000,
  },
  testimonial: {
    clientNameMin: 2,
    clientNameMax: 80,
    serviceNameMin: 2,
    serviceNameMax: 100,
    quoteMin: 10,
    quoteMax: 600,
  },
  settings: {
    brandNameMin: 2,
    brandNameMax: 80,
    taglineMax: 160,
    whatsappMin: 8,
    whatsappMax: 24,
    whatsappPattern: /^\+?[0-9 ]+$/,
    whatsappLinkMax: 200,
    addressMax: 240,
    cityMax: 80,
    mapsEmbedMax: 1000,
    mapsLinkMax: 500,
    hoursMax: 400,
    socialMax: 300,
    aboutHeadingMax: 140,
    aboutDescriptionMax: 1000,
  },
  inquiry: {
    clientNameMin: 2,
    clientNameMax: 80,
    phoneMin: 7,
    phoneMax: 25,
    phonePattern: /^\+?[0-9 \-()]+$/,
    serviceNameMin: 2,
    serviceNameMax: 100,
    dateMax: 30,
    timeMax: 30,
    notesMax: 500,
  },
} as const;
