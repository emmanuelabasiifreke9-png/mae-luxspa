"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Check, Clock3, LogOut, MessageCircle, Send, Sparkles } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { BRAND_NAME } from "@/lib/brand";
import { getNextBookingPath } from "@/lib/navigation";
import { getSupabaseClient } from "@/lib/supabase";

type ReservationStatus = "pending" | "confirmed" | "completed" | "cancelled";
type Reservation = {
  id: string;
  customer_id: string;
  created_at: string;
  name: string;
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
type Profile = { full_name: string; email: string; phone: string };

function formatAppointment(date: string, time: string) {
  return new Date(`${date}T${time}`).toLocaleString(undefined, {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [activeReservationId, setActiveReservationId] = useState("");
  const [messages, setMessages] = useState<ReservationMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [checking, setChecking] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bookingPath, setBookingPath] = useState("/booking");

  const activeReservation =
    reservations.find((reservation) => reservation.id === activeReservationId) ?? reservations[0];

  // Someone sent here from the booking page goes back to it, with their chosen service, once signed in.
  useEffect(() => {
    const next = getNextBookingPath();
    if (!next) return;
    setBookingPath(next);
    if (user) router.replace(next);
  }, [router, user]);

  const loadAccount = useCallback(async (userId: string) => {
    const client = getSupabaseClient();
    const [{ data: profileData, error: profileError }, { data: bookingData, error: bookingError }] =
      await Promise.all([
        client.from("profiles").select("full_name,email,phone").eq("id", userId).single(),
        client.from("reservations").select("*").eq("customer_id", userId).order("created_at", { ascending: false }),
      ]);

    if (profileError) throw new Error(profileError.message);
    if (bookingError) throw new Error(bookingError.message);
    setProfile(profileData as Profile);
    const customerBookings = (bookingData ?? []) as Reservation[];
    setReservations(customerBookings);
    setActiveReservationId((current) =>
      customerBookings.some((reservation) => reservation.id === current)
        ? current
        : customerBookings[0]?.id ?? "",
    );
  }, []);

  useEffect(() => {
    let active = true;
    let client: ReturnType<typeof getSupabaseClient>;
    try {
      client = getSupabaseClient();
    } catch (clientError) {
      setError(clientError instanceof Error ? clientError.message : "Could not connect to your account.");
      setChecking(false);
      return () => { active = false; };
    }
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });

    async function checkSession() {
      try {
        const { data, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw new Error(sessionError.message);
        if (!active) return;
        if (data.session) {
          const { data: userData, error: userError } = await client.auth.getUser();
          if (userError) throw new Error(userError.message);
          if (active) setUser(userData.user);
        }
      } catch (sessionError) {
        if (active) setError(sessionError instanceof Error ? sessionError.message : "Could not check your account.");
      } finally {
        if (active) setChecking(false);
      }
    }

    void checkSession();
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setReservations([]);
      setMessages([]);
      setActiveReservationId("");
      return;
    }

    let active = true;
    setError("");
    loadAccount(user.id).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Could not load your account.");
    });

    const client = getSupabaseClient();
    const channel = client
      .channel(`customer-reservations-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reservations", filter: `customer_id=eq.${user.id}` },
        () => { void loadAccount(user.id).catch((loadError: unknown) => {
          if (active) setError(loadError instanceof Error ? loadError.message : "Could not refresh your bookings.");
        }); },
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [loadAccount, user]);

  useEffect(() => {
    if (!user || !activeReservation) {
      setMessages([]);
      return;
    }

    let active = true;
    const client = getSupabaseClient();
    const currentUserId = user.id;

    async function loadMessages() {
      const { data, error: queryError } = await client
        .from("reservation_messages")
        .select("*")
        .eq("reservation_id", activeReservation.id)
        .order("created_at", { ascending: true });

      if (queryError) throw new Error(queryError.message);
      if (!active) return;
      const thread = (data ?? []) as ReservationMessage[];
      setMessages(thread);
      const unreadIds = thread
        .filter((message) => message.sender_id !== currentUserId && !message.read_at)
        .map((message) => message.id);
      if (unreadIds.length) {
        const { error: readError } = await client
          .from("reservation_messages")
          .update({ read_at: new Date().toISOString() })
          .in("id", unreadIds);
        if (readError && active) setError(readError.message);
      }
    }

    void loadMessages().catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Could not load messages.");
    });

    const channel = client
      .channel(`customer-messages-${activeReservation.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "reservation_messages",
          filter: `reservation_id=eq.${activeReservation.id}`,
        },
        (payload) => {
          const message = payload.new as ReservationMessage;
          setMessages((current) =>
            current.some((item) => item.id === message.id) ? current : [...current, message],
          );
        },
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [activeReservation, user]);

  const outstandingBookings = useMemo(
    () => reservations.filter((reservation) => ["pending", "confirmed"].includes(reservation.status)),
    [reservations],
  );

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      const client = getSupabaseClient();
      if (mode === "signup") {
        const next = getNextBookingPath();
        const { data, error: signupError } = await client.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim(), phone: phone.trim() },
            emailRedirectTo: `${window.location.origin}/account${next ? `?next=${encodeURIComponent(next)}` : ""}`,
          },
        });
        if (signupError) throw new Error(signupError.message);
        if (data.session) {
          setUser(data.user);
          setNotice("Your account is ready. You can now book and message the spa team.");
        } else {
          setNotice("Check your email to confirm your account, then sign in to continue.");
          setMode("signin");
        }
      } else {
        const { data, error: signinError } = await client.auth.signInWithPassword({ email, password });
        if (signinError) throw new Error(signinError.message);
        setUser(data.user);
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not complete sign in.");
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

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !activeReservation || !draft.trim()) return;
    setIsSending(true);
    setError("");

    try {
      const { data, error: sendError } = await getSupabaseClient()
        .from("reservation_messages")
        .insert({ reservation_id: activeReservation.id, body: draft.trim() })
        .select()
        .single();
      if (sendError) throw new Error(sendError.message);
      // Show it straight away; live updates may be offline or deliver it a second time.
      const sent = data as ReservationMessage;
      setMessages((current) => current.some((message) => message.id === sent.id) ? current : [...current, sent]);
      setDraft("");
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send your message.");
    } finally {
      setIsSending(false);
    }
  }

  async function cancelReservation() {
    if (!activeReservation) return;
    setIsCancelling(true);
    setError("");
    setNotice("");

    try {
      const { error: cancelError } = await getSupabaseClient().rpc("cancel_my_reservation", {
        reservation_id: activeReservation.id,
      });
      if (cancelError) throw new Error(cancelError.message);
      setNotice("Your reservation was cancelled.");
      await loadAccount(activeReservation.customer_id);
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Could not cancel this reservation.");
    } finally {
      setIsCancelling(false);
    }
  }

  async function signOut() {
    const { error: signoutError } = await getSupabaseClient().auth.signOut();
    if (signoutError) {
      setError(signoutError.message);
      return;
    }
    setUser(null);
    setNotice("");
  }

  return (
    <section className="account-page section-pad">
      {!user ? (
        <div className="account-auth">
          <div className="account-auth-intro">
            <span className="eyebrow">YOUR LITTLE CORNER</span>
            <h1 className="serif">{mode === "signin" ? <>Welcome<br /><em>back.</em></> : <>Make space<br /><em>for you.</em></>}</h1>
            <p className="body-copy">Manage your reservations and keep in touch with our spa team, all in one calm place.</p>
            <div className="account-promise"><Sparkles size={17} /><span>Thoughtful care, from the first hello.</span></div>
          </div>
          <div className="account-auth-card">
            <span className="eyebrow">{mode === "signin" ? "CUSTOMER SIGN IN" : "CREATE YOUR ACCOUNT"}</span>
            <h2 className="serif">{mode === "signin" ? "Your spa, your space." : "A moment, made yours."}</h2>
            <p>{mode === "signin" ? "Sign in to see your upcoming visits and messages." : "Create an account to book and stay in touch."}</p>
            {error && <div className="account-alert" role="alert">{error}</div>}
            {notice && <div className="account-notice" role="status">{notice}</div>}
            {checking ? <p className="account-checking">Checking your session…</p> : (
              <form onSubmit={submitAuth}>
                {mode === "signup" && <>
                  <label>Your name<input autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>
                  <label>Phone number<input autoComplete="tel" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
                </>}
                <label>Email address<input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                <label>Password<input autoComplete={mode === "signin" ? "current-password" : "new-password"} type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
                <button className="account-submit" type="submit">{mode === "signin" ? "Sign in" : "Create account"} <ArrowRight size={15} /></button>
              </form>
            )}
            {mode === "signin" && !checking && <button className="auth-switch" type="button" onClick={() => void sendPasswordReset()}>Forgot your password?</button>}
            <button className="auth-switch" onClick={() => { setError(""); setNotice(""); setMode(mode === "signin" ? "signup" : "signin"); }}>
              {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
            </button>
            <Link className="back-booking" href={bookingPath}>← Back to reservations</Link>
          </div>
        </div>
      ) : (
        <div className="account-dashboard">
          <header className="account-header">
            <div><span className="eyebrow">{BRAND_NAME.toUpperCase()} · YOUR ACCOUNT</span><h1 className="serif">Hello, {profile?.full_name.split(" ")[0] || user.email?.split("@")[0]}.</h1><p>Your reservations and private messages, together.</p></div>
            <div className="account-header-actions"><Link href="/booking" className="new-booking"><CalendarDays size={15} /> Book a visit</Link><button className="signout-button" onClick={() => void signOut()}><LogOut size={15} /> Sign out</button></div>
          </header>
          {error && <div className="account-alert" role="alert">{error}</div>}
          {notice && <div className="account-notice" role="status">{notice}</div>}
          <div className="account-summary">
            <article><span>ALL RESERVATIONS</span><strong>{reservations.length}</strong></article>
            <article><span>UPCOMING VISITS</span><strong>{outstandingBookings.length}</strong></article>
            <article><span>ACCOUNT EMAIL</span><strong className="account-email">{profile?.email || user.email}</strong></article>
          </div>
          <div className="account-content-grid">
            <section className="account-bookings">
              <div className="account-section-heading"><div><h2>Your reservations</h2><p>Choose a visit to view its private conversation.</p></div></div>
              {reservations.length ? reservations.map((reservation) => (
                <button className={`customer-booking-card${activeReservation?.id === reservation.id ? " selected" : ""}`} key={reservation.id} onClick={() => setActiveReservationId(reservation.id)}>
                  <span className="booking-icon"><CalendarDays size={17} /></span>
                  <span className="customer-booking-info"><strong>{reservation.service}</strong><small>{formatAppointment(reservation.preferred_date, reservation.preferred_time)}</small><small>{reservation.location}</small></span>
                  <span className={`customer-status customer-status-${reservation.status}`}>{reservation.status}</span>
                </button>
              )) : <div className="account-empty"><CalendarDays size={21} /><strong>Your next moment is waiting.</strong><span>You haven’t requested an appointment yet.</span><Link href="/booking">Explore available experiences <ArrowRight size={13} /></Link></div>}
            </section>
            <section className="account-messages">
              <div className="account-section-heading"><div><h2>Private messages</h2><p>Talk directly with the {BRAND_NAME} team.</p></div><MessageCircle size={18} /></div>
              {activeReservation ? (
                <>
                  <div className="thread-booking-label"><span>ABOUT</span><strong>{activeReservation.service}</strong><small>{formatAppointment(activeReservation.preferred_date, activeReservation.preferred_time)}</small></div>
                  <div className="message-thread" aria-live="polite">
                    {messages.length ? messages.map((message) => (
                      <article key={message.id} className={`thread-message${message.sender_id === user.id ? " mine" : ""}`}>
                        <span>{message.sender_id === user.id ? "You" : message.sender_name}</span>
                        <p>{message.body}</p>
                        <time>{new Date(message.created_at).toLocaleString()}</time>
                      </article>
                    )) : <div className="thread-empty"><Clock3 size={18} /><span>No messages yet. Send a note to start the conversation.</span></div>}
                  </div>
                  <form className="reply-form" onSubmit={sendMessage}>
                    <label className="sr-only" htmlFor="customer-reply">Write a reply</label>
                    <textarea id="customer-reply" rows={3} maxLength={4000} placeholder="Write a private message…" value={draft} onChange={(event) => setDraft(event.target.value)} required />
                    <div><span>Only you and the spa team can see this conversation.</span><button type="submit" disabled={!draft.trim() || isSending}>{isSending ? "Sending…" : "Send message"} <Send size={13} /></button></div>
                  </form>
                  {activeReservation.status === "pending" || activeReservation.status === "confirmed" ? (
                    <button className="cancel-booking" onClick={() => void cancelReservation()} disabled={isCancelling}>{isCancelling ? "Cancelling…" : "Cancel this reservation"}</button>
                  ) : null}
                </>
              ) : (
                <div className="thread-empty no-thread"><MessageCircle size={20} /><span>Your private conversations will appear here after you make a reservation.</span></div>
              )}
            </section>
          </div>
        </div>
      )}
      <style jsx>{`
        .account-page{min-height:75vh;background:#f7f2e9;padding-top:68px;padding-bottom:90px}
        .account-auth{display:grid;grid-template-columns:1fr minmax(340px,.8fr);gap:10%;align-items:center;width:min(990px,100%);margin:0 auto}
        .account-auth-intro h1{margin:18px 0;font-size:clamp(58px,8vw,88px);font-weight:400;line-height:.98;letter-spacing:-.05em}
        .account-auth-intro h1 em{color:var(--rose);font-weight:400}
        .account-auth-intro>.body-copy{max-width:380px;font-size:14px}
        .account-promise{display:flex;align-items:center;gap:11px;margin-top:30px;color:var(--rose-dark);font-size:13px}
        .account-auth-card{padding:36px 36px 32px;background:var(--paper);box-shadow:0 14px 55px #4435260a}
        .account-auth-card h2{margin:12px 0 7px;font-size:29px;font-weight:400}
        .account-auth-card>p{margin:0;color:var(--muted);font-size:13px;line-height:1.6}
        .account-auth-card form{display:grid;gap:15px;margin-top:24px}
        .account-auth-card label{display:grid;gap:7px;color:#625b53;font-size:12px;font-weight:700;letter-spacing:.07em}
        .account-auth-card input{height:42px;padding:0 11px;border:1px solid var(--line);background:#fffefa;color:var(--ink);font-size:13px;outline:none}
        .account-auth-card input:focus{border-color:var(--rose)}
        .account-submit{display:flex;align-items:center;justify-content:center;gap:10px;height:45px;margin-top:4px;border:0;background:var(--rose-dark);color:#fff;font-size:13px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;cursor:pointer}
        .auth-switch,:global(.back-booking){display:block;width:100%;margin-top:17px;border:0;background:none;color:var(--rose-dark);font-size:13px;text-align:center;cursor:pointer}
        :global(.back-booking){margin-top:20px;color:var(--muted)}
        .account-dashboard{width:min(1120px,100%);margin:0 auto}
        .account-header{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin-bottom:25px}
        .account-header h1{margin:10px 0 7px;font-size:clamp(40px,6vw,58px);font-weight:400;letter-spacing:-.04em}
        .account-header p{margin:0;color:var(--muted);font-size:12px}
        .account-header-actions{display:flex;gap:9px}
        :global(.new-booking),.signout-button{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 13px;border:1px solid var(--rose-dark);background:var(--rose-dark);color:#fff;font-size:12px;letter-spacing:.05em}
        .signout-button{background:transparent;color:var(--rose-dark);cursor:pointer}
        .account-summary{display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:16px;border:1px solid var(--line);background:var(--paper)}
        .account-summary article{display:grid;gap:7px;padding:14px 18px;border-right:1px solid var(--line)}
        .account-summary article:last-child{border:0}
        .account-summary article>span{color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.1em}
        .account-summary strong{font-family:Georgia,"Times New Roman",serif;font-size:23px;font-weight:400}
        .account-summary .account-email{overflow:hidden;font-family:Arial,Helvetica,sans-serif;font-size:13px;text-overflow:ellipsis}
        .account-content-grid{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:16px;align-items:start}
        .account-bookings,.account-messages{min-width:0;padding:19px;border:1px solid var(--line);background:var(--paper)}
        .account-section-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
        .account-section-heading h2{margin:0;font-size:15px;font-weight:500}
        .account-section-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
        .account-section-heading :global(svg){color:var(--rose-dark)}
        .customer-booking-card{display:flex;align-items:center;gap:11px;width:100%;margin-top:8px;padding:12px;border:1px solid #eee8df;background:#fffefa;color:var(--ink);text-align:left;cursor:pointer}
        .customer-booking-card.selected{border-color:#b99079;background:#fcf8f2}
        .booking-icon{display:grid;place-items:center;flex:0 0 auto;width:32px;height:32px;background:#f4eee6;color:#805b49}
        .customer-booking-info{min-width:0;flex:1;display:grid;gap:5px}
        .customer-booking-info strong{overflow:hidden;font-size:13px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
        .customer-booking-info small{color:var(--muted);font-size:11px;line-height:1.4}
        .customer-status{padding:4px 6px;border-radius:20px;background:#f6eee0;color:#8a6c38;font-size:11px;text-transform:capitalize}
        .customer-status-confirmed{background:#edf3eb;color:#54724c}.customer-status-completed{background:#eef0f1;color:#5e6a71}.customer-status-cancelled{background:#f7eae6;color:#985d4d}
        .account-empty,.thread-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:28px 14px;color:var(--muted);text-align:center}
        .account-empty strong{color:#5e554d;font-family:Georgia,"Times New Roman",serif;font-size:16px;font-weight:400}
        .account-empty>span,.thread-empty>span{font-size:12px;line-height:1.6}
        .account-empty>:global(a){display:flex;align-items:center;gap:7px;margin-top:5px;color:var(--rose-dark);font-size:12px}
        .thread-booking-label{display:flex;align-items:center;gap:8px;padding:10px;background:#f8f4ed;color:#6b6259}
        .thread-booking-label>span{color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.1em}
        .thread-booking-label>strong{font-size:12px;font-weight:600}
        .thread-booking-label>small{margin-left:auto;color:var(--muted);font-size:11px}
        .message-thread{display:flex;flex-direction:column;gap:10px;max-height:290px;min-height:115px;overflow:auto;padding:13px 3px}
        .thread-message{align-self:flex-start;max-width:86%;padding:10px 12px;background:#f3eee7}
        .thread-message.mine{align-self:flex-end;background:#765247;color:#fff}
        .thread-message>span{font-size:11px;font-weight:700}
        .thread-message p{margin:5px 0;font-size:13px;line-height:1.6;overflow-wrap:anywhere}
        .thread-message time{display:block;color:var(--muted);font-size:11px}
        .thread-message.mine time{color:#e4d7ce}
        .thread-empty{min-height:115px;justify-content:center;padding:15px}
        .reply-form{padding-top:10px;border-top:1px solid #eee8df}
        .reply-form textarea{display:block;width:100%;resize:vertical;min-height:58px;padding:10px;border:1px solid #e8e1d7;background:#fffefa;color:var(--ink);font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;outline:none}
        .reply-form textarea:focus{border-color:#b99079}
        .reply-form>div{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px}
        .reply-form>div>span{color:var(--muted);font-size:11px}
        .reply-form button{display:flex;align-items:center;gap:7px;padding:9px 11px;border:0;background:var(--rose-dark);color:white;font-size:12px;cursor:pointer}
        .reply-form button:disabled{opacity:.55;cursor:not-allowed}
        .cancel-booking{display:block;margin:10px 0 0 auto;padding:5px 0;border:0;background:none;color:#985d4d;font-size:11px;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
        .cancel-booking:disabled{opacity:.6;cursor:wait}
        .account-alert,.account-notice{margin:0 0 14px;padding:11px 13px;font-size:13px;line-height:1.6}
        .account-alert{background:#fff0eb;color:#853d2d}.account-notice{background:#edf3e9;color:#41603c}
        .account-checking{margin-top:20px;color:var(--muted);font-size:13px}
        .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
        @media(max-width:800px){.account-auth{grid-template-columns:1fr;gap:30px;max-width:520px}.account-auth-intro h1{font-size:64px}.account-content-grid{grid-template-columns:1fr}}
        @media(max-width:560px){.account-page{padding:45px 19px 65px}.account-auth-card{padding:28px 22px}.account-header{align-items:flex-start;flex-direction:column}.account-header h1{font-size:42px}.account-summary article{padding:12px 10px}.account-summary article>span{font-size:11px}.account-summary strong{font-size:19px}.account-summary .account-email{font-size:12px}.account-bookings,.account-messages{padding:14px}.account-header-actions{width:100%}:global(.new-booking),.signout-button{flex:1;justify-content:center}.thread-booking-label{flex-wrap:wrap}.thread-booking-label>small{width:100%;margin-left:0}}
      `}</style>
    </section>
  );
}
