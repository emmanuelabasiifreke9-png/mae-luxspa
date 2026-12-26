"use client";

import { type FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CalendarCheck2, Clock3, ShieldCheck } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { serviceOptions } from "@/lib/services";
import { BRAND_NAME } from "@/lib/brand";

export default function BookingPage() {
  return <Suspense fallback={<div className="loading">Preparing your reservation…</div>}><BookingForm /></Suspense>;
}

function BookingForm() {
  const searchParams = useSearchParams();
  const requestedService = searchParams.get("service") || "";
  const [customer, setCustomer] = useState<{ id: string; name: string; email: string; phone: string } | null>(null);
  const [checkingCustomer, setCheckingCustomer] = useState(true);
  const [requestSaved, setRequestSaved] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkCustomer() {
      try {
        const client = getSupabaseClient();
        const { data, error: authError } = await client.auth.getUser();
        if (authError) throw new Error(authError.message);
        if (!data.user) return;

        const { data: profile, error: profileError } = await client
          .from("profiles")
          .select("full_name,phone")
          .eq("id", data.user.id)
          .single();
        if (profileError) throw new Error(profileError.message);
        if (active) {
          setCustomer({
            id: data.user.id,
            name: profile.full_name || String(data.user.user_metadata.full_name || ""),
            email: data.user.email || "",
            phone: profile.phone || String(data.user.user_metadata.phone || ""),
          });
        }
      } catch (customerError) {
        if (active) setError(customerError instanceof Error ? customerError.message : "Could not verify your account.");
      } finally {
        if (active) setCheckingCustomer(false);
      }
    }

    void checkCustomer();
    return () => { active = false; };
  }, []);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!customer) {
      setError("Sign in to your customer account before requesting an appointment.");
      return;
    }
    const form = event.currentTarget;
    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) || "").trim();
    const notes = value("notes");
    const reservation = {
      name: value("name"),
      email: value("email"),
      phone: value("phone"),
      service: value("service"),
      preferred_date: value("date"),
      preferred_time: value("time"),
      location: value("location"),
      notes: notes || null,
    };
    setError("");
    setIsSaving(true);

    try {
      const { error: profileError } = await getSupabaseClient()
        .from("profiles")
        .update({ full_name: reservation.name, phone: reservation.phone })
        .eq("id", customer.id);
      if (profileError) throw new Error(profileError.message);

      const { error: saveError } = await getSupabaseClient()
        .from("reservations")
        .insert({ ...reservation, customer_id: customer.id });

      if (saveError) throw new Error(saveError.message);

      setCustomer({ ...customer, name: reservation.name, phone: reservation.phone });
      setRequestSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your request could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="booking-page section-pad">
      <div className="wrap booking-layout">
        <div className="booking-intro"><span className="eyebrow">A MOMENT THAT’S YOURS</span><h1 className="serif">Let’s make<br /><em>space for you.</em></h1><p className="body-copy">Tell us a little about the experience you’re looking for. Our team will confirm your preferred time with you personally.</p>
          <div className="booking-promise"><div><Clock3 size={17} /><span><strong>Here around the clock</strong><small>Open 24 hours, 7 days a week</small></span></div><div><ShieldCheck size={17} /><span><strong>Thoughtful, personal care</strong><small>We’ll be in touch to confirm</small></span></div></div>
          <p className="walk-in-note">Prefer to decide in person? <strong>Walk-ins are always welcome.</strong></p>
        </div>
        <div className="booking-card"><span className="eyebrow">YOUR RESERVATION</span><h2 className="serif">Request an appointment</h2><p className="form-note">All fields marked <b>*</b> are required.</p>
          {checkingCustomer ? <p className="form-note">Checking your customer account…</p> : !customer ? (
            <div className="account-required"><CalendarCheck2 size={22} /><h3 className="serif">A little space, just for you.</h3><p>Sign in or create a customer account to request an appointment and keep your booking details together.</p><Link className="pill-button" href={`/account?next=${encodeURIComponent(requestedService ? `/booking?service=${encodeURIComponent(requestedService)}` : "/booking")}`}>Sign in to continue <ArrowRight size={14} /></Link></div>
          ) : requestSaved ? <div role="status" className="success-message"><span className="success-icon"><CalendarCheck2 size={20} /></span><h3 className="serif">Your request is in.</h3><p>Your reservation has been securely saved. The spa team will review your preferred time and update your booking here.</p><Link className="pill-button" href="/account">View your reservations <ArrowRight size={14} /></Link><button className="edit-request" onClick={() => setRequestSaved(false)} type="button">Request another appointment</button></div> : <form onSubmit={submitBooking}>
            <div className="form-grid"><label>YOUR NAME *<input name="name" autoComplete="name" required defaultValue={customer.name} placeholder="e.g. Ada Okafor" /></label><label>EMAIL ADDRESS *<input name="email" type="email" autoComplete="email" required value={customer.email} readOnly /></label><label>PHONE NUMBER *<input name="phone" type="tel" autoComplete="tel" required defaultValue={customer.phone} placeholder="+234" /></label><label>EXPERIENCE *<select name="service" defaultValue={requestedService && serviceOptions.includes(requestedService) ? requestedService : ""} required><option value="" disabled>Choose an experience</option>{serviceOptions.map((option)=><option key={option}>{option}</option>)}</select></label><label>YOUR PREFERRED DATE *<input name="date" type="date" required min={new Date().toISOString().slice(0,10)} /></label><label>YOUR PREFERRED TIME *<input name="time" type="time" required /></label><label className="wide">WHERE WOULD YOU LIKE YOUR TREATMENT? *<select name="location" defaultValue="" required><option value="" disabled>Choose a location</option><option>At {BRAND_NAME} · Victoria Island</option><option>Mobile service · at my location</option></select></label><label className="wide">ANYTHING ELSE WE SHOULD KNOW?<textarea name="notes" rows={3} placeholder="Share a preference or a little about what you need…" /></label></div>
            {error && <p className="save-error" role="alert">We couldn’t save the reservation: {error}</p>}
            <button type="submit" className="pill-button submit-button" disabled={isSaving}>{isSaving ? "Saving your request…" : "Request an appointment"} {!isSaving && <ArrowRight size={14} />}</button>
            <p className="privacy-note">Your request stays here. We’ll confirm your visit through your account.</p>
          </form>}
        </div>
      </div>
      <style jsx>{`
        :global(.loading){min-height:60vh;display:grid;place-items:center;color:var(--muted);font-size:12px}
        .booking-page{background:var(--cream);padding-top:80px;padding-bottom:100px}.booking-layout{display:grid;grid-template-columns:.72fr 1.28fr;gap:10%;align-items:start}.booking-intro{padding-top:30px}.booking-intro h1{font-size:clamp(48px,6vw,72px);font-weight:400;line-height:1.08;margin:20px 0}.booking-intro h1 em{color:var(--rose)}.booking-intro>.body-copy{font-size:16px;max-width:380px}.booking-promise{border-top:1px solid var(--line);margin-top:42px;padding-top:25px;display:flex;flex-direction:column;gap:20px}.booking-promise>div{display:flex;gap:13px;align-items:center}.booking-promise :global(svg){color:var(--rose-dark)}.booking-promise span{display:flex;flex-direction:column;gap:5px}.booking-promise strong{font-size:13px;font-weight:600}.booking-promise small{font-size:12px;color:var(--muted)}.walk-in-note{font-size:12px;color:var(--muted);margin-top:31px;line-height:1.7}.walk-in-note strong{color:var(--ink);font-weight:600}
        .booking-card{background:var(--paper);padding:42px 45px;box-shadow:0 14px 55px #4435260a}.booking-card h2{font-weight:400;font-size:34px;margin:12px 0 8px}.form-note{font-size:13px;color:var(--muted);margin:0 0 27px}.form-note b{color:var(--rose)}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px 15px}.form-grid label{font-size:11px;font-weight:700;letter-spacing:.1em;color:#625b53;display:flex;flex-direction:column;gap:8px}.form-grid label{min-width:0}.form-grid input,.form-grid select,.form-grid textarea{width:100%}.form-grid label.wide{grid-column:1/-1}.form-grid input,.form-grid select,.form-grid textarea{border:1px solid #e6dfd5;background:#fffefa;padding:12px 13px;color:var(--ink);font-size:13px;outline:none;border-radius:0;min-width:0}.form-grid input:focus,.form-grid select:focus,.form-grid textarea:focus{border-color:var(--rose)}.form-grid input::placeholder,.form-grid textarea::placeholder{color:var(--muted)}.form-grid input:read-only{background:#f7f3ed;color:#756c62}.form-grid textarea{resize:vertical;line-height:1.6}.submit-button{width:100%;margin-top:24px}.submit-button:disabled{opacity:.65;cursor:wait}.privacy-note{text-align:center;color:var(--muted);font-size:12px;margin:13px 0 0}.save-error{padding:12px;background:#fff0eb;color:#853d2d;font-size:13px;line-height:1.6}.success-message{padding:38px 10px;text-align:center}.success-icon{width:44px;height:44px;border-radius:50%;background:#eef1e8;color:#5a7758;display:grid;place-items:center;margin:auto}.success-message h3,.account-required h3{font-size:30px;font-weight:400;margin:15px 0 8px}.success-message p,.account-required p{font-size:12px;line-height:1.7;color:var(--muted);margin:0 auto 20px;max-width:360px}.account-required{padding:45px 10px;text-align:center}.account-required> :global(svg){color:var(--rose-dark)}.account-required :global(.pill-button){margin-top:4px}.edit-request{display:block;border:0;background:none;color:var(--rose-dark);font-size:13px;margin:17px auto 0;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
        @media(max-width:800px){.booking-page{padding-top:55px}.booking-layout{grid-template-columns:minmax(0,1fr);gap:35px}.booking-intro{padding-top:0}.booking-intro h1{font-size:58px}.booking-promise{margin-top:25px}.booking-card{padding:32px 25px}}
        @media(max-width:450px){.form-grid{grid-template-columns:minmax(0,1fr)}.form-grid label.wide{grid-column:auto}.booking-card{padding:27px 19px}.booking-card h2{font-size:29px}}
      `}</style>
    </section>
  );
}
