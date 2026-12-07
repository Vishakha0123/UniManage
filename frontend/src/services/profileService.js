
import { supabase } from "../lib/supabase";

export const getProfile = async () => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  return {
    ...data,
    email: user.email,
    createdAt: user.created_at,
    lastSignIn: user.last_sign_in_at,
  };
};

export const updateProfile = async (fullName) => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const name = fullName.trim();

  if (!name || name.length > 100) {
    throw new Error("Enter a valid display name.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: name,
    })
    .eq("id", user.id)
    .select("id, full_name, role")
    .single();

  if (error) throw error;

  return data;
};

export const changePassword = async (
  currentPassword,
  newPassword
) => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user?.email) {
    throw new Error("Account email is unavailable.");
  }

  const { error: passwordError } =
    await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

  if (passwordError) {
    throw new Error(
      "Unable to verify your current password."
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
};
