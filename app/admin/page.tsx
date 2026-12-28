"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  CalendarRange,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ContactRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { BRAND_NAME } from "@/lib/brand";
import { getSupabaseClient } from "@/lib/supabase";

type ReservationStatus = "pending" | "confirmed" | "completed" | "cancelled";
type StaffRole = "owner" | "admin" | "staff";
type DashboardSection = "overview" | "appointments" | "calendar" | "customers" | "messages" | "team";

type Reservation = {
  id: string;
  customer_id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  preferred_date: string;
  preferred_time: string;
  location: string;
  notes: string | null;
  status: ReservationStatus;
};
type ReservationMessage = {
  id: string;
  reservation_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

type UnreadMessage = Pick<ReservationMessage, "id" | "reservation_id" | "sender_id">;

const statuses: ReservationStatus[] = ["pending", "confirmed", "completed", "cancelled"];

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatAppointment(date: string, time: string) {
  return new Date(`${date}T${time}`).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getLastSevenDays(reservations: Reservation[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const key = localDateKey(date);
    const count = reservations.filter((reservation) => {
      const created = new Date(reservation.created_at);
      return localDateKey(created) === key;
    }).length;

    return {
      key,
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      count,
    };
  });
}

function TrendChart({ data }: { data: ReturnType<typeof getLastSevenDays> }) {
  const max = Math.max(4, ...data.map((item) => item.count));
  const points = data.map((item, index) => ({
    ...item,
    x: 28 + index * 64,
    y: 112 - (item.count / max) * 84,
  }));
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `28,112 ${line} 412,112`;

  return (
    <div className="trend-chart">
      <svg viewBox="0 0 440 150" role="img" aria-label="Reservation requests received over the last seven days">
        {[28, 56, 84, 112].map((y) => <line key={y} x1="20" x2="420" y1={y} y2={y} className="chart-gridline" />)}
        <polygon points={area} className="chart-area" />
        <polyline points={line} className="chart-line" />
        {points.map((point) => (
          <g key={point.key}>
            <circle cx={point.x} cy={point.y} r="4" className="chart-dot" />
            <text x={point.x} y="139" textAnchor="middle" className="chart-label">{point.label}</text>
          </g>
        ))}
      </svg>
      <div className="chart-legend"><span><i /> Requests</span><span>Past 7 days</span></div>
    </div>
  );
}

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [section, setSection] = useState<DashboardSection>("overview");
  const [role, setRole] = useState<StaffRole>("staff");
  const [currentUserId, setCurrentUserId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReservationId, setSelectedReservationId] = useState("");
  const [conversationSearch, setConversationSearch] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [threadMessages, setThreadMessages] = useState<ReservationMessage[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<UnreadMessage[]>([]);
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(() => localDateKey(new Date()));
  const [recordSearch, setRecordSearch] = useState("");
  const [expandedCustomerEmail, setExpandedCustomerEmail] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamEmail, setTeamEmail] = useState("");
  const [teamRole, setTeamRole] = useState<"admin" | "staff">("staff");

  const loadReservations = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await getSupabaseClient()
        .from("reservations")
        .select("*")
        .order("created_at", { ascending: false });

      if (queryError) throw new Error(queryError.message);
      setReservations((data ?? []) as Reservation[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load reservations.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadUnreadMessages = useCallback(async () => {
    const { data, error: queryError } = await getSupabaseClient()
      .from("reservation_messages")
      .select("id,reservation_id,sender_id")
      .is("read_at", null)
      .order("created_at", { ascending: false });
    if (queryError) {
      setError(queryError.message);
      return;
    }
    setUnreadMessages((data ?? []) as UnreadMessage[]);
  }, []);

  const verifyAdmin = useCallback(async () => {
    try {
      const client = getSupabaseClient();
      const { data, error: userError } = await client.auth.getUser();
      if (userError) throw new Error(userError.message);

      if (!data.user) throw new Error("Sign in to an administrator account to continue.");
      const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      if (profileError) throw new Error(profileError.message);

      const currentRole = profile.role as StaffRole;
      if (!["owner", "admin", "staff"].includes(currentRole)) {
        await client.auth.signOut();
        setSignedIn(false);
        setError("This account does not have administrator access.");
        return;
      }

      setRole(currentRole);
      setCurrentUserId(data.user.id);
      setSignedIn(true);
      await Promise.all([loadReservations(), loadUnreadMessages()]);
    } catch (authError) {
      setSignedIn(false);
      setError(authError instanceof Error ? authError.message : "Could not verify administrator access.");
    }
  }, [loadReservations, loadUnreadMessages]);

  useEffect(() => {
    if (!signedIn) return;

    const client = getSupabaseClient();
    const channel = client
      .channel("admin-reservation-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reservations" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const reservation = payload.new as Reservation;
            setNotice(`New booking received from ${reservation.name}.`);
          }
          void loadReservations();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reservation_messages" },
        () => { void loadUnreadMessages(); },
      )
      .subscribe((status) => {
        const connected = status === "SUBSCRIBED";
        setRealtimeConnected(connected);
        if (connected) {
          void loadReservations();
          void loadUnreadMessages();
        }
      });

    return () => {
      setRealtimeConnected(false);
      void client.removeChannel(channel);
    };
  }, [loadReservations, loadUnreadMessages, signedIn]);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const { data, error: sessionError } = await getSupabaseClient().auth.getSession();
        if (sessionError) throw new Error(sessionError.message);
        if (data.session) await verifyAdmin();
      } catch (sessionError) {
        if (active) {
          setError(sessionError instanceof Error ? sessionError.message : "Could not check your session.");
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [verifyAdmin]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      const { error: signInError } = await getSupabaseClient().auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw new Error(signInError.message);
      await verifyAdmin();
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Could not sign in.");
    }
  }

  async function sendPasswordReset() {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Enter your email address first, then choose “Forgot your password?”.");
      return;
    }

    try {
      const { error: resetError } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/account/password`,
      });
      if (resetError) throw new Error(resetError.message);
      setNotice("If that email has an account, a password reset link is on its way.");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Could not send the reset email.");
    }
  }

  async function updateStatus(id: string, status: ReservationStatus) {
    setError("");
    setNotice("");

    try {
      const { error: updateError } = await getSupabaseClient()
        .from("reservations")
        .update({ status })
        .eq("id", id);

      if (updateError) throw new Error(updateError.message);
      setReservations((current) =>
        current.map((reservation) => reservation.id === id ? { ...reservation, status } : reservation),
      );
      setNotice("Reservation status updated.");
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update reservation.");
    }
  }

  async function sendAdminMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedConversation || !messageDraft.trim()) return;
    setError("");

    try {
      const { data, error: sendError } = await getSupabaseClient()
        .from("reservation_messages")
        .insert({ reservation_id: selectedConversation.id, body: messageDraft.trim() })
        .select()
        .single();
      if (sendError) throw new Error(sendError.message);
      // Show it straight away; live updates may be offline or deliver it a second time.
      const sent = data as ReservationMessage;
      setThreadMessages((current) => current.some((message) => message.id === sent.id) ? current : [...current, sent]);
      setMessageDraft("");
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send this message.");
    }
  }

  async function inviteStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      const { data: sessionData, error: sessionError } = await getSupabaseClient().auth.getSession();
      if (sessionError) throw new Error(sessionError.message);
      if (!sessionData.session) throw new Error("Sign in again before inviting a team member.");

      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: teamEmail, fullName: teamName, role: teamRole }),
      });
      const result = await response.json() as { error?: string; email?: string; role?: string };
      if (!response.ok) throw new Error(result.error || "Could not invite this team member.");

      setNotice(`Invitation sent to ${result.email} with ${result.role} access.`);
      setTeamEmail("");
      setTeamName("");
      setTeamRole("staff");
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Could not invite this team member.");
    }
  }

  async function signOut() {
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) throw new Error(signOutError.message);
      setSignedIn(false);
      setReservations([]);
      setRealtimeConnected(false);
      setCurrentUserId("");
      setRole("staff");
      setThreadMessages([]);
      setUnreadMessages([]);
      setSelectedReservationId("");
      setError("");
      setNotice("");
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  const todayKey = localDateKey(new Date());
  const pendingCount = reservations.filter((item) => item.status === "pending").length;
  const confirmedCount = reservations.filter((item) => item.status === "confirmed").length;
  const todayCount = reservations.filter(
    (item) => item.preferred_date === todayKey && item.status !== "cancelled",
  ).length;
  const trend = useMemo(() => getLastSevenDays(reservations), [reservations]);
  // Every reservation has its own private thread, so each one is listed separately.
  const unreadCounts = useMemo(() => {
    const customerIds = new Map(reservations.map((reservation) => [reservation.id, reservation.customer_id]));
    const counts = new Map<string, number>();
    for (const message of unreadMessages) {
      if (customerIds.get(message.reservation_id) !== message.sender_id) continue;
      counts.set(message.reservation_id, (counts.get(message.reservation_id) ?? 0) + 1);
    }
    return counts;
  }, [reservations, unreadMessages]);
  const unreadTotal = Array.from(unreadCounts.values()).reduce((total, count) => total + count, 0);
  const selectedConversation = reservations.find((reservation) => reservation.id === selectedReservationId);
  const filteredConversations = reservations
    .filter((reservation) => {
      const query = conversationSearch.trim().toLowerCase();
      return !query || [reservation.name, reservation.email, reservation.service].some((value) => value.toLowerCase().includes(query));
    })
    .sort((left, right) => Number(unreadCounts.has(right.id)) - Number(unreadCounts.has(left.id)));
  const filteredReservations = reservations.filter((reservation) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [
      reservation.name,
      reservation.email,
      reservation.phone,
      reservation.service,
    ].some((value) => value.toLowerCase().includes(query));
    const matchesStatus = statusFilter === "all" || reservation.status === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const customerRecords = useMemo(() => {
    const records = new Map<string, { email: string; name: string; phone: string; reservations: Reservation[] }>();
    for (const reservation of reservations) {
      const key = reservation.email.toLowerCase();
      const record = records.get(key) ?? {
        email: reservation.email,
        name: reservation.name,
        phone: reservation.phone,
        reservations: [],
      };
      record.reservations.push(reservation);
      records.set(key, record);
    }
    return Array.from(records.values());
  }, [reservations]);
  const filteredRecords = customerRecords.filter((customer) => {
    const query = recordSearch.trim().toLowerCase();
    return !query || [customer.name, customer.email, customer.phone].some((value) => value.toLowerCase().includes(query));
  });
  const calendarCells = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(year, month, index - firstWeekday + 1);
      const key = localDateKey(date);
      return {
        key,
        day: date.getDate(),
        inMonth: date.getMonth() === month,
        count: reservations.filter((reservation) => reservation.preferred_date === key && reservation.status !== "cancelled").length,
      };
    });
  }, [calendarDate, reservations]);
  const selectedDayReservations = reservations
    .filter((reservation) => reservation.preferred_date === selectedCalendarDay)
    .sort((left, right) => left.preferred_time.localeCompare(right.preferred_time));

  useEffect(() => {
    if (!signedIn || section !== "messages" || !selectedConversation) {
      setThreadMessages([]);
      return;
    }

    let active = true;
    const client = getSupabaseClient();
    const { id: reservationId, customer_id: customerId } = selectedConversation;

    async function loadThread() {
      const { data, error: queryError } = await client
        .from("reservation_messages")
        .select("*")
        .eq("reservation_id", reservationId)
        .order("created_at", { ascending: true });

      if (queryError) throw new Error(queryError.message);
      if (!active) return;
      const thread = (data ?? []) as ReservationMessage[];
      setThreadMessages(thread);
      const unreadIds = thread
        .filter((message) => message.sender_id === customerId && !message.read_at)
        .map((message) => message.id);
      if (unreadIds.length) {
        const { error: readError } = await client
          .from("reservation_messages")
          .update({ read_at: new Date().toISOString() })
          .in("id", unreadIds);
        if (!active) return;
        if (readError) setError(readError.message);
      }
      // Always refresh: a colleague may have read these messages first.
      void loadUnreadMessages();
    }

    void loadThread().catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Could not load the conversation.");
    });

    const channel = client
      .channel(`admin-reservation-messages-${reservationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reservation_messages",
          filter: `reservation_id=eq.${reservationId}`,
        },
        () => {
          void loadThread().catch((loadError: unknown) => {
            if (active) setError(loadError instanceof Error ? loadError.message : "Could not refresh messages.");
          });
        },
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [loadUnreadMessages, section, selectedConversation, signedIn]);

  return (
    <section className="admin-page">
      {!signedIn ? (
        <div className="login-screen">
          <div className="login-aside">
            <span className="login-logo"><LogoMark size={84} /></span>
            <span className="login-brand">{BRAND_NAME}</span>
            <span className="login-aside-caption">A softer place to land.</span>
            <div className="login-aside-bottom"><Sparkles size={15} /> YOUR PRIVATE SPA, BEAUTIFULLY MANAGED</div>
          </div>
          <div className="login-content">
            <div className="login-card">
              <span className="eyebrow">STAFF PORTAL</span>
              <h1>Welcome back.</h1>
              <p>Sign in to manage appointments and take care of every guest.</p>
              {error && <p className="admin-alert" role="alert">{error}</p>}
              {checkingSession ? <p className="admin-loading">Checking your session…</p> : (
                <form onSubmit={signIn}>
                  <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                  <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
                  <button className="login-submit" type="submit">Sign in to dashboard <ArrowRight size={15} /></button>
                </form>
              )}
              {notice && <p className="admin-notice" role="status">{notice}</p>}
              {!checkingSession && <button className="forgot-password" type="button" onClick={() => void sendPasswordReset()}>Forgot your password?</button>}
              <a className="back-home" href="/">← Back to {BRAND_NAME}</a>
            </div>
          </div>
        </div>
      ) : (
        <div className="admin-layout">
          <aside className="admin-sidebar">
            <a className="sidebar-brand" href="/"><span className="brand-mark"><LogoMark size={40} /></span><span>{BRAND_NAME}<small>ADMINISTRATION</small></span></a>
            <div className="sidebar-label">WORKSPACE</div>
            <nav className="admin-nav" aria-label="Admin navigation">
              <button className={section === "overview" ? "nav-item active" : "nav-item"} onClick={() => setSection("overview")}>
                <LayoutDashboard size={17} /> Overview
              </button>
              <button className={section === "appointments" ? "nav-item active" : "nav-item"} onClick={() => setSection("appointments")}>
                <CalendarDays size={17} /> Appointments
                {pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}
              </button>
              <button className={section === "calendar" ? "nav-item active" : "nav-item"} onClick={() => setSection("calendar")}>
                <CalendarRange size={17} /> Calendar
              </button>
              <button className={section === "customers" ? "nav-item active" : "nav-item"} onClick={() => setSection("customers")}>
                <ContactRound size={17} /> Customers
              </button>
              <button className={section === "messages" ? "nav-item active" : "nav-item"} onClick={() => setSection("messages")}>
                <MessageCircle size={17} /> Messages
                {unreadTotal > 0 && <span className="nav-count" aria-label={`${unreadTotal} unread`}>{unreadTotal}</span>}
              </button>
              {role === "owner" && (
                <button className={section === "team" ? "nav-item active" : "nav-item"} onClick={() => setSection("team")}>
                  <Shield size={17} /> Team access
                </button>
              )}
            </nav>
            <div className="sidebar-bottom">
              <div className="sidebar-live"><span className={realtimeConnected ? "live-dot on" : "live-dot"} />{realtimeConnected ? "Live updates connected" : "Live updates offline"}</div>
              <button className="sidebar-signout" onClick={() => void signOut()}><LogOut size={16} /> Sign out</button>
              <span className="sidebar-footnote">ROYAL XTASY · VICTORIA ISLAND</span>
            </div>
          </aside>

          <main className="admin-main">
            <header className="workspace-header">
              <div className="mobile-brand"><span className="brand-mark"><LogoMark size={40} /></span>{BRAND_NAME}</div>
              <div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{section.charAt(0).toUpperCase() + section.slice(1)}</strong></div>
              <div className="header-controls">
                <span className="today-label">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
                <button className="icon-button" aria-label="Refresh reservations" onClick={() => void loadReservations()} disabled={isLoading}><RefreshCw size={16} className={isLoading ? "spinning" : ""} /></button>
                <button className="mobile-signout" aria-label="Sign out" onClick={() => void signOut()}><LogOut size={17} /></button>
              </div>
            </header>
            <div className="workspace-content">
              <div className="welcome-row">
                <div>
                  <span className="eyebrow">{section === "messages" ? "A PERSONAL TOUCH, ALWAYS" : section === "customers" ? "EVERY GUEST, THOUGHTFULLY CARED FOR" : section === "team" ? "YOUR PEOPLE, YOUR PERMISSIONS" : "THE SPA, AT A GLANCE"}</span>
                  <h1>{section === "overview" ? "Good to see you." : section === "appointments" ? "Appointments." : section === "calendar" ? "Spa calendar." : section === "customers" ? "Your guests." : section === "team" ? "Your team." : "Guest messages."}</h1>
                  <p>{section === "overview" ? "Here’s what’s happening at your spa today." : section === "appointments" ? "Every guest, every detail, all in one place." : section === "calendar" ? "A clear view of every requested visit." : section === "customers" ? "Customer profiles and their complete booking history." : section === "team" ? "Invite trusted team members with role-based access." : "Private conversations, right here in your workspace."}</p>
                </div>
                {section === "overview" && (
                  <button className="primary-action" onClick={() => setSection("appointments")}><CalendarPlus size={16} /> View appointments</button>
                )}
              </div>
              {error && <p className="admin-alert" role="alert">{error}</p>}
              {notice && <p className="admin-notice" role="status">{notice}</p>}

              {section === "overview" ? (
                <>
                  <div className="metric-grid">
                    <article className="metric-card"><div className="metric-heading"><span>Total reservations</span><span className="metric-icon rose"><Users size={17} /></span></div><strong>{reservations.length}</strong><small>All requests received</small></article>
                    <article className="metric-card"><div className="metric-heading"><span>Needs attention</span><span className="metric-icon gold"><Clock3 size={17} /></span></div><strong>{pendingCount}</strong><small>Waiting for confirmation</small></article>
                    <article className="metric-card"><div className="metric-heading"><span>Confirmed</span><span className="metric-icon green"><CheckCircle2 size={17} /></span></div><strong>{confirmedCount}</strong><small>Ready to welcome</small></article>
                    <article className="metric-card"><div className="metric-heading"><span>On the schedule today</span><span className="metric-icon slate"><CalendarDays size={17} /></span></div><strong>{todayCount}</strong><small>Not including cancelled</small></article>
                  </div>

                  <div className="dashboard-grid">
                    <section className="panel trend-panel">
                      <div className="panel-heading"><div><h2>Booking activity</h2><p>A little look at the last seven days</p></div><span className="panel-icon"><ArrowDownRight size={17} /></span></div>
                      <TrendChart data={trend} />
                    </section>
                    <section className="panel attention-panel">
                      <div className="panel-heading"><div><h2>Needs your attention</h2><p>Requests waiting for a reply</p></div></div>
                      <div className="attention-number">{pendingCount}<span>pending</span></div>
                      <div className="attention-progress"><span style={{ width: `${reservations.length ? Math.max(5, (pendingCount / reservations.length) * 100) : 0}%` }} /></div>
                      <p className="attention-copy">{pendingCount ? "A quick confirmation helps guests plan their moment of calm." : "You’re all caught up. New requests will appear here."}</p>
                      <button className="text-action" onClick={() => { setStatusFilter("pending"); setSection("appointments"); }}>Review requests <ArrowRight size={14} /></button>
                    </section>
                  </div>

                  <section className="panel recent-panel">
                    <div className="panel-heading recent-heading"><div><h2>Recent reservations</h2><p>Your latest guest requests</p></div><button className="text-action" onClick={() => setSection("appointments")}>All appointments <ArrowRight size={14} /></button></div>
                    {reservations.length ? (
                      <div className="reservation-table-wrap">
                        <table className="reservation-table">
                          <thead><tr><th>GUEST</th><th>EXPERIENCE</th><th>REQUESTED FOR</th><th>STATUS</th><th /></tr></thead>
                          <tbody>{reservations.slice(0, 5).map((reservation) => (
                            <tr key={reservation.id}>
                              <td><span className="guest-avatar">{reservation.name.trim().charAt(0).toUpperCase()}</span><span className="guest-cell"><strong>{reservation.name}</strong><small>{reservation.email}</small></span></td>
                              <td>{reservation.service}</td>
                              <td>{formatAppointment(reservation.preferred_date, reservation.preferred_time)}</td>
                              <td><span className={`status-tag status-${reservation.status}`}>{reservation.status}</span></td>
                              <td><button className="row-action" aria-label={`Manage ${reservation.name}'s appointment`} onClick={() => setSection("appointments")}><ArrowRight size={15} /></button></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    ) : <div className="empty-state"><CalendarDays size={23} /><strong>No reservations just yet</strong><span>New guest requests will show up here.</span></div>}
                  </section>
                </>
              ) : section === "appointments" ? (
                <section className="panel appointments-panel">
                  <div className="appointment-toolbar">
                    <div><h2>All appointments</h2><p>{reservations.length} {reservations.length === 1 ? "reservation" : "reservations"} in total</p></div>
                    <div className="appointment-filters">
                      <label className="search-field"><Search size={16} /><input aria-label="Search appointments" placeholder="Search guests or services" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
                      <label className="filter-select"><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}</select></label>
                    </div>
                  </div>
                  {filteredReservations.length ? (
                    <div className="appointment-list">
                      {filteredReservations.map((reservation) => (
                        <article className="appointment-card" key={reservation.id}>
                          <div className="appointment-main">
                            <span className="guest-avatar">{reservation.name.trim().charAt(0).toUpperCase()}</span>
                            <div className="appointment-identity"><div><h3>{reservation.name}</h3><span className={`status-tag status-${reservation.status}`}>{reservation.status}</span></div><p>{reservation.service}</p></div>
                            {role !== "staff" && <label className="status-control"><span>UPDATE STATUS</span><select aria-label={`Status for ${reservation.name}`} value={reservation.status} onChange={(event) => void updateStatus(reservation.id, event.target.value as ReservationStatus)}>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>}
                          </div>
                          <div className="appointment-details">
                            <span><CalendarDays size={14} />{formatAppointment(reservation.preferred_date, reservation.preferred_time)}</span>
                            <a href={`mailto:${reservation.email}`}><Mail size={14} />{reservation.email}</a>
                            <a href={`tel:${reservation.phone}`}><Phone size={14} />{reservation.phone}</a>
                            <button className="message-guest-action" onClick={() => { setSelectedReservationId(reservation.id); setMessageDraft(""); setSection("messages"); }}><MessageCircle size={14} />Private message</button>
                          </div>
                          {(reservation.notes || reservation.location) && (
                            <div className="appointment-extra">
                              <span><b>LOCATION</b>{reservation.location}</span>
                              {reservation.notes && <span><b>GUEST NOTE</b>{reservation.notes}</span>}
                              <small>Received {new Date(reservation.created_at).toLocaleString()}</small>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state"><Search size={22} /><strong>{reservations.length ? "No matching appointments" : "No reservations yet"}</strong><span>{reservations.length ? "Try changing your search or status filter." : "New guest requests will appear here."}</span></div>
                  )}
                </section>
              ) : section === "messages" ? (
                <section className="panel messaging-panel">
                  <aside className="guest-list-panel">
                    <div className="guest-list-heading"><div><h2>Conversations</h2><p>One for each reservation</p></div></div>
                    <label className="guest-search"><Search size={15} /><input aria-label="Search guests" placeholder="Find a guest" value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} /></label>
                    <div className="guest-list">
                      {filteredConversations.map((reservation) => (
                        <button
                          className={`guest-list-item${selectedConversation?.id === reservation.id ? " selected" : ""}`}
                          key={reservation.id}
                          onClick={() => { setSelectedReservationId(reservation.id); setMessageDraft(""); }}
                        >
                          <span className="guest-avatar">{reservation.name.trim().charAt(0).toUpperCase()}</span>
                          <span className="guest-preview"><strong>{reservation.name}</strong><small>{reservation.service}</small><small>{formatAppointment(reservation.preferred_date, reservation.preferred_time)}</small></span>
                          {unreadCounts.has(reservation.id) && <span className="nav-count" aria-label={`${unreadCounts.get(reservation.id)} unread`}>{unreadCounts.get(reservation.id)}</span>}
                          <span className={`guest-status status-${reservation.status}`} aria-label={reservation.status} />
                        </button>
                      ))}
                      {!filteredConversations.length && <div className="guest-list-empty">{reservations.length ? "No conversations match that search." : "Guest contacts appear here after a reservation is received."}</div>}
                    </div>
                  </aside>
                  <div className="message-workspace">
                    {selectedConversation ? (
                      <>
                        <header className="message-customer-header">
                          <span className="guest-avatar">{selectedConversation.name.trim().charAt(0).toUpperCase()}</span>
                          <div><h2>{selectedConversation.name}</h2><p>{selectedConversation.email} · {selectedConversation.phone}</p></div>
                          <span className={`status-tag status-${selectedConversation.status}`}>{selectedConversation.status}</span>
                        </header>
                        <div className="message-context">
                          <span><CalendarDays size={15} />{formatAppointment(selectedConversation.preferred_date, selectedConversation.preferred_time)}</span>
                          <span>{selectedConversation.service}</span>
                        </div>
                        <div className="admin-thread" aria-live="polite">
                          {threadMessages.length ? threadMessages.map((message) => (
                            <article className={`thread-message${message.sender_id === currentUserId ? " mine" : ""}`} key={message.id}>
                              <span>{message.sender_id === currentUserId ? "You" : message.sender_name}</span>
                              <p>{message.body}</p>
                              <time>{new Date(message.created_at).toLocaleString()}</time>
                            </article>
                          )) : <div className="message-placeholder"><span className="message-symbol"><MessageCircle size={21} /></span><strong>Start a thoughtful conversation</strong><p>Send a private message to {selectedConversation.name}. Replies appear here in real time.</p></div>}
                        </div>
                        <form className="message-compose" onSubmit={sendAdminMessage}>
                          <label htmlFor="customer-message">YOUR MESSAGE</label>
                          <textarea
                            id="customer-message"
                            maxLength={4000}
                            value={messageDraft}
                            onChange={(event) => setMessageDraft(event.target.value)}
                            placeholder={`Write a private message to ${selectedConversation.name.split(" ")[0]}…`}
                            rows={3}
                          />
                          <div className="message-compose-footer">
                            <span>Private to this guest and the spa team.</span>
                            <button className="message-send" type="submit" disabled={!messageDraft.trim()}><Send size={14} /> Send message</button>
                          </div>
                        </form>
                      </>
                    ) : (
                      <div className="empty-state"><MessageCircle size={23} /><strong>{reservations.length ? "Choose a conversation" : "No guest conversations yet"}</strong><span>{reservations.length ? "Select a reservation to read and reply to its messages." : "Guest reservations will appear here when someone books."}</span></div>
                    )}
                  </div>
                </section>
              ) : section === "calendar" ? (
                <section className="panel calendar-panel">
                  <div className="calendar-month-heading">
                    <div><h2>{calendarDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><p>Appointments are shown on their requested date.</p></div>
                    <div><button aria-label="Previous month" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))}><ChevronLeft size={17} /></button><button aria-label="Next month" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))}><ChevronRight size={17} /></button></div>
                  </div>
                  <div className="calendar-layout">
                    <div className="calendar-grid">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
                      {calendarCells.map((cell) => (
                        <button key={cell.key} className={`calendar-day${cell.inMonth ? "" : " outside"}${cell.key === selectedCalendarDay ? " chosen" : ""}`} onClick={() => setSelectedCalendarDay(cell.key)}>
                          <span>{cell.day}</span>{cell.count > 0 && <i>{cell.count}</i>}
                        </button>
                      ))}
                    </div>
                    <aside className="calendar-agenda">
                      <span className="eyebrow">DAY AT A GLANCE</span>
                      <h3>{new Date(`${selectedCalendarDay}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3>
                      {selectedDayReservations.length ? selectedDayReservations.map((reservation) => (
                        <article key={reservation.id}>
                          <time>{reservation.preferred_time.slice(0, 5)}</time>
                          <div><strong>{reservation.name}</strong><span>{reservation.service}</span><small>{reservation.status}</small></div>
                        </article>
                      )) : <p className="agenda-empty">Nothing scheduled for this day.</p>}
                    </aside>
                  </div>
                </section>
              ) : section === "customers" ? (
                <section className="panel customers-panel">
                  <div className="appointment-toolbar">
                    <div><h2>Customer records</h2><p>{customerRecords.length} {customerRecords.length === 1 ? "guest" : "guests"} from reservation history</p></div>
                    <label className="search-field"><Search size={16} /><input aria-label="Search customer records" placeholder="Search name, email or phone" value={recordSearch} onChange={(event) => setRecordSearch(event.target.value)} /></label>
                  </div>
                  {filteredRecords.length ? filteredRecords.map((customer) => (
                    <article className="customer-record" key={customer.email}>
                      <button className="customer-record-summary" onClick={() => setExpandedCustomerEmail(expandedCustomerEmail === customer.email ? "" : customer.email)}>
                        <span className="guest-avatar">{customer.name.trim().charAt(0).toUpperCase()}</span>
                        <span className="guest-cell"><strong>{customer.name}</strong><small>{customer.email} · {customer.phone}</small></span>
                        <span className="record-count">{customer.reservations.length} {customer.reservations.length === 1 ? "visit" : "visits"}</span>
                        <ChevronRight size={16} className={expandedCustomerEmail === customer.email ? "turned" : ""} />
                      </button>
                      {expandedCustomerEmail === customer.email && (
                        <div className="customer-history">
                          {customer.reservations.map((reservation) => (
                            <div key={reservation.id}><span>{formatAppointment(reservation.preferred_date, reservation.preferred_time)}</span><strong>{reservation.service}</strong><span className={`status-tag status-${reservation.status}`}>{reservation.status}</span></div>
                          ))}
                          <button onClick={() => { setSelectedReservationId(customer.reservations[0].id); setMessageDraft(""); setSection("messages"); }}><MessageCircle size={13} /> Open latest conversation</button>
                        </div>
                      )}
                    </article>
                  )) : <div className="empty-state"><Users size={22} /><strong>No customer records found</strong><span>Customer history is built from saved reservations.</span></div>}
                </section>
              ) : (
                <section className="panel team-panel">
                  {role === "owner" ? (
                    <>
                      <div className="team-intro"><span className="team-icon"><Shield size={20} /></span><div><h2>Invite a team member</h2><p>Staff can see bookings and reply to messages. Admins can also confirm, complete and cancel bookings. Only you, the owner, can invite people.</p></div></div>
                      <form className="team-form" onSubmit={inviteStaff}>
                        <label>FULL NAME<input autoComplete="name" required maxLength={120} value={teamName} onChange={(event) => setTeamName(event.target.value)} /></label>
                        <label>EMAIL ADDRESS<input type="email" autoComplete="email" required value={teamEmail} onChange={(event) => setTeamEmail(event.target.value)} /></label>
                        <label>ACCESS ROLE<select value={teamRole} onChange={(event) => setTeamRole(event.target.value as "admin" | "staff")}><option value="staff">Staff · daily operations</option><option value="admin">Admin · operations management</option></select></label>
                        <button className="primary-action" type="submit"><UserPlus size={15} /> Send invitation</button>
                      </form>
                    </>
                  ) : <div className="empty-state"><Shield size={22} /><strong>Owner access required</strong><span>Only the spa owner can invite or change team accounts.</span></div>}
                </section>
              )}
              {isLoading && <div className="sync-status"><RefreshCw size={13} className="spinning" /> Syncing reservations</div>}
            </div>
          </main>
        </div>
      )}

      <style jsx>{`
        .admin-page{min-height:100vh;background:#f7f5f1;color:#28231f;font-family:Arial,Helvetica,sans-serif}
        .login-screen{min-height:100vh;display:grid;grid-template-columns:minmax(280px,.8fr) 1.2fr;background:#fbfaf7}
        .login-aside{position:relative;display:flex;flex-direction:column;justify-content:center;padding:9vw;background:linear-gradient(145deg,#392d25,#76614f);color:#fff}
        .login-brand{font-family:Georgia,"Times New Roman",serif;font-size:clamp(34px,4vw,56px);letter-spacing:-.05em}
        .login-aside-caption{margin-top:13px;color:#eddfce;font-family:Georgia,"Times New Roman",serif;font-size:20px;font-style:italic}
        .login-aside-bottom{position:absolute;bottom:40px;left:9vw;display:flex;align-items:center;gap:10px;color:#e3cda9;font-size:12px;letter-spacing:.15em}
        .login-content{display:grid;place-items:center;padding:35px}
        .login-card{width:min(390px,100%)}
        .eyebrow{color:#8f5c4d;font-size:12px;font-weight:700;letter-spacing:.2em}
        .login-card h1{margin:14px 0 9px;font-family:Georgia,"Times New Roman",serif;font-size:48px;font-weight:400;letter-spacing:-.04em}
        .login-card>p{margin:0;color:var(--muted);font-size:13px;line-height:1.75}
        .login-card form{display:grid;gap:19px;margin-top:31px}
        .login-card label{display:grid;gap:8px;color:#59534c;font-size:13px;font-weight:600}
        .login-card input{height:47px;padding:0 13px;border:1px solid #e2dbd1;background:#fff;color:#28231f;font-size:13px;outline:none}
        .login-card input:focus{border-color:#9c6a5a;box-shadow:0 0 0 3px #9c6a5a1c}
        .login-submit{display:flex;align-items:center;justify-content:center;gap:10px;height:49px;margin-top:4px;border:0;background:#65473c;color:white;font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}
        .login-submit:hover{background:#51382f}
        .back-home{display:inline-block;margin-top:26px;color:var(--muted);font-size:13px}
        .admin-layout{min-height:100vh;display:grid;grid-template-columns:244px minmax(0,1fr)}
        .admin-sidebar{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;padding:27px 19px 21px;background:#302a25;color:#f8f3eb}
        .sidebar-brand{display:flex;align-items:center;gap:11px;padding:0 4px 34px;font-family:Georgia,"Times New Roman",serif;font-size:16px;letter-spacing:-.02em}
        .brand-mark{color:#e4c09a}
        .login-logo{margin-bottom:18px;color:#e4c09a}
        .sidebar-brand small{display:block;margin-top:4px;color:#b8a99a;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:.16em}
        .sidebar-label{padding:0 10px 11px;color:#c8bfb4;font-size:11px;font-weight:700;letter-spacing:.16em}
        .admin-nav{display:grid;gap:4px}
        .nav-item{display:flex;align-items:center;gap:12px;width:100%;padding:12px 11px;border:0;background:transparent;color:#cfc5b9;text-align:left;font-size:12px;cursor:pointer}
        .nav-item:hover,.nav-item.active{background:#ffffff12;color:#fff}
        .nav-item.active{box-shadow:inset 2px 0 #d9b78e}
        .nav-item.active :global(svg){color:#e1bd93}
        .forgot-password{display:block;margin:16px 0 0;padding:0;border:0;background:none;color:var(--rose-dark);font-size:12px;text-decoration:underline;cursor:pointer}
        .nav-count{display:grid;place-items:center;min-width:19px;height:19px;margin-left:auto;border-radius:50%;background:#a76653;color:white;font-size:12px}
        .sidebar-bottom{margin-top:auto}
        .sidebar-live{display:flex;align-items:center;gap:9px;padding:13px 10px;border-top:1px solid #ffffff20;color:#c8bfb4;font-size:13px}
        .live-dot{width:7px;height:7px;border-radius:50%;background:#9e7464}
        .live-dot.on{background:#87b27e;box-shadow:0 0 0 3px #87b27e22}
        .sidebar-signout{display:flex;align-items:center;gap:10px;width:100%;padding:12px 10px;border:0;background:transparent;color:#d9d0c6;text-align:left;font-size:13px;cursor:pointer}
        .sidebar-signout:hover{color:#fff}
        .sidebar-footnote{display:block;padding:15px 10px 0;color:#b8a99a;font-size:11px;letter-spacing:.12em}
        .admin-main{min-width:0}
        .workspace-header{position:sticky;top:0;z-index:5;height:67px;display:flex;align-items:center;justify-content:space-between;padding:0 4.2vw;border-bottom:1px solid #ebe7e0;background:#fbfaf8}
        .breadcrumb{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13px}
        .breadcrumb strong{color:#3a342e;font-weight:600}
        .header-controls{display:flex;align-items:center;gap:16px}
        .today-label{color:var(--muted);font-size:13px}
        .icon-button,.mobile-signout{display:grid;place-items:center;width:34px;height:34px;border:1px solid #e6e1d9;background:#fff;color:#60584f;cursor:pointer}
        .icon-button:disabled{opacity:.55;cursor:wait}
        .mobile-brand,.mobile-signout{display:none}
        .workspace-content{max-width:1450px;margin:0 auto;padding:38px 4.2vw 55px}
        .welcome-row{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:25px}
        .welcome-row h1{margin:8px 0 6px;font-family:Georgia,"Times New Roman",serif;font-size:clamp(33px,3.8vw,46px);font-weight:400;letter-spacing:-.045em}
        .welcome-row p{margin:0;color:var(--muted);font-size:12px}
        .primary-action{display:flex;align-items:center;gap:9px;padding:12px 15px;border:1px solid #65473c;background:#65473c;color:#fff;font-size:13px;font-weight:600;letter-spacing:.04em;cursor:pointer}
        .primary-action:hover{background:#51382f}
        .metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
        .metric-card{min-height:130px;padding:17px 18px;border:1px solid #ebe6df;background:#fff}
        .metric-heading{display:flex;align-items:center;justify-content:space-between;color:#777067;font-size:13px}
        .metric-icon{display:grid;place-items:center;width:31px;height:31px;border-radius:50%}
        .metric-icon.rose{background:#f7ece8;color:#9b6658}.metric-icon.gold{background:#f8f1e3;color:#a57e3d}.metric-icon.green{background:#edf3eb;color:#63825d}.metric-icon.slate{background:#eef0f1;color:#68747b}
        .metric-card>strong{display:block;margin-top:11px;font-family:Georgia,"Times New Roman",serif;font-size:31px;font-weight:400;line-height:1}
        .metric-card>small{display:block;margin-top:8px;color:var(--muted);font-size:12px}
        .dashboard-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(220px,.8fr);gap:13px;margin-top:14px}
        .panel{border:1px solid #ebe6df;background:#fff}
        .trend-panel,.attention-panel{min-height:250px;padding:19px 20px}
        .panel-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
        .panel-heading h2,.appointment-toolbar h2{margin:0;color:#39332e;font-size:13px;font-weight:600}
        .panel-heading p,.appointment-toolbar p{margin:6px 0 0;color:var(--muted);font-size:13px}
        .panel-icon{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#f5f0e9;color:#86644e}
        :global(.trend-chart){margin-top:17px}
        :global(.trend-chart svg){display:block;width:100%;height:auto;overflow:visible}
        :global(.chart-gridline){stroke:#eeeae4;stroke-width:1}
        :global(.chart-area){fill:#a86f5b;fill-opacity:.09}
        :global(.chart-line){fill:none;stroke:#9b6654;stroke-width:2}
        :global(.chart-dot){fill:#fff;stroke:#9b6654;stroke-width:2}
        :global(.chart-label){fill:#62584f;font-size:12px;font-family:Arial,Helvetica,sans-serif}
        :global(.chart-legend){display:flex;align-items:center;justify-content:space-between;color:var(--muted);font-size:12px}
        :global(.chart-legend span:first-child){display:flex;align-items:center;gap:7px}
        :global(.chart-legend i){width:7px;height:7px;border-radius:50%;background:#9b6654}
        .attention-number{display:flex;align-items:baseline;gap:8px;margin-top:25px;font-family:Georgia,"Times New Roman",serif;font-size:39px}
        .attention-number span{color:var(--muted);font-family:Arial,Helvetica,sans-serif;font-size:13px}
        .attention-progress{height:4px;margin-top:11px;background:#f0ede8}
        .attention-progress span{display:block;height:100%;background:#b18062;transition:width .25s}
        .attention-copy{min-height:32px;margin:13px 0 8px;color:var(--muted);font-size:13px;line-height:1.6}
        .text-action{display:inline-flex;align-items:center;gap:8px;padding:7px 0;border:0;background:transparent;color:#765247;font-size:13px;font-weight:600;cursor:pointer}
        .text-action:hover{color:#a15e4d}
        .recent-panel{margin-top:14px}
        .recent-heading{align-items:center;padding:18px 20px;border-bottom:1px solid #f0ece7}
        .recent-heading .text-action{padding:0}
        .reservation-table-wrap{overflow-x:auto}
        .reservation-table{width:100%;border-collapse:collapse;text-align:left}
        .reservation-table th{padding:12px 15px;color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.11em}
        .reservation-table td{padding:12px 15px;border-top:1px solid #f2efea;color:#716a62;font-size:13px;white-space:nowrap}
        .reservation-table td:first-child{display:flex;align-items:center;gap:10px}
        .guest-avatar{flex:0 0 auto;display:grid;place-items:center;width:33px;height:33px;border-radius:50%;background:#f2e8de;color:#795646;font-family:Georgia,"Times New Roman",serif;font-size:14px}
        .guest-cell{display:grid;gap:4px}
        .guest-cell strong{color:#39332e;font-size:13px;font-weight:600}
        .guest-cell small{color:var(--muted);font-size:12px}
        .status-tag{display:inline-flex;align-items:center;min-height:20px;padding:4px 8px;border-radius:20px;background:#f6eee0;color:#8a6c38;font-size:11px;letter-spacing:.04em;text-transform:capitalize}
        .status-confirmed{background:#edf3eb;color:#54724c}
        .status-completed{background:#eef0f1;color:#5e6a71}
        .status-cancelled{background:#f7eae6;color:#985d4d}
        .row-action{display:grid;place-items:center;width:27px;height:27px;border:1px solid #ede8e1;background:#fff;color:var(--muted);cursor:pointer}
        .row-action:hover{border-color:#bd9a82;color:#704b3f}
        .appointments-panel{padding:0 20px 20px}
        .appointment-toolbar{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:20px 0;border-bottom:1px solid #f0ece7}
        .appointment-filters{display:flex;gap:8px}
        .search-field{display:flex;align-items:center;gap:8px;width:230px;padding:0 10px;border:1px solid #e9e4dc;background:#fff;color:var(--muted)}
        .search-field input{width:100%;height:35px;border:0;outline:0;background:transparent;color:#39332e;font-size:13px}
        .filter-select select,.status-control select{height:37px;padding:0 26px 0 10px;border:1px solid #e9e4dc;background:#fff;color:#625b53;font-size:13px;text-transform:capitalize}
        .appointment-list{display:grid;gap:11px;padding-top:14px}
        .appointment-card{padding:17px;border:1px solid #efeae3;background:#fff}
        .appointment-main{display:flex;align-items:center;gap:12px}
        .appointment-identity{min-width:0;flex:1}
        .appointment-identity>div{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
        .appointment-identity h3{margin:0;color:#37312b;font-size:12px;font-weight:600}
        .appointment-identity p{margin:6px 0 0;color:var(--muted);font-size:13px}
        .status-control{display:grid;gap:6px}
        .status-control>span{color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.12em}
        .status-control select{height:32px;min-width:125px}
        .appointment-details{display:flex;flex-wrap:wrap;gap:10px 20px;margin:15px 0 0 45px;padding-top:12px;border-top:1px solid #f2efea}
        .appointment-details span,.appointment-details a{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:12px}
        .appointment-details :global(svg){color:#a0846e}
        .appointment-details a:hover{color:#765247}
        .message-guest-action{display:flex;align-items:center;gap:6px;padding:5px 0;border:0;background:transparent;color:#765247;font-size:12px;cursor:pointer}
        .message-guest-action:hover{text-decoration:underline;text-underline-offset:2px}
        .appointment-extra{display:flex;align-items:flex-start;gap:18px;margin:12px 0 0 45px;color:var(--muted);font-size:12px;line-height:1.5}
        .appointment-extra span{display:grid;gap:4px}
        .appointment-extra b{color:var(--muted);font-size:11px;letter-spacing:.1em}
        .appointment-extra small{margin-left:auto;color:var(--muted);text-align:right}
        .messaging-panel{min-height:530px;display:grid;grid-template-columns:280px minmax(0,1fr);overflow:hidden}
        .guest-list-panel{min-width:0;border-right:1px solid #eee9e2;background:#fdfcf9}
        .guest-list-heading{padding:18px 17px 11px}
        .guest-list-heading h2{margin:0;color:#39332e;font-size:13px;font-weight:600}
        .guest-list-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
        .guest-search{display:flex;align-items:center;gap:8px;margin:0 12px 10px;padding:0 9px;border:1px solid #ece7e0;background:#fff;color:var(--muted)}
        .guest-search input{width:100%;height:34px;border:0;outline:0;background:transparent;color:#39332e;font-size:12px}
        .guest-list{max-height:430px;overflow:auto}
        .guest-list-item{display:flex;align-items:center;gap:10px;width:100%;padding:12px;border:0;border-top:1px solid #f1ede7;background:transparent;text-align:left;cursor:pointer}
        .guest-list-item:hover,.guest-list-item.selected{background:#f4efe8}
        .guest-list-item.selected{box-shadow:inset 2px 0 #9c6a5a}
        .guest-list-item .guest-avatar{width:32px;height:32px}
        .guest-preview{min-width:0;flex:1;display:grid;gap:5px}
        .guest-preview strong{overflow:hidden;color:#514a43;font-size:13px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
        .guest-preview small{overflow:hidden;color:var(--muted);font-size:11px;text-overflow:ellipsis;white-space:nowrap}
        .guest-status{flex:0 0 auto;width:7px;height:7px;border-radius:50%;background:#c9a25b}
        .guest-status.status-confirmed{background:#7d9b73}.guest-status.status-completed{background:#87949a}.guest-status.status-cancelled{background:#b97b68}
        .guest-list-empty{padding:20px 14px;color:var(--muted);font-size:12px;line-height:1.6}
        .message-workspace{min-width:0;display:flex;flex-direction:column;padding:0 20px 18px}
        .message-customer-header{display:flex;align-items:center;gap:11px;padding:17px 0;border-bottom:1px solid #f0ece7}
        .message-customer-header h2{margin:0;color:#39332e;font-size:12px;font-weight:600}
        .message-customer-header p{margin:5px 0 0;color:var(--muted);font-size:12px}
        .message-customer-header .status-tag{margin-left:auto}
        .message-context{display:flex;flex-wrap:wrap;gap:9px 18px;padding:12px 0;color:var(--muted);font-size:12px}
        .message-context span:first-child{display:flex;align-items:center;gap:6px}
        .message-context :global(svg){color:#a0846e}
        .message-placeholder{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:170px;padding:25px;text-align:center}
        .message-symbol{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#f5eee7;color:var(--muted)}
        .message-placeholder strong{margin-top:13px;color:#544b43;font-family:Georgia,"Times New Roman",serif;font-size:17px;font-weight:400}
        .message-placeholder p{max-width:330px;margin:8px 0 0;color:var(--muted);font-size:13px;line-height:1.7}
        .message-compose{padding:14px;border:1px solid #ece6de;background:#fdfcf9}
        .message-compose>label{display:block;margin-bottom:8px;color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.13em}
        .message-compose textarea{display:block;width:100%;resize:vertical;min-height:85px;padding:11px;border:1px solid #eee9e2;background:#fff;color:#514a43;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;outline:none}
        .message-compose textarea:focus{border-color:#b7967d}
        .message-compose textarea::placeholder{color:var(--muted)}
        .message-compose-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:11px}
        .message-compose-footer>span{color:var(--muted);font-size:11px;line-height:1.5}
        .message-send{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:0 11px;border:1px solid #65473c;background:#65473c;color:#fff;font-size:12px;font-weight:600;white-space:nowrap;cursor:pointer}
        .message-send:hover{background:#51382f}
        .message-send:disabled{opacity:.55;cursor:not-allowed}
        .admin-thread{flex:1;display:flex;flex-direction:column;gap:10px;max-height:380px;min-height:160px;overflow:auto;padding:13px 3px}
        .thread-message{align-self:flex-start;max-width:78%;padding:10px 13px;border-radius:3px 12px 12px 12px;background:#f3eee7;color:#39332e}
        .thread-message.mine{align-self:flex-end;border-radius:12px 3px 12px 12px;background:#765247;color:#fff}
        .thread-message>span{font-size:12px;font-weight:700}
        .thread-message p{margin:4px 0;font-size:14px;line-height:1.5;overflow-wrap:anywhere}
        .thread-message time{display:block;color:var(--muted);font-size:11px}
        .thread-message.mine time{color:#eaded6}
        .calendar-panel{padding:21px}
        .calendar-month-heading{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:19px}
        .calendar-month-heading h2{margin:0;color:#39332e;font-family:Georgia,"Times New Roman",serif;font-size:25px;font-weight:400}
        .calendar-month-heading p{margin:6px 0 0;color:var(--muted);font-size:12px}
        .calendar-month-heading>div:last-child{display:flex;gap:7px}
        .calendar-month-heading button{display:grid;place-items:center;width:34px;height:34px;border:1px solid #e9e4dc;background:#fff;color:#6b6259;cursor:pointer}
        .calendar-month-heading button:hover{border-color:#b7967d;color:#765247}
        .calendar-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(220px,.8fr);gap:20px}
        .calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid #eee9e2;border-left:1px solid #eee9e2}
        .calendar-weekday{display:grid;place-items:center;min-height:31px;border-right:1px solid #eee9e2;border-bottom:1px solid #eee9e2;color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
        .calendar-day{position:relative;display:flex;align-items:flex-start;justify-content:space-between;min-height:66px;padding:9px;border:0;border-right:1px solid #eee9e2;border-bottom:1px solid #eee9e2;background:#fff;color:#514a43;text-align:left;font-size:13px;cursor:pointer}
        .calendar-day:hover,.calendar-day.chosen{background:#f8f3ec}
        .calendar-day.chosen{box-shadow:inset 0 0 0 1px #b7967d}
        .calendar-day.outside{color:#c0b9b0;background:#fdfcf9}
        .calendar-day i{display:grid;place-items:center;width:17px;height:17px;border-radius:50%;background:#765247;color:#fff;font-size:11px;font-style:normal}
        .calendar-agenda{min-width:0;padding:16px;background:#fcfaf6}
        .calendar-agenda h3{margin:9px 0 14px;color:#403932;font-family:Georgia,"Times New Roman",serif;font-size:20px;font-weight:400}
        .calendar-agenda article{display:flex;gap:12px;padding:12px 0;border-top:1px solid #eee8df}
        .calendar-agenda article time{color:#765247;font-size:13px;font-weight:700}
        .calendar-agenda article>div{display:grid;gap:4px}
        .calendar-agenda article strong{color:#514a43;font-size:13px;font-weight:600}
        .calendar-agenda article span,.calendar-agenda article small{color:var(--muted);font-size:11px}
        .calendar-agenda article small{text-transform:capitalize}
        .agenda-empty{color:var(--muted);font-size:12px;line-height:1.6}
        .customers-panel{padding:0 20px 20px}
        .customer-record{border-bottom:1px solid #f0ece7}
        .customer-record-summary{display:flex;align-items:center;gap:11px;width:100%;padding:13px 0;border:0;background:transparent;text-align:left;cursor:pointer}
        .customer-record-summary .guest-cell{min-width:0;flex:1}
        .record-count{color:var(--muted);font-size:12px;white-space:nowrap}
        .customer-record-summary :global(svg){color:#9a8f83;transition:transform .2s}
        .customer-record-summary :global(svg.turned){transform:rotate(90deg)}
        .customer-history{display:grid;gap:0;padding:0 0 12px 44px}
        .customer-history>div{display:grid;grid-template-columns:1.2fr 1.4fr auto;align-items:center;gap:9px;padding:8px 0;border-top:1px solid #f4f1ed;color:#777067;font-size:12px}
        .customer-history>div strong{color:#514a43;font-size:12px;font-weight:500}
        .customer-history>button{display:flex;align-items:center;gap:7px;justify-self:start;margin-top:8px;padding:7px 0;border:0;background:transparent;color:#765247;font-size:12px;cursor:pointer}
        .team-panel{max-width:760px;padding:25px}
        .team-intro{display:flex;align-items:flex-start;gap:13px}
        .team-icon{display:grid;place-items:center;flex:0 0 auto;width:38px;height:38px;border-radius:50%;background:#f3ece3;color:#765247}
        .team-intro h2{margin:2px 0 7px;font-size:15px;font-weight:600}
        .team-intro p{max-width:520px;margin:0;color:var(--muted);font-size:13px;line-height:1.7}
        .team-form{display:grid;grid-template-columns:1fr 1fr;gap:15px;margin-top:24px}
        .team-form label{display:grid;gap:7px;color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.1em}
        .team-form input,.team-form select{height:39px;padding:0 10px;border:1px solid #e6e1d9;background:#fff;color:#514a43;font-size:13px;outline:none}
        .team-form label:nth-child(3){grid-column:1}
        .team-form .primary-action{align-self:end;justify-self:start;min-height:39px}
        .empty-state{display:flex;flex-direction:column;align-items:center;gap:9px;padding:48px 20px;color:var(--muted);text-align:center}
        .empty-state :global(svg){color:#b19884}
        .empty-state strong{color:#655e56;font-size:13px;font-weight:600}
        .empty-state span{font-size:13px}
        .sync-status{display:flex;align-items:center;justify-content:flex-end;gap:7px;margin-top:12px;color:var(--muted);font-size:12px}
        :global(.spinning){animation:spin 1s linear infinite}
        @keyframes spin{to{transform:rotate(360deg)}}
        .admin-alert,.admin-notice{padding:11px 13px;font-size:13px;line-height:1.6;margin:0 0 15px}
        .admin-alert{background:#fff0eb;color:#853d2d}
        .admin-notice{background:#edf3e9;color:#41603c}
        .admin-loading{margin-top:20px;color:var(--muted);font-size:13px}
        .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
        @media(max-width:1050px){.admin-layout{grid-template-columns:210px minmax(0,1fr)}.metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.dashboard-grid{grid-template-columns:minmax(0,1.4fr) minmax(210px,.8fr)}.workspace-header{padding-right:3vw;padding-left:3vw}.workspace-content{padding-right:3vw;padding-left:3vw}}
        @media(max-width:760px){.today-label{display:none}.login-screen{grid-template-columns:1fr}.login-aside{min-height:180px;padding:28px 25px}.login-aside-bottom{position:static;margin-top:20px;font-size:11px}.login-content{padding:36px 24px}.login-card h1{font-size:42px}.admin-layout{display:block}.admin-sidebar{position:relative;top:auto;height:auto;padding:13px 18px}.sidebar-brand,.sidebar-label,.sidebar-bottom{display:none}.admin-nav{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.nav-item{position:relative;flex-direction:column;justify-content:center;gap:5px;padding:9px 4px;font-size:12px}.nav-item .nav-count{position:absolute;top:3px;right:14px}.nav-count{margin-left:0}.workspace-header{position:relative;height:57px;padding:0 18px}.mobile-brand{display:flex;align-items:center;gap:8px;font-family:Georgia,"Times New Roman",serif;font-size:13px}.mobile-brand .brand-mark{color:var(--rose-dark)}.breadcrumb{display:none}.header-controls{gap:8px}.today-label{font-size:12px}.mobile-signout{display:grid}.workspace-content{padding:28px 18px 40px}.welcome-row h1{font-size:36px}.primary-action{padding:10px;font-size:12px}.dashboard-grid{grid-template-columns:1fr}.trend-panel,.attention-panel{min-height:auto}.attention-panel{padding:18px}.appointment-toolbar{align-items:flex-start;flex-direction:column}.appointment-filters{width:100%}.search-field{flex:1;width:auto}.appointment-extra{flex-wrap:wrap}.appointment-extra small{width:100%;margin-left:0;text-align:left}.messaging-panel{grid-template-columns:1fr}.guest-list-panel{border-right:0;border-bottom:1px solid #eee9e2}.guest-list{max-height:235px}.message-workspace{min-height:370px;padding:0 15px 15px}.calendar-layout{grid-template-columns:1fr}.calendar-agenda{min-height:130px}.calendar-day{min-height:55px}.team-panel{padding:18px}}
        @media(max-width:520px){.login-aside{min-height:155px}.login-aside-caption{font-size:16px}.workspace-content{padding:23px 13px 32px}.welcome-row{align-items:flex-start;flex-direction:column}.welcome-row h1{font-size:33px}.metric-grid{gap:8px}.metric-card{min-height:115px;padding:13px}.metric-heading{font-size:12px}.metric-icon{width:27px;height:27px}.metric-card>strong{font-size:27px}.metric-card>small{font-size:11px}.dashboard-grid{gap:9px;margin-top:9px}.trend-panel{padding:16px 13px}.recent-panel{margin-top:9px}.recent-heading{align-items:flex-start;padding:15px 13px}.reservation-table th,.reservation-table td{padding:11px 10px}.reservation-table th:nth-child(2),.reservation-table td:nth-child(2){display:none}.appointments-panel,.customers-panel{padding:0 12px 13px}.appointment-filters{flex-direction:column}.search-field{flex:auto;width:100%}.filter-select select{width:100%}.appointment-main{align-items:flex-start;gap:9px}.appointment-main>.guest-avatar{width:30px;height:30px}.appointment-identity{padding-top:2px}.appointment-identity h3{font-size:13px}.status-control select{min-width:105px;padding:0 5px;font-size:12px}.status-control>span{font-size:11px}.appointment-details{margin-left:0;gap:10px 14px}.appointment-extra{margin-left:0;gap:12px}.today-label{max-width:110px;text-align:right;line-height:1.35}.reservation-table .guest-avatar,.reservation-table th:last-child,.reservation-table td:last-child{display:none}.reservation-table td{white-space:normal}.message-workspace{padding-right:11px;padding-left:11px}.message-compose{padding:10px}.message-compose-footer{align-items:flex-start;flex-direction:column}.message-send{align-self:flex-end}.calendar-panel{padding:13px}.calendar-day{min-height:44px;padding:6px;font-size:12px}.calendar-day i{width:14px;height:14px;font-size:11px}.calendar-month-heading h2{font-size:21px}.customer-history{padding-left:0}.customer-history>div{grid-template-columns:1fr auto}.customer-history>div>span:first-child{grid-column:1/-1}.team-panel{padding:14px}.team-form{grid-template-columns:1fr}.team-form label:nth-child(3){grid-column:auto}.team-form .primary-action{justify-self:stretch}.message-compose-footer>span{max-width:250px}}
      `}</style>
    </section>
  );
}
