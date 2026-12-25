import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { buildSampleVendors, buildStarterChecklist } from '@/data/starterTemplates';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  ActivityItem,
  AppState,
  CalendarEventItem,
  ComputedNotification,
  ExpenseItem,
  GuestItem,
  InvitationConfig,
  MoodboardItem,
  NotificationPrefs,
  PartnerMember,
  SeatingTable,
  TaskItem,
  WeddingDocumentItem,
  WeddingInfo,
  VendorItem,
} from '@/types/wedding';
import {
  formatDateID,
  formatRupiah,
  friendlyErrorMessage,
  generateId,
  generateInviteCode,
  getDaysUntil,
  simpleLocalHash,
  toIsoDate,
} from '@/utils/format';

const STORAGE_KEY = '@wedding_planner_state_v1';

const defaultInvitation: InvitationConfig = {
  template: 'Botanical Sage',
  greeting: 'Dengan penuh rasa syukur',
  message: 'Kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari pernikahan kami.',
  venueName: '',
  venueAddress: '',
  eventTime: '09.00 - 13.00 WIB',
  mapsUrl: '',
  rsvpEnabled: true,
  closingText: 'Merupakan kehormatan bagi kami atas kehadiran dan doa restu Anda.',
};

const defaultNotificationPrefs: NotificationPrefs = {
  taskDeadlines: true,
  paymentReminders: true,
  vendorMeetings: true,
  rsvpUpdates: true,
  weddingCountdown: true,
};

const initialState: AppState = {
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  user: null,
  wedding: null,
  tasks: [],
  expenses: [],
  vendors: [],
  guests: [],
  events: [],
  moodboards: [],
  invitation: defaultInvitation,
  tables: [],
  documents: [],
  members: [],
  activities: [],
  notificationPrefs: defaultNotificationPrefs,
  readNotificationIds: [],
};

interface AuthResult {
  ok: boolean;
  error?: string;
  hasWedding?: boolean;
  needsEmailConfirmation?: boolean;
}

interface ActionResult {
  ok: boolean;
  error?: string;
  code?: string;
}

function isLocalFileUri(uri?: string): boolean {
  if (!uri) return false;
  return uri.startsWith('file://') || uri.startsWith('content://') || uri.startsWith('ph://');
}

function buildSharedPayload(s: AppState) {
  const wedding = s.wedding
    ? {
        ...s.wedding,
        couplePhotoUri: isLocalFileUri(s.wedding.couplePhotoUri)
          ? undefined
          : s.wedding.couplePhotoUri,
      }
    : null;
  return {
    wedding,
    tasks: s.tasks,
    expenses: s.expenses,
    vendors: s.vendors,
    guests: s.guests,
    events: s.events,
    moodboards: s.moodboards,
    invitation: s.invitation,
    tables: s.tables,
    documents: s.documents,
    members: s.members,
    activities: s.activities,
  };
}

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

interface WeddingContextValue {
  state: AppState;
  isHydrated: boolean;
  storageError: string | null;
  retryLoad: () => Promise<void>;
  clearStorageError: () => void;

  // Realtime cloud sync (Supabase)
  isCloudEnabled: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  workspaceId: string | null;
  joinWorkspaceByCode: (code: string) => Promise<AuthResult>;

  // Auth & onboarding
  completeOnboarding: () => void;
  registerAccount: (fullName: string, email: string, password: string) => Promise<AuthResult>;
  loginAccount: (email: string, password: string) => Promise<AuthResult>;
  logoutAccount: () => void;
  updateUserProfile: (fullName: string, email: string) => void;
  deleteAccount: () => Promise<boolean>;

  // Wedding setup
  saveWeddingSetup: (
    info: Omit<WeddingInfo, 'inviteCode'> & { inviteCode?: string },
    loadStarterChecklist?: boolean
  ) => Promise<ActionResult>;

  // Tasks
  addTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  loadStarterTasks: () => void;

  // Budget & Expenses
  updateTotalBudget: (amount: number) => void;
  addExpense: (expense: Omit<ExpenseItem, 'id'>) => void;
  updateExpense: (id: string, patch: Partial<ExpenseItem>) => void;
  deleteExpense: (id: string) => void;

  // Vendors
  addVendor: (vendor: Omit<VendorItem, 'id'>) => void;
  updateVendor: (id: string, patch: Partial<VendorItem>) => void;
  toggleVendorFavorite: (id: string) => void;
  deleteVendor: (id: string) => void;
  loadSampleVendorCatalog: () => void;

  // Guests
  addGuest: (guest: Omit<GuestItem, 'id'>) => void;
  updateGuest: (id: string, patch: Partial<GuestItem>) => void;
  deleteGuest: (id: string) => void;

  // Calendar events
  addEvent: (event: Omit<CalendarEventItem, 'id'>) => void;
  updateEvent: (id: string, patch: Partial<CalendarEventItem>) => void;
  deleteEvent: (id: string) => void;

  // Moodboard
  addMoodboard: (item: Omit<MoodboardItem, 'id' | 'createdAt'>) => void;
  updateMoodboard: (id: string, patch: Partial<MoodboardItem>) => void;
  toggleMoodboardFavorite: (id: string) => void;
  deleteMoodboard: (id: string) => void;

  // Invitation
  updateInvitation: (patch: Partial<InvitationConfig>) => void;

  // Seating
  addTable: (table: Omit<SeatingTable, 'id'>) => void;
  updateTable: (id: string, patch: Partial<SeatingTable>) => void;
  deleteTable: (id: string) => void;
  assignGuestToTable: (guestId: string, tableId: string | undefined) => void;

  // Documents
  addDocument: (doc: Omit<WeddingDocumentItem, 'id' | 'addedAt'>) => void;
  deleteDocument: (id: string) => void;

  // Collaboration
  invitePartner: (name: string, email: string) => void;
  removeMember: (id: string) => Promise<ActionResult>;
  regenerateInviteCode: () => Promise<ActionResult>;

  // Notification prefs
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
  notifications: ComputedNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Backup / Test data import-export
  exportStateJson: () => string;
  importStateJson: (rawJson: string) => { ok: boolean; error?: string };
}

const WeddingContext = createContext<WeddingContextValue | null>(null);

function makeActivity(message: string, actor: string): ActivityItem {
  return {
    id: generateId('act'),
    message,
    actor,
    timestamp: new Date().toISOString(),
  };
}

export function WeddingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(isSupabaseConfigured ? 'connecting' : 'local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cloudPushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canPersistRef = useRef(false);
  const latestStateRef = useRef<AppState>(initialState);
  const revisionRef = useRef<number>(0);
  const lastRemoteHashRef = useRef<string | null>(null);
  const workspaceIdRef = useRef<string | null>(null);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  useEffect(() => {
    workspaceIdRef.current = workspaceId;
  }, [workspaceId]);

  const applyRemoteSnapshot = useCallback(
    (
      remoteJson: Partial<AppState> | null | undefined,
      remoteRevision: number,
      dbMembers?: PartnerMember[],
      userRole?: 'Owner' | 'Partner'
    ) => {
      if (!remoteJson || typeof remoteJson !== 'object') return;
      if (remoteRevision <= revisionRef.current) return;
      revisionRef.current = remoteRevision;

      const prevSnap = latestStateRef.current;
      const tables = Array.isArray(remoteJson.tables) ? remoteJson.tables : prevSnap.tables;
      const validTableIds = new Set(tables.map((t) => t.id));
      const rawGuests = Array.isArray(remoteJson.guests) ? remoteJson.guests : prevSnap.guests;
      const guests = rawGuests.map((g) =>
        g.tableId && !validTableIds.has(g.tableId) ? { ...g, tableId: undefined } : g
      );
      const nextWedding = remoteJson.wedding
        ? {
            ...remoteJson.wedding,
            couplePhotoUri: remoteJson.wedding.couplePhotoUri ?? prevSnap.wedding?.couplePhotoUri,
          }
        : prevSnap.wedding;
      const nextState: AppState = {
        ...prevSnap,
        user:
          prevSnap.user && userRole ? { ...prevSnap.user, role: userRole } : prevSnap.user,
        wedding: nextWedding,
        tasks: Array.isArray(remoteJson.tasks) ? remoteJson.tasks : prevSnap.tasks,
        expenses: Array.isArray(remoteJson.expenses) ? remoteJson.expenses : prevSnap.expenses,
        vendors: Array.isArray(remoteJson.vendors) ? remoteJson.vendors : prevSnap.vendors,
        guests,
        events: Array.isArray(remoteJson.events) ? remoteJson.events : prevSnap.events,
        moodboards: Array.isArray(remoteJson.moodboards)
          ? remoteJson.moodboards
          : prevSnap.moodboards,
        invitation: { ...defaultInvitation, ...(remoteJson.invitation ?? prevSnap.invitation) },
        tables,
        documents: Array.isArray(remoteJson.documents) ? remoteJson.documents : prevSnap.documents,
        members:
          dbMembers && dbMembers.length > 0
            ? dbMembers
            : Array.isArray(remoteJson.members)
              ? remoteJson.members
              : prevSnap.members,
        activities: Array.isArray(remoteJson.activities)
          ? remoteJson.activities
          : prevSnap.activities,
      };
      lastRemoteHashRef.current = JSON.stringify(buildSharedPayload(nextState));
      latestStateRef.current = nextState;
      setState(nextState);
    },
    []
  );

  const fetchDbMembers = useCallback(async (weddingId: string): Promise<PartnerMember[]> => {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('wedding_members')
      .select('user_id, name, email, role')
      .eq('wedding_id', weddingId)
      .order('created_at', { ascending: true });
    if (error || !data) return [];
    return data.map((row) => ({
      id: row.user_id as string,
      name: (row.name as string) || (row.email as string)?.split('@')[0] || 'Anggota',
      email: (row.email as string) || '',
      role: row.role === 'Owner' ? 'Owner' : 'Partner',
      status: 'Aktif' as const,
    }));
  }, []);

  const hydrateCloudWorkspace = useCallback(
    async (userId: string): Promise<{ hasWedding: boolean; role?: 'Owner' | 'Partner' }> => {
      if (!supabase) return { hasWedding: Boolean(latestStateRef.current.wedding) };
      userIdRef.current = userId;
      setSyncStatus('connecting');
      setSyncError(null);
      try {
        const { data: membership, error: memErr } = await supabase
          .from('wedding_members')
          .select('wedding_id, role')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (memErr) throw memErr;
        if (!membership?.wedding_id) {
          workspaceIdRef.current = null;
          setWorkspaceId(null);
          revisionRef.current = 0;
          lastRemoteHashRef.current = null;
          setSyncStatus('synced');
          return { hasWedding: false };
        }

        const role: 'Owner' | 'Partner' = membership.role === 'Owner' ? 'Owner' : 'Partner';
        const { data: ws, error: wsErr } = await supabase
          .from('wedding_workspaces')
          .select('id, state_json, revision')
          .eq('id', membership.wedding_id)
          .single();

        if (wsErr) throw wsErr;
        if (workspaceIdRef.current !== ws.id) {
          revisionRef.current = 0;
          lastRemoteHashRef.current = null;
        }
        workspaceIdRef.current = ws.id;
        setWorkspaceId(ws.id);

        const dbMembers = await fetchDbMembers(ws.id);
        const wsRev = Number(ws.revision);
        const safeRev = Number.isFinite(wsRev) && wsRev > 0 ? wsRev : 1;
        const remoteJson = ws.state_json as Partial<AppState> | null | undefined;
        if (remoteJson && Object.keys(remoteJson).length > 0) {
          applyRemoteSnapshot(remoteJson, safeRev, dbMembers, role);
        } else {
          revisionRef.current = Math.max(revisionRef.current, safeRev);
          if (dbMembers.length > 0) {
            setState((prev) => ({
              ...prev,
              user: prev.user ? { ...prev.user, role } : prev.user,
              members: dbMembers,
            }));
          }
        }
        setSyncStatus('synced');
        return { hasWedding: Boolean(remoteJson?.wedding ?? latestStateRef.current.wedding), role };
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? friendlyErrorMessage(err.message) : 'Gagal menyinkronkan workspace cloud.');
        return { hasWedding: Boolean(latestStateRef.current.wedding) };
      }
    },
    [applyRemoteSnapshot, fetchDbMembers]
  );

  // Realtime subscription to workspace updates from partner device
  useEffect(() => {
    if (!supabase || !workspaceId) return;
    const channel = supabase
      .channel(`workspace_${workspaceId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'wedding_workspaces',
          filter: `id=eq.${workspaceId}`,
        },
        (payload) => {
          const row = payload.new as { state_json?: Partial<AppState>; revision?: number | string; updated_by?: string };
          const rev = Number(row.revision);
          if (!Number.isFinite(rev)) return;
          if (row.updated_by && row.updated_by === userIdRef.current && rev <= revisionRef.current) {
            return;
          }
          if (row.state_json) {
            applyRemoteSnapshot(row.state_json, rev);
            setSyncStatus('synced');
          }
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [workspaceId, applyRemoteSnapshot]);

  const loadState = useCallback(async () => {
    try {
      setStorageError(null);
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        const tables = Array.isArray(parsed.tables) ? parsed.tables : [];
        const validTableIds = new Set(tables.map((t) => t.id));
        const guests = (Array.isArray(parsed.guests) ? parsed.guests : []).map((g) =>
          g.tableId && !validTableIds.has(g.tableId) ? { ...g, tableId: undefined } : g
        );
        setState({
          ...initialState,
          ...parsed,
          invitation: { ...defaultInvitation, ...(parsed.invitation ?? {}) },
          notificationPrefs: { ...defaultNotificationPrefs, ...(parsed.notificationPrefs ?? {}) },
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [],
          guests,
          events: Array.isArray(parsed.events) ? parsed.events : [],
          moodboards: Array.isArray(parsed.moodboards) ? parsed.moodboards : [],
          tables,
          documents: Array.isArray(parsed.documents) ? parsed.documents : [],
          members: Array.isArray(parsed.members) ? parsed.members : [],
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          readNotificationIds: Array.isArray(parsed.readNotificationIds) ? parsed.readNotificationIds : [],
        });
      }
      // Only allow writes after a clean read so a load error never wipes persisted data.
      canPersistRef.current = true;
    } catch {
      canPersistRef.current = false;
      setStorageError('Gagal memuat data lokal dari perangkat. Data lama tidak ditimpa.');
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadState().then(async () => {
      if (!supabase || !active) return;
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!active) return;
        if (data.session?.user) {
          await hydrateCloudWorkspace(data.session.user.id);
        } else {
          setSyncStatus('local');
        }
      } catch (err) {
        if (!active) return;
        setSyncStatus('error');
        setSyncError(err instanceof Error ? friendlyErrorMessage(err.message) : 'Gagal memeriksa sesi cloud.');
      }
    });

    const authSub = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        userIdRef.current = null;
        workspaceIdRef.current = null;
        revisionRef.current = 0;
        lastRemoteHashRef.current = null;
        setWorkspaceId(null);
        setSyncStatus('local');
      }
    });

    return () => {
      active = false;
      authSub?.data.subscription.unsubscribe();
    };
  }, [loadState, hydrateCloudWorkspace]);

  // Debounced push of shared wedding data to Supabase workspace
  useEffect(() => {
    if (!supabase || !isHydrated || !workspaceId || !state.wedding) {
      return;
    }
    const payload = buildSharedPayload(state);
    const payloadHash = JSON.stringify(payload);
    if (lastRemoteHashRef.current === payloadHash) {
      return;
    }
    if (cloudPushTimer.current) clearTimeout(cloudPushTimer.current);
    const targetWorkspaceId = workspaceId;
    const targetUserId = userIdRef.current;
    cloudPushTimer.current = setTimeout(async () => {
      cloudPushTimer.current = null;
      if (!supabase || !targetUserId || workspaceIdRef.current !== targetWorkspaceId) return;
      setSyncStatus('syncing');
      const expectedRev = revisionRef.current;
      const nextRev = expectedRev + 1;
      const { data: updated, error } = await supabase
        .from('wedding_workspaces')
        .update({
          state_json: payload,
          revision: nextRev,
          updated_by: targetUserId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetWorkspaceId)
        .eq('revision', expectedRev)
        .select('revision')
        .maybeSingle();

      if (workspaceIdRef.current !== targetWorkspaceId || userIdRef.current !== targetUserId) {
        return;
      }
      if (error) {
        setSyncStatus('error');
        setSyncError(friendlyErrorMessage(error.message));
        return;
      }
      if (!updated) {
        // Optimistic concurrency conflict: another device pushed a newer revision.
        await hydrateCloudWorkspace(targetUserId);
        return;
      }
      revisionRef.current = Number(updated.revision) || nextRev;
      lastRemoteHashRef.current = payloadHash;
      setSyncStatus('synced');
      setSyncError(null);
    }, 500);
    return () => {
      if (cloudPushTimer.current) clearTimeout(cloudPushTimer.current);
    };
  }, [
    workspaceId,
    isHydrated,
    hydrateCloudWorkspace,
    state,
  ]);

  useEffect(() => {
    if (!isHydrated || !canPersistRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
        setStorageError('Gagal menyimpan perubahan ke penyimpanan lokal perangkat.');
      });
    }, 150);
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
        if (canPersistRef.current) {
          void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current)).catch(() => {});
        }
      }
    };
  }, [state, isHydrated]);

  const commit = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState(updater);
    },
    []
  );

  const appendActivity = (prev: AppState, message: string): ActivityItem[] => {
    const next = [makeActivity(message, prev.user?.fullName || 'Anda'), ...prev.activities];
    return next.slice(0, 40);
  };

  const completeOnboarding = useCallback(() => {
    commit((prev) => ({ ...prev, hasCompletedOnboarding: true }));
  }, [commit]);

  const registerAccount = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthResult> => {
      const cleanName = fullName.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { full_name: cleanName } },
        });
        if (error) return { ok: false, error: friendlyErrorMessage(error.message) };
        if (!data.session) {
          return {
            ok: false,
            needsEmailConfirmation: true,
            error:
              'Pendaftaran berhasil! Cek email Anda untuk konfirmasi akun sebelum masuk.',
          };
        }
        if (data.user) {
          userIdRef.current = data.user.id;
          workspaceIdRef.current = null;
          setWorkspaceId(null);
          revisionRef.current = 0;
          lastRemoteHashRef.current = null;
        }
      }

      const user = {
        fullName: cleanName,
        email: normalizedEmail,
        passwordHash: supabase ? 'supabase_auth' : simpleLocalHash(password),
        role: 'Owner' as const,
        createdAt: new Date().toISOString(),
      };
      const ownerMember: PartnerMember = {
        id: userIdRef.current ?? generateId('mem'),
        name: user.fullName,
        email: user.email,
        role: 'Owner',
        status: 'Aktif',
      };
      if (supabase) {
        const fresh: AppState = {
          ...initialState,
          hasCompletedOnboarding: true,
          isAuthenticated: true,
          user,
          members: [ownerMember],
          activities: [makeActivity('Membuat akun Wedding Planner', user.fullName)],
        };
        latestStateRef.current = fresh;
        setState(fresh);
        if (userIdRef.current) {
          await hydrateCloudWorkspace(userIdRef.current);
        }
        return { ok: true, hasWedding: Boolean(latestStateRef.current.wedding) };
      }

      commit((prev) => ({
        ...prev,
        hasCompletedOnboarding: true,
        isAuthenticated: true,
        user,
        members: [ownerMember, ...prev.members.filter((m) => m.role !== 'Owner')],
        activities: [makeActivity('Membuat akun Wedding Planner', user.fullName), ...prev.activities].slice(0, 40),
      }));
      return { ok: true, hasWedding: Boolean(latestStateRef.current.wedding) };
    },
    [commit, hydrateCloudWorkspace]
  );

  const loginAccount = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const normalizedEmail = email.trim().toLowerCase();

      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) return { ok: false, error: friendlyErrorMessage(error.message) };
        const fullName =
          (data.user?.user_metadata?.full_name as string | undefined) ||
          normalizedEmail.split('@')[0];
        if (cloudPushTimer.current) {
          clearTimeout(cloudPushTimer.current);
          cloudPushTimer.current = null;
        }
        workspaceIdRef.current = null;
        setWorkspaceId(null);
        revisionRef.current = 0;
        lastRemoteHashRef.current = null;
        const cleanSessionState: AppState = {
          ...initialState,
          hasCompletedOnboarding: true,
          isAuthenticated: true,
          user: {
            fullName,
            email: normalizedEmail,
            passwordHash: 'supabase_auth',
            role: 'Owner',
            createdAt: data.user?.created_at ?? new Date().toISOString(),
          },
        };
        latestStateRef.current = cleanSessionState;
        setState(cleanSessionState);
        if (data.user) {
          const result = await hydrateCloudWorkspace(data.user.id);
          return { ok: true, hasWedding: result.hasWedding };
        }
        return { ok: true, hasWedding: false };
      }

      if (!state.user) {
        return {
          ok: false,
          error: 'Belum ada akun lokal di perangkat ini. Silakan daftar terlebih dahulu.',
        };
      }
      if (state.user.email !== normalizedEmail || state.user.passwordHash !== simpleLocalHash(password)) {
        return {
          ok: false,
          error: 'Email atau kata sandi tidak sesuai.',
        };
      }
      commit((prev) => ({
        ...prev,
        hasCompletedOnboarding: true,
        isAuthenticated: true,
      }));
      return { ok: true, hasWedding: Boolean(state.wedding) };
    },
    [commit, state.user, state.wedding, hydrateCloudWorkspace]
  );

  const logoutAccount = useCallback(() => {
    if (cloudPushTimer.current) {
      clearTimeout(cloudPushTimer.current);
      cloudPushTimer.current = null;
    }
    if (supabase) {
      void supabase.auth.signOut().catch(() => {});
      userIdRef.current = null;
      workspaceIdRef.current = null;
      revisionRef.current = 0;
      lastRemoteHashRef.current = null;
      setWorkspaceId(null);
      setSyncError(null);
      setSyncStatus('local');
      const cleared: AppState = {
        ...initialState,
        hasCompletedOnboarding: true,
        isAuthenticated: false,
      };
      latestStateRef.current = cleared;
      setState(cleared);
      return;
    }
    commit((prev) => ({ ...prev, isAuthenticated: false }));
  }, [commit]);

  const joinWorkspaceByCode = useCallback(
    async (rawCode: string): Promise<AuthResult> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, error: 'Masukkan kode undangan.' };
      if (!supabase) {
        return {
          ok: false,
          error: 'Sinkronisasi cloud belum aktif. Isi EXPO_PUBLIC_SUPABASE_URL & KEY di .env terlebih dahulu.',
        };
      }
      try {
        setSyncStatus('connecting');
        const currentUser = latestStateRef.current.user;
        const { data, error } = await supabase.rpc('join_wedding_by_code', {
          p_code: code,
          p_name: currentUser?.fullName ?? '',
        });
        if (error) {
          setSyncStatus('error');
          return { ok: false, error: friendlyErrorMessage(error.message) };
        }
        const ws = data as { id: string; state_json?: Partial<AppState>; revision?: number | string };
        workspaceIdRef.current = ws.id;
        setWorkspaceId(ws.id);
        revisionRef.current = 0;
        lastRemoteHashRef.current = null;
        const dbMembers = await fetchDbMembers(ws.id);
        const wsRev = Number(ws.revision);
        const safeRev = Number.isFinite(wsRev) && wsRev > 0 ? wsRev : 1;
        if (ws.state_json && Object.keys(ws.state_json).length > 0) {
          applyRemoteSnapshot(ws.state_json, safeRev, dbMembers, 'Partner');
        }
        setSyncStatus('synced');
        setSyncError(null);
        return { ok: true, hasWedding: Boolean(ws.state_json?.wedding) };
      } catch (err) {
        setSyncStatus('error');
        return {
          ok: false,
          error: err instanceof Error ? friendlyErrorMessage(err.message) : 'Gagal bergabung ke workspace.',
        };
      }
    },
    [applyRemoteSnapshot, fetchDbMembers]
  );

  const updateUserProfile = useCallback(
    (fullName: string, email: string) => {
      const cleanName = fullName.trim();
      const cleanEmail = email.trim().toLowerCase();
      const prevEmail = latestStateRef.current.user?.email?.toLowerCase();
      commit((prev) => {
        if (!prev.user) return prev;
        return {
          ...prev,
          user: { ...prev.user, fullName: cleanName, email: cleanEmail },
          members: prev.members.map((m) =>
            m.email.toLowerCase() === prevEmail || m.id === userIdRef.current
              ? { ...m, name: cleanName, email: cleanEmail }
              : m
          ),
          activities: appendActivity(prev, 'Memperbarui profil akun'),
        };
      });
      if (supabase && userIdRef.current) {
        void supabase.auth.updateUser({ data: { full_name: cleanName } }).catch(() => {});
        if (workspaceIdRef.current) {
          void supabase
            .from('wedding_members')
            .update({ name: cleanName })
            .eq('wedding_id', workspaceIdRef.current)
            .eq('user_id', userIdRef.current);
        }
      }
    },
    [commit]
  );

  const deleteAccount = useCallback(async (): Promise<boolean> => {
    canPersistRef.current = false;
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (cloudPushTimer.current) {
      clearTimeout(cloudPushTimer.current);
      cloudPushTimer.current = null;
    }
    try {
      if (supabase) {
        await supabase.auth.signOut().catch(() => {});
      }
      await AsyncStorage.removeItem(STORAGE_KEY);
      userIdRef.current = null;
      workspaceIdRef.current = null;
      revisionRef.current = 0;
      lastRemoteHashRef.current = null;
      setWorkspaceId(null);
      setSyncError(null);
      setSyncStatus('local');
      latestStateRef.current = initialState;
      setState(initialState);
      setStorageError(null);
      canPersistRef.current = true;
      return true;
    } catch {
      canPersistRef.current = true;
      setStorageError('Gagal menghapus data lokal.');
      return false;
    }
  }, []);

  const saveWeddingSetup = useCallback(
    async (
      info: Omit<WeddingInfo, 'inviteCode'> & { inviteCode?: string },
      loadStarterChecklist = false
    ): Promise<ActionResult> => {
      const prevSnap = latestStateRef.current;
      const resolvedInviteCode = info.inviteCode || prevSnap.wedding?.inviteCode || generateInviteCode();
      const wedding: WeddingInfo = {
        ...info,
        inviteCode: prevSnap.wedding?.inviteCode || resolvedInviteCode,
      };
      const shouldSeedTasks = loadStarterChecklist && prevSnap.tasks.length === 0;
      const seededTasks = shouldSeedTasks ? buildStarterChecklist(wedding.weddingDate) : prevSnap.tasks;
      const hasWeddingDayEvent = prevSnap.events.some((e) => e.category === 'Hari H');
      const nextEvents = hasWeddingDayEvent
        ? prevSnap.events.map((e) =>
            e.category === 'Hari H'
              ? {
                  ...e,
                  date: wedding.weddingDate,
                  location: wedding.location || e.location,
                  title: `Hari Pernikahan ${wedding.brideName} & ${wedding.groomName}`,
                }
              : e
          )
        : [
            {
              id: generateId('evt'),
              title: `Hari Pernikahan ${wedding.brideName} & ${wedding.groomName}`,
              date: wedding.weddingDate,
              time: '09:00',
              location: wedding.location,
              category: 'Hari H' as const,
              reminderEnabled: true,
              notes: 'Acara utama pernikahan.',
            },
            ...prevSnap.events,
          ];
      const nextState: AppState = {
        ...prevSnap,
        wedding,
        tasks: seededTasks,
        events: nextEvents,
        invitation: {
          ...prevSnap.invitation,
          venueName: prevSnap.invitation.venueName || wedding.location,
          venueAddress: prevSnap.invitation.venueAddress || wedding.location,
        },
        activities: appendActivity(prevSnap, `Menyimpan detail pernikahan ${wedding.brideName} & ${wedding.groomName}`),
      };
      commit(() => nextState);

      // Automatically create cloud workspace row on first setup when Supabase is active
      if (supabase && !workspaceIdRef.current) {
        let uid = userIdRef.current;
        if (!uid) {
          const { data: sessionData } = await supabase.auth.getSession();
          uid = sessionData.session?.user?.id ?? null;
          userIdRef.current = uid;
        }
        if (!uid) {
          return { ok: false, error: 'Sesi login tidak ditemukan. Silakan masuk kembali.' };
        }
        setSyncStatus('syncing');
        const initialPayload = buildSharedPayload(nextState);
        const { data: created, error } = await supabase
          .from('wedding_workspaces')
          .insert({
            invite_code: wedding.inviteCode,
            owner_id: uid,
            state_json: initialPayload,
            revision: 1,
            updated_by: uid,
          })
          .select('id, revision')
          .single();
        if (error || !created) {
          const msg = error ? friendlyErrorMessage(error.message) : 'Gagal membuat workspace cloud.';
          setSyncStatus('error');
          setSyncError(msg);
          return { ok: false, error: msg };
        }
        const currentUser = latestStateRef.current.user;
        const { error: memErr } = await supabase.from('wedding_members').insert({
          wedding_id: created.id,
          user_id: uid,
          name: currentUser?.fullName ?? '',
          email: currentUser?.email ?? '',
          role: 'Owner',
        });
        if (memErr) {
          // Clean up orphaned workspace row so retry with same code is not blocked.
          await supabase.from('wedding_workspaces').delete().eq('id', created.id);
          const msg = friendlyErrorMessage(memErr.message);
          setSyncStatus('error');
          setSyncError(msg);
          return { ok: false, error: msg };
        }
        revisionRef.current = Number(created.revision) || 1;
        lastRemoteHashRef.current = JSON.stringify(initialPayload);
        workspaceIdRef.current = created.id;
        setWorkspaceId(created.id);
        setSyncStatus('synced');
        setSyncError(null);
      }
      return { ok: true };
    },
    [commit]
  );

  // Tasks
  const addTask = useCallback(
    (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => {
      commit((prev) => ({
        ...prev,
        tasks: [
          {
            ...task,
            id: generateId('task'),
            completed: false,
            createdAt: toIsoDate(new Date()),
          },
          ...prev.tasks,
        ],
        activities: appendActivity(prev, `Menambahkan tugas "${task.title}"`),
      }));
    },
    [commit]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<TaskItem>) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        activities: appendActivity(prev, `Memperbarui tugas`),
      }));
    },
    [commit]
  );

  const toggleTask = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const completed = !target.completed;
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed } : t)),
          activities: appendActivity(
            prev,
            `${completed ? 'Menyelesaikan' : 'Membuka kembali'} tugas "${target.title}"`
          ),
        };
      });
    },
    [commit]
  );

  const deleteTask = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
    },
    [commit]
  );

  const loadStarterTasks = useCallback(() => {
    commit((prev) => {
      const targetDate = prev.wedding?.weddingDate ?? toIsoDate(new Date());
      return {
        ...prev,
        tasks: [...buildStarterChecklist(targetDate), ...prev.tasks],
        activities: appendActivity(prev, 'Memuat template checklist pernikahan'),
      };
    });
  }, [commit]);

  // Budget & Expenses
  const updateTotalBudget = useCallback(
    (amount: number) => {
      commit((prev) => {
        if (!prev.wedding) return prev;
        return {
          ...prev,
          wedding: { ...prev.wedding, estimatedBudget: Math.max(0, amount) },
          activities: appendActivity(prev, `Mengubah total anggaran menjadi ${formatRupiah(amount)}`),
        };
      });
    },
    [commit]
  );

  const addExpense = useCallback(
    (expense: Omit<ExpenseItem, 'id'>) => {
      commit((prev) => ({
        ...prev,
        expenses: [{ ...expense, id: generateId('exp') }, ...prev.expenses],
        activities: appendActivity(prev, `Mencatat pengeluaran "${expense.title}"`),
      }));
    },
    [commit]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<ExpenseItem>) => {
      commit((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
    },
    [commit]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
    },
    [commit]
  );

  // Vendors
  const addVendor = useCallback(
    (vendor: Omit<VendorItem, 'id'>) => {
      commit((prev) => ({
        ...prev,
        vendors: [{ ...vendor, id: generateId('vnd') }, ...prev.vendors],
        activities: appendActivity(prev, `Menambahkan vendor "${vendor.name}"`),
      }));
    },
    [commit]
  );

  const updateVendor = useCallback(
    (id: string, patch: Partial<VendorItem>) => {
      commit((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) => (v.id === id ? { ...v, ...patch } : v)),
      }));
    },
    [commit]
  );

  const toggleVendorFavorite = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) => (v.id === id ? { ...v, favorite: !v.favorite } : v)),
      }));
    },
    [commit]
  );

  const deleteVendor = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        vendors: prev.vendors.filter((v) => v.id !== id),
      }));
    },
    [commit]
  );

  const loadSampleVendorCatalog = useCallback(() => {
    commit((prev) => {
      const existingNames = new Set(prev.vendors.map((v) => v.name));
      const fresh = buildSampleVendors().filter((v) => !existingNames.has(v.name));
      if (fresh.length === 0) return prev;
      return {
        ...prev,
        vendors: [...prev.vendors, ...fresh],
        activities: appendActivity(prev, 'Memuat contoh katalog vendor lokal'),
      };
    });
  }, [commit]);

  // Guests
  const addGuest = useCallback(
    (guest: Omit<GuestItem, 'id'>) => {
      commit((prev) => ({
        ...prev,
        guests: [{ ...guest, id: generateId('gst') }, ...prev.guests],
        activities: appendActivity(prev, `Menambahkan tamu "${guest.name}"`),
      }));
    },
    [commit]
  );

  const updateGuest = useCallback(
    (id: string, patch: Partial<GuestItem>) => {
      commit((prev) => ({
        ...prev,
        guests: prev.guests.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
    },
    [commit]
  );

  const deleteGuest = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        guests: prev.guests.filter((g) => g.id !== id),
      }));
    },
    [commit]
  );

  // Calendar events
  const addEvent = useCallback(
    (event: Omit<CalendarEventItem, 'id'>) => {
      commit((prev) => ({
        ...prev,
        events: [{ ...event, id: generateId('evt') }, ...prev.events].sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
        activities: appendActivity(prev, `Menambahkan jadwal "${event.title}"`),
      }));
    },
    [commit]
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<CalendarEventItem>) => {
      commit((prev) => ({
        ...prev,
        events: prev.events
          .map((e) => (e.id === id ? { ...e, ...patch } : e))
          .sort((a, b) => a.date.localeCompare(b.date)),
      }));
    },
    [commit]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
    },
    [commit]
  );

  // Moodboard
  const addMoodboard = useCallback(
    (item: Omit<MoodboardItem, 'id' | 'createdAt'>) => {
      commit((prev) => ({
        ...prev,
        moodboards: [
          { ...item, id: generateId('mood'), createdAt: toIsoDate(new Date()) },
          ...prev.moodboards,
        ],
      }));
    },
    [commit]
  );

  const updateMoodboard = useCallback(
    (id: string, patch: Partial<MoodboardItem>) => {
      commit((prev) => ({
        ...prev,
        moodboards: prev.moodboards.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    [commit]
  );

  const toggleMoodboardFavorite = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        moodboards: prev.moodboards.map((m) => (m.id === id ? { ...m, favorite: !m.favorite } : m)),
      }));
    },
    [commit]
  );

  const deleteMoodboard = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        moodboards: prev.moodboards.filter((m) => m.id !== id),
      }));
    },
    [commit]
  );

  // Invitation
  const updateInvitation = useCallback(
    (patch: Partial<InvitationConfig>) => {
      commit((prev) => ({
        ...prev,
        invitation: { ...prev.invitation, ...patch },
      }));
    },
    [commit]
  );

  // Seating
  const addTable = useCallback(
    (table: Omit<SeatingTable, 'id'>) => {
      commit((prev) => ({
        ...prev,
        tables: [...prev.tables, { ...table, id: generateId('tbl') }],
      }));
    },
    [commit]
  );

  const updateTable = useCallback(
    (id: string, patch: Partial<SeatingTable>) => {
      commit((prev) => ({
        ...prev,
        tables: prev.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    [commit]
  );

  const deleteTable = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        tables: prev.tables.filter((t) => t.id !== id),
        guests: prev.guests.map((g) => (g.tableId === id ? { ...g, tableId: undefined } : g)),
      }));
    },
    [commit]
  );

  const assignGuestToTable = useCallback(
    (guestId: string, tableId: string | undefined) => {
      commit((prev) => ({
        ...prev,
        guests: prev.guests.map((g) => (g.id === guestId ? { ...g, tableId } : g)),
      }));
    },
    [commit]
  );

  // Documents
  const addDocument = useCallback(
    (doc: Omit<WeddingDocumentItem, 'id' | 'addedAt'>) => {
      commit((prev) => ({
        ...prev,
        documents: [
          { ...doc, id: generateId('doc'), addedAt: toIsoDate(new Date()) },
          ...prev.documents,
        ],
        activities: appendActivity(prev, `Menambahkan dokumen "${doc.name}"`),
      }));
    },
    [commit]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== id),
      }));
    },
    [commit]
  );

  // Collaboration
  const invitePartner = useCallback(
    (name: string, email: string) => {
      commit((prev) => ({
        ...prev,
        members: [
          ...prev.members,
          {
            id: generateId('mem'),
            name: name.trim(),
            email: email.trim().toLowerCase(),
            role: 'Partner',
            status: 'Diundang',
          },
        ],
        activities: appendActivity(prev, `Mengundang pasangan ${name.trim()} (simulasi lokal)`),
      }));
    },
    [commit]
  );

  const removeMember = useCallback(
    async (id: string): Promise<ActionResult> => {
      if (supabase && workspaceIdRef.current) {
        const target = latestStateRef.current.members.find((m) => m.id === id);
        if (target?.role === 'Owner') {
          return { ok: false, error: 'Pemilik workspace tidak dapat dihapus.' };
        }
        const { error } = await supabase
          .from('wedding_members')
          .delete()
          .eq('wedding_id', workspaceIdRef.current)
          .eq('user_id', id);
        if (error) {
          return { ok: false, error: friendlyErrorMessage(error.message) };
        }
      }
      commit((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== id || m.role === 'Owner'),
      }));
      return { ok: true };
    },
    [commit]
  );

  const regenerateInviteCode = useCallback(async (): Promise<ActionResult> => {
    if (!latestStateRef.current.wedding) {
      return { ok: false, error: 'Detail pernikahan belum diatur.' };
    }
    let nextCode = generateInviteCode();
    if (supabase && workspaceIdRef.current) {
      let lastError: string | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const { error } = await supabase
          .from('wedding_workspaces')
          .update({ invite_code: nextCode })
          .eq('id', workspaceIdRef.current);
        if (!error) {
          lastError = null;
          break;
        }
        lastError = friendlyErrorMessage(error.message);
        nextCode = generateInviteCode();
      }
      if (lastError) {
        return { ok: false, error: lastError };
      }
    }
    commit((prev) => {
      if (!prev.wedding) return prev;
      return {
        ...prev,
        wedding: { ...prev.wedding, inviteCode: nextCode },
        activities: appendActivity(prev, 'Membuat ulang kode undangan workspace'),
      };
    });
    return { ok: true, code: nextCode };
  }, [commit]);

  // Notifications computed from real user data
  const updateNotificationPrefs = useCallback(
    (patch: Partial<NotificationPrefs>) => {
      commit((prev) => ({
        ...prev,
        notificationPrefs: { ...prev.notificationPrefs, ...patch },
      }));
    },
    [commit]
  );

  const notifications = useMemo<ComputedNotification[]>(() => {
    const list: ComputedNotification[] = [];
    const readSet = new Set(state.readNotificationIds);
    const prefs = state.notificationPrefs;

    if (prefs.weddingCountdown && state.wedding) {
      const days = getDaysUntil(state.wedding.weddingDate);
      if (days !== null && days >= 0 && days <= 90) {
        const id = `notif_countdown_${state.wedding.weddingDate}`;
        list.push({
          id,
          title: days === 0 ? 'Hari pernikahan tiba' : `${days} hari menuju pernikahan`,
          body: `${state.wedding.brideName} & ${state.wedding.groomName} pada ${formatDateID(state.wedding.weddingDate)}.`,
          type: 'info',
          date: state.wedding.weddingDate,
          route: '/(tabs)',
          read: readSet.has(id),
        });
      }
    }

    if (prefs.taskDeadlines) {
      for (const task of state.tasks) {
        if (task.completed) continue;
        const diff = getDaysUntil(task.dueDate);
        if (diff === null) continue;
        if (diff < 0) {
          const id = `notif_task_over_${task.id}_${task.dueDate}`;
          list.push({
            id,
            title: 'Tugas melewati deadline',
            body: `${task.title} terlambat ${Math.abs(diff)} hari.`,
            type: 'error',
            date: task.dueDate,
            route: '/(tabs)/tasks',
            read: readSet.has(id),
          });
        } else if (diff <= 3) {
          const id = `notif_task_due_${task.id}_${task.dueDate}`;
          list.push({
            id,
            title: diff === 0 ? 'Tugas jatuh tempo hari ini' : `Tugas jatuh tempo ${diff} hari lagi`,
            body: task.title,
            type: 'warning',
            date: task.dueDate,
            route: '/(tabs)/tasks',
            read: readSet.has(id),
          });
        }
      }
    }

    if (prefs.paymentReminders) {
      for (const exp of state.expenses) {
        if (exp.status === 'Lunas') continue;
        const remaining = Math.max(0, exp.amount - exp.paidAmount);
        if (remaining <= 0) continue;
        const id = `notif_pay_${exp.id}_${exp.status}`;
        list.push({
          id,
          title: `Pembayaran ${exp.status.toLowerCase()}`,
          body: `${exp.title}: sisa ${formatRupiah(remaining)}.`,
          type: 'warning',
          date: exp.date,
          route: '/(tabs)/budget',
          read: readSet.has(id),
        });
      }
    }

    if (prefs.vendorMeetings) {
      for (const evt of state.events) {
        if (!evt.reminderEnabled || evt.category === 'Hari H') continue;
        const diff = getDaysUntil(evt.date);
        if (diff !== null && diff >= 0 && diff <= 7) {
          const id = `notif_evt_${evt.id}_${evt.date}`;
          list.push({
            id,
            title: evt.category,
            body: `${evt.title} pada ${formatDateID(evt.date)} pukul ${evt.time}.`,
            type: 'info',
            date: evt.date,
            route: '/calendar',
            read: readSet.has(id),
          });
        }
      }
    }

    if (prefs.rsvpUpdates) {
      const pendingCount = state.guests.filter((g) => g.rsvp === 'Menunggu').length;
      if (pendingCount > 0) {
        const id = 'notif_rsvp_pending';
        list.push({
          id,
          title: 'Konfirmasi tamu menunggu',
          body: `${pendingCount} entri tamu belum mengonfirmasi kehadiran.`,
          type: 'info',
          date: toIsoDate(new Date()),
          route: '/guests',
          read: readSet.has(id),
        });
      }
    }

    return list;
  }, [state]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      commit((prev) =>
        prev.readNotificationIds.includes(id)
          ? prev
          : { ...prev, readNotificationIds: [...prev.readNotificationIds, id] }
      );
    },
    [commit]
  );

  const markAllNotificationsRead = useCallback(() => {
    commit((prev) => {
      const merged = Array.from(new Set([...prev.readNotificationIds, ...notifications.map((n) => n.id)]));
      return { ...prev, readNotificationIds: merged };
    });
  }, [commit, notifications]);

  const exportStateJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importStateJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<AppState>;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return { ok: false, error: 'Format file JSON tidak valid.' };
        }
        const hasKnownKey =
          'wedding' in parsed ||
          'tasks' in parsed ||
          'expenses' in parsed ||
          'guests' in parsed ||
          'vendors' in parsed;
        if (!hasKnownKey) {
          return { ok: false, error: 'File JSON bukan format data Wedding Planner.' };
        }
        const tables = Array.isArray(parsed.tables) ? parsed.tables : [];
        const validTableIds = new Set(tables.map((t) => t.id));
        const guests = (Array.isArray(parsed.guests) ? parsed.guests : []).map((g) =>
          g.tableId && !validTableIds.has(g.tableId) ? { ...g, tableId: undefined } : g
        );
        const validUser =
          parsed.user &&
          typeof parsed.user === 'object' &&
          typeof parsed.user.fullName === 'string' &&
          typeof parsed.user.email === 'string' &&
          typeof parsed.user.passwordHash === 'string'
            ? parsed.user
            : null;
        canPersistRef.current = true;
        setState((prev) => ({
          ...initialState,
          ...parsed,
          hasCompletedOnboarding: true,
          isAuthenticated: prev.isAuthenticated,
          user: validUser ?? prev.user,
          invitation: { ...defaultInvitation, ...(parsed.invitation ?? {}) },
          notificationPrefs: { ...defaultNotificationPrefs, ...(parsed.notificationPrefs ?? {}) },
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [],
          guests,
          events: Array.isArray(parsed.events) ? parsed.events : [],
          moodboards: Array.isArray(parsed.moodboards) ? parsed.moodboards : [],
          tables,
          documents: Array.isArray(parsed.documents) ? parsed.documents : [],
          members: Array.isArray(parsed.members) ? parsed.members : prev.members,
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          readNotificationIds: Array.isArray(parsed.readNotificationIds)
            ? parsed.readNotificationIds
            : [],
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal membaca JSON. Pastikan isi file valid.' };
      }
    },
    []
  );

  const value = useMemo<WeddingContextValue>(
    () => ({
      state,
      isHydrated,
      storageError,
      retryLoad: loadState,
      clearStorageError: () => setStorageError(null),
      isCloudEnabled: isSupabaseConfigured,
      syncStatus,
      syncError,
      workspaceId,
      joinWorkspaceByCode,
      completeOnboarding,
      registerAccount,
      loginAccount,
      logoutAccount,
      updateUserProfile,
      deleteAccount,
      saveWeddingSetup,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      loadStarterTasks,
      updateTotalBudget,
      addExpense,
      updateExpense,
      deleteExpense,
      addVendor,
      updateVendor,
      toggleVendorFavorite,
      deleteVendor,
      loadSampleVendorCatalog,
      addGuest,
      updateGuest,
      deleteGuest,
      addEvent,
      updateEvent,
      deleteEvent,
      addMoodboard,
      updateMoodboard,
      toggleMoodboardFavorite,
      deleteMoodboard,
      updateInvitation,
      addTable,
      updateTable,
      deleteTable,
      assignGuestToTable,
      addDocument,
      deleteDocument,
      invitePartner,
      removeMember,
      regenerateInviteCode,
      updateNotificationPrefs,
      notifications,
      unreadNotificationCount,
      markNotificationRead,
      markAllNotificationsRead,
      exportStateJson,
      importStateJson,
    }),
    [
      state,
      isHydrated,
      storageError,
      loadState,
      syncStatus,
      syncError,
      workspaceId,
      joinWorkspaceByCode,
      completeOnboarding,
      registerAccount,
      loginAccount,
      logoutAccount,
      updateUserProfile,
      deleteAccount,
      saveWeddingSetup,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      loadStarterTasks,
      updateTotalBudget,
      addExpense,
      updateExpense,
      deleteExpense,
      addVendor,
      updateVendor,
      toggleVendorFavorite,
      deleteVendor,
      loadSampleVendorCatalog,
      addGuest,
      updateGuest,
      deleteGuest,
      addEvent,
      updateEvent,
      deleteEvent,
      addMoodboard,
      updateMoodboard,
      toggleMoodboardFavorite,
      deleteMoodboard,
      updateInvitation,
      addTable,
      updateTable,
      deleteTable,
      assignGuestToTable,
      addDocument,
      deleteDocument,
      invitePartner,
      removeMember,
      regenerateInviteCode,
      updateNotificationPrefs,
      notifications,
      unreadNotificationCount,
      markNotificationRead,
      markAllNotificationsRead,
      exportStateJson,
      importStateJson,
    ]
  );

  return <WeddingContext.Provider value={value}>{children}</WeddingContext.Provider>;
}

export function useWedding() {
  const ctx = useContext(WeddingContext);
  if (!ctx) throw new Error('useWedding must be used inside WeddingProvider');
  return ctx;
}
