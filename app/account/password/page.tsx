"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

/** Landing page for staff invitations and password reset emails. */
export default function PasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [checking, setChecking] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkLink() {
      try {
        // Supabase reports expired or already used links in the URL hash.
        const linkError = new URLSearchParams(window.location.hash.slice(1)).get("error_description");
        if (linkError) throw new Error(linkError);

        const { data, error: sessionError } = await getSupabaseClient().auth.getSession();
        if (sessionError) throw new Error(sessionError.message);
        if (active) setEmail(data.session?.user.email ?? "");
      } catch (linkError) {
        if (active) setError(linkError instanceof Error ? linkError.message : "Could not check your link.");
      } finally {
        if (active) setChecking(false);
      }
    }

    void checkLink();
    return () => { active = false; };
  }, []);

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("The two passwords do not match.");
      return;
    }
    setIsSaving(true);

    try {
      const client = getSupabaseClient();
      const { data, error: updateError } = await client.auth.updateUser({ password });
      if (updateError) throw new Error(updateError.message);

      const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      if (profileError) throw new Error(`Your password was saved, but your account could not be opened: ${profileError.message}`);
      router.replace(["owner", "admin", "staff"].includes(profile.role) ? "/admin" : "/account");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your password.");
      setIsSaving(false);
    }
  }

  return (
    <section className="password-page section-pad">
      <div className="password-card">
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1 className="serif">Choose a password.</h1>
        {error && <p className="password-error" role="alert">{error}</p>}
        {checking ? <p>Checking your link…</p> : email ? (
          <>
            <p>This will be the password for <strong>{email}</strong>.</p>
            <form onSubmit={savePassword}>
              <input type="email" autoComplete="username" value={email} readOnly hidden />
              <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <label>Repeat new password<input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
              <button className="pill-button" type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save password"} <ArrowRight size={15} /></button>
            </form>
          </>
        ) : (
          <>
            <p>This link has expired or was already used. Go to sign in, enter your email and choose “Forgot your password?” to get a new one.</p>
            <Link className="pill-button" href="/account">Go to sign in <ArrowRight size={15} /></Link>
          </>
        )}
      </div>
      <style jsx>{`
        .password-page{min-height:70vh;background:var(--cream)}
        .password-card{max-width:480px;margin:0 auto;padding:36px;background:var(--paper);box-shadow:0 14px 55px #4435260a}
        .password-card h1{margin:12px 0;font-size:34px;font-weight:400}
        .password-card p{margin:0 0 20px;color:var(--muted);font-size:14px;line-height:1.6}
        .password-card form{display:grid;gap:16px}
        .password-card label{display:grid;gap:7px;font-size:13px;font-weight:600}
        .password-card label input{height:44px;padding:0 12px;border:1px solid var(--line);background:#fffefa;font-size:16px}
        .password-card .password-error{padding:12px;background:#fff0eb;color:#853d2d}
        button:disabled{opacity:.65;cursor:wait}
        @media(max-width:560px){.password-card{padding:28px 22px}}
      `}</style>
    </section>
  );
}
