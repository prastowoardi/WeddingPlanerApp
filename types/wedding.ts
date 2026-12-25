export type TaskCategory =
  | 'Administrasi'
  | 'Venue'
  | 'Katering'
  | 'Dekorasi'
  | 'Busana'
  | 'Rias'
  | 'Dokumentasi'
  | 'Undangan'
  | 'Lainnya';

export type TaskPriority = 'Rendah' | 'Sedang' | 'Tinggi';

export type WeddingType = 'Intimate' | 'Modern' | 'Tradisional' | 'Outdoor' | 'Resepsi Besar';

export type ExpenseStatus = 'Lunas' | 'DP' | 'Belum Dibayar';

export type VendorCategory =
  | 'Wedding Organizer'
  | 'Venue'
  | 'Katering'
  | 'Dekorasi'
  | 'Fotografi'
  | 'Videografi'
  | 'Makeup Artist'
  | 'Busana'
  | 'Hiburan'
  | 'Undangan'
  | (string & {});

export type VendorBookingStatus = 'Belum Dipesan' | 'Diminta' | 'Terkonfirmasi';

export type GuestGroup = 'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP';

export type RsvpStatus = 'Menunggu' | 'Hadir' | 'Tidak Hadir';

export type EventCategory = 'Meeting Vendor' | 'Fitting' | 'Prewedding' | 'Deadline' | 'Hari H' | 'Lainnya';

export type MoodboardCategory =
  | 'Tema'
  | 'Dekorasi'
  | 'Busana'
  | 'Rias'
  | 'Undangan'
  | 'Kue'
  | 'Fotografi';

export type DocumentCategory =
  | 'Administrasi'
  | 'Kontrak Vendor'
  | 'Bukti Pembayaran'
  | 'Invoice'
  | 'Desain Undangan';

export type InvitationTemplate = 'Botanical Sage' | 'Classic Ivory' | 'Dusty Rose';

export interface UserProfile {
  fullName: string;
  email: string;
  passwordHash: string;
  role: 'Owner' | 'Partner';
  createdAt: string;
}

export interface PartnerMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Partner';
  status: 'Aktif' | 'Diundang';
}

export interface WeddingInfo {
  brideName: string;
  groomName: string;
  weddingDate: string; // YYYY-MM-DD
  location: string;
  estimatedBudget: number;
  weddingType: WeddingType;
  couplePhotoUri?: string;
  inviteCode: string;
}

export interface TaskItem {
  id: string;
  title: string;
  category: TaskCategory;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  assignee: 'Berdua' | 'Pengantin Wanita' | 'Pengantin Pria';
  completed: boolean;
  notes?: string;
  createdAt: string;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: TaskCategory;
  amount: number;
  paidAmount: number;
  status: ExpenseStatus;
  date: string; // YYYY-MM-DD
  notes?: string;
}

export interface CateringStallItem {
  id: string;
  name: string;
  price: number;
}

export interface CateringDetail {
  buffetMenu?: string;
  buffetPrice: number;
  stalls: CateringStallItem[];
}

export interface VendorItem {
  id: string;
  name: string;
  category: VendorCategory;
  location: string;
  priceStart: number;
  packageSummary: string;
  contact: string;
  notes?: string;
  favorite: boolean;
  bookingStatus: VendorBookingStatus;
  catering?: CateringDetail;
  isSample?: boolean;
}

export interface GuestItem {
  id: string;
  name: string;
  group: GuestGroup;
  phone: string;
  pax: number;
  rsvp: RsvpStatus;
  invitationSent: boolean;
  tableId?: string;
  notes?: string;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: string;
  category: EventCategory;
  reminderEnabled: boolean;
  notes?: string;
}

export interface MoodboardItem {
  id: string;
  title: string;
  category: MoodboardCategory;
  notes: string;
  imageUri?: string;
  favorite: boolean;
  swatchColor: string;
  createdAt: string;
}

export interface InvitationConfig {
  template: InvitationTemplate;
  greeting: string;
  message: string;
  venueName: string;
  venueAddress: string;
  eventTime: string;
  mapsUrl: string;
  rsvpEnabled: boolean;
  closingText: string;
}

export interface SeatingTable {
  id: string;
  name: string;
  capacity: number;
  zone: string;
}

export interface WeddingDocumentItem {
  id: string;
  name: string;
  category: DocumentCategory;
  uri?: string;
  mimeType?: string;
  sizeBytes?: number;
  notes?: string;
  addedAt: string;
}

export interface ActivityItem {
  id: string;
  message: string;
  timestamp: string;
  actor: string;
}

export interface NotificationPrefs {
  taskDeadlines: boolean;
  paymentReminders: boolean;
  vendorMeetings: boolean;
  rsvpUpdates: boolean;
  weddingCountdown: boolean;
}

export interface ComputedNotification {
  id: string;
  title: string;
  body: string;
  type: 'warning' | 'error' | 'info' | 'success';
  date: string;
  route: string;
  read: boolean;
}

export interface AppState {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  wedding: WeddingInfo | null;
  tasks: TaskItem[];
  expenses: ExpenseItem[];
  vendors: VendorItem[];
  guests: GuestItem[];
  events: CalendarEventItem[];
  moodboards: MoodboardItem[];
  invitation: InvitationConfig;
  tables: SeatingTable[];
  documents: WeddingDocumentItem[];
  members: PartnerMember[];
  activities: ActivityItem[];
  notificationPrefs: NotificationPrefs;
  readNotificationIds: string[];
}
