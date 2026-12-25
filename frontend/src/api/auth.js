import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const configurationError =
  "Authentication is not configured. Copy frontend/.env.example to frontend/.env and add the local Supabase URL and publishable key.";

const supabase = url && key ? createClient(url, key) : null;

function client() {
  if (!supabase) throw new Error(configurationError);
  return supabase;
}

function normaliseError(error) {
  return error?.message || "Something went wrong. Please try again.";
}

export async function readSession() {
  const { data, error } = await client().auth.getSession();
  if (error) throw new Error(normaliseError(error));
  return data.session;
}

export function onSessionChange(callback) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => callback(session, event));
  return () => data.subscription.unsubscribe();
}

export async function signUp({ email, password, business }) {
  const { data, error } = await client().auth.signUp({ email, password, options: { data: { business_name: business }, emailRedirectTo: location.origin + "/" } });
  if (error) throw new Error(normaliseError(error));
  return data;
}

export async function signIn({ email, password }) {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw new Error(normaliseError(error));
  return data;
}

export async function signOut() {
  const { error } = await client().auth.signOut();
  if (error) throw new Error(normaliseError(error));
}

export async function recover(email) {
  const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/" });
  if (error) throw error;
}

export async function resend(email) {
  const { error } = await client().auth.resend({ type: "signup", email, options: { emailRedirectTo: location.origin + "/" } });
  if (error) throw error;
}

export async function updateAccount(values) {
  const { error } = await client().auth.updateUser(values);
  if (error) throw error;
}
