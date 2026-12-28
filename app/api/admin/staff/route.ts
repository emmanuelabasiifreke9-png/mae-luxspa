import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";

type StaffInvitation = {
  email?: unknown;
  fullName?: unknown;
  role?: unknown;
};

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Staff invitations require the server-side Supabase service role configuration." },
      { status: 503 },
    );
  }
  if (!accessToken) {
    return NextResponse.json({ error: "Sign in as the spa owner to invite staff." }, { status: 401 });
  }

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userData, error: userError } = await client.auth.getUser(accessToken);
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Your session is invalid or has expired." }, { status: 401 });
  }

  const { data: actor, error: actorError } = await client
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();
  if (actorError) {
    return NextResponse.json({ error: "Could not verify the account permissions." }, { status: 500 });
  }
  if (actor.role !== "owner") {
    return NextResponse.json({ error: "Only the spa owner can invite admin or staff accounts." }, { status: 403 });
  }

  let invitation: StaffInvitation;
  try {
    invitation = await request.json() as StaffInvitation;
  } catch {
    return NextResponse.json({ error: "Provide a valid invitation request." }, { status: 400 });
  }

  const email = typeof invitation.email === "string" ? invitation.email.trim().toLowerCase() : "";
  const fullName = typeof invitation.fullName === "string" ? invitation.fullName.trim() : "";
  const role = invitation.role === "admin" || invitation.role === "staff" ? invitation.role : null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 1 || fullName.length > 120 || !role) {
    return NextResponse.json(
      { error: "Enter a valid email address, name, and admin or staff role." },
      { status: 400 },
    );
  }

  const redirectTo = process.env.NEXT_PUBLIC_SITE_URL
    ? new URL("/account/password", process.env.NEXT_PUBLIC_SITE_URL).toString()
    : undefined;
  const { data: invited, error: inviteError } = await client.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    ...(redirectTo ? { redirectTo } : {}),
  });
  if (inviteError) {
    return NextResponse.json({ error: inviteError.message }, { status: 400 });
  }
  if (!invited.user) {
    return NextResponse.json({ error: "Supabase did not return the invited user." }, { status: 502 });
  }

  const { error: profileError } = await client
    .from("profiles")
    .upsert({ id: invited.user.id, email, full_name: fullName, role });
  if (profileError) {
    return NextResponse.json(
      { error: `The invitation was sent, but the staff role could not be saved: ${profileError.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ invited: true, email, role }, { status: 201 });
}
