export type UserRole = 'worker' | 'employer';

export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'reverification_required';

export type WorkerAvailability = 'available' | 'busy' | 'unavailable';

export interface Worker {
  _id: string;
  name?: string;
  phone: string;
  email?: string;
  skills?: string;
  location?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gender?: 'male' | 'female' | '';
  about?: string;
  experienceYears?: number | null;
  experienceDetails?: string;
  serviceAreas?: string[];
  availability?: WorkerAvailability;
  governmentIdType?: string;
  governmentIdNumber?: string;
  photo?: string;
  verified?: boolean;
  verificationStatus?: VerificationStatus;
  verificationNotes?: string;
  rejectionReason?: string;
  verificationSubmittedAt?: string | null;
  status?: 'active' | 'suspended';
  rating?: number;
  reviewCount?: number;
  completedJobs?: number;
  createdAt?: string;
}

export interface Employer {
  _id: string;
  companyName: string;
  contactName?: string;
  email: string;
  phone?: string;
  industry?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  website?: string;
  companySize?: string;
  about?: string;
  photo?: string;
  governmentIdType?: string;
  governmentIdNumber?: string;
  status?: 'active' | 'suspended';
  verified?: boolean;
  verificationStatus?: VerificationStatus;
  verificationNotes?: string;
  rejectionReason?: string;
  verificationSubmittedAt?: string | null;
  rating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export type LocalizedText = string | { en?: string; hi?: string; mr?: string };

export type JobType = 'full-time' | 'part-time' | 'contract' | 'daily' | 'temporary' | string;
export type ShiftKey = 'day' | 'night' | 'morning' | 'evening' | 'flexible' | string;

export interface Job {
  _id: string;
  jobTitle?: LocalizedText;
  title?: string;
  companyName?: string;
  contactInfo?: string;
  category?: string;
  jobType?: JobType;
  skills?: LocalizedText;
  location?: LocalizedText;
  addressLine?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  salary?: number | string;
  salaryUnit?: 'hour' | 'day' | 'week' | 'month' | string;
  paymentMethod?: string;
  paymentDetails?: string;
  overtimeRate?: number;
  experience?: string;
  vacancies?: number;
  filledPositions?: number;
  availablePositions?: number;
  isUrgent?: boolean;
  status?: 'open' | 'filled' | 'closed' | 'completed' | string;
  moderationStatus?: 'pending' | 'approved' | 'rejected' | 'suspended' | string;
  moderationReason?: string;
  summary?: LocalizedText;
  description?: LocalizedText;
  shift?: ShiftKey;
  workSchedule?: string;
  startDate?: string | null;
  duration?: string;
  workInstructions?: string;
  gateNote?: string;
  perkItems?: string[];
  photos?: string[];
  applicationCount?: number;
  myApplication?: {
    _id: string;
    status: ApplicationStatus;
  } | null;
  employer?: {
    _id: string;
    companyName?: string;
    contactName?: string;
    phone?: string;
    email?: string;
    verified?: boolean;
    rating?: number;
    photo?: string;
  } | string;
  employerRating?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type ApplicationStatus =
  | 'pending'
  | 'reviewed'
  | 'offered'
  | 'accepted'
  | 'declined'
  | 'confirmed'
  | 'on_the_way'
  | 'arrived'
  | 'in_progress'
  | 'completion_requested'
  | 'completed'
  | 'withdrawn'
  | 'cancelled';

export interface ApplicationTimelineEvent {
  status?: string;
  label?: string;
  note?: string;
  at?: string;
  actor?: string;
}

export interface Application {
  _id: string;
  job?: Job | null;
  worker?: Worker | null;
  employer?: Employer | null;
  applicantName?: string;
  applicantContact?: string;
  message?: string;
  status: ApplicationStatus;
  workStatus?: string;
  locationConsent?: boolean;
  appliedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  workStartedAt?: string | null;
  completionRequestedAt?: string | null;
  workCompletedAt?: string | null;
  workCancelledAt?: string | null;
  cancellationReason?: string;
  completionRejectionReason?: string;
  rating?: number | null;
  review?: string;
  timeline?: ApplicationTimelineEvent[];
}

export interface VerificationDocMeta {
  _id?: string;
  id?: string;
  docType: string;
  title: string;
  filename?: string;
  status?: string;
  url?: string;
  uploadedAt?: string;
}

export interface ProfileVerificationSummary {
  status: VerificationStatus;
  verified: boolean;
  missingFields?: string[];
  rejectionReason?: string;
  notes?: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  documents: VerificationDocMeta[];
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  link?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: NotificationItem[];
  unreadCount: number;
  total?: number;
  page?: number;
  hasMore?: boolean;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteInfo {
  distanceMeters?: number;
  durationSeconds?: number;
  distanceKm?: number;
  durationMinutes?: number;
  polyline?: [number, number][];
  coordinates?: [number, number][];
  origin?: LatLng;
  destination?: LatLng;
  steps?: { instruction: string; distance?: number; duration?: number }[];
}

export interface TrackingResponse {
  sharing: boolean;
  location?: {
    lat: number;
    lng: number;
    accuracy?: number;
    updatedAt?: string;
    recordedAt?: number;
  } | null;
  destination?: LatLng | null;
  stale?: boolean;
}

export interface PlaceSuggestion {
  label: string;
  name?: string;
  city?: string;
  state?: string;
  lat: number;
  lng: number;
}

export interface PublicJobCategory {
  name: string;
  slug: string;
  imageUrl?: string | null;
  imageVersion?: number;
}

export interface PublicSettings {
  platform: { name: string; supportEmail: string };
  maintenance: { enabled: boolean; message: string };
  jobCategories: PublicJobCategory[];
  languages: string[];
  languageCodes: string[];
  jarvis: { enabled: boolean; voiceEnabled: boolean };
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  action?: {
    type: string;
    requiresConfirmation?: boolean;
    confirmationText?: string;
    data?: Record<string, unknown>;
    payload?: Record<string, unknown>;
  };
  suggestedQueries?: string[];
}
