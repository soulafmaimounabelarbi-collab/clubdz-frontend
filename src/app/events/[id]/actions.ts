"use server";

import { createClient } from "@/lib/supabase/server";

export async function registerToEvent(eventId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: "Please log in to register for events.", redirectTo: "/login" };
  }

  const { data: event } = await supabase
    .from("events")
    .select("title")
    .eq("id", eventId)
    .single();

  const { data: existingRegistration } = await supabase
    .from("event_registrations")
    .select("id")
    .eq("event_id", eventId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingRegistration) {
    await supabase.from("notifications").insert({
      user_id: user.id,
      title: "Already registered",
      message: `You already registered for ${event?.title || "this event"}.`,
      type: "event",
      is_read: false,
    });

    return {
      success: false,
      message: "You are already registered for this event.",
    };
  }

  const { error: registrationError } = await supabase.from("event_registrations").insert({
    event_id: eventId,
    user_id: user.id,
    status: "confirmed",
  });

  if (registrationError) {
    console.error("[registerToEvent] insert error:", registrationError);
    return {
      success: false,
      message: registrationError.message,
    };
  }

  const { error: notifError } = await supabase.from("notifications").insert({
    user_id: user.id,
    title: "Registration confirmed",
    message: `You have successfully registered for ${event?.title || "the event"}.`,
    type: "event",
    is_read: false,
  });
  if (notifError) console.error("[registerToEvent] notification error:", notifError);

  return {
    success: true,
    message: "You are registered! See you there 🎉",
  };
}