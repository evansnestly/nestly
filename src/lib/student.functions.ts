import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sharedContactDetails } from "@/lib/student-privacy";
import type { Property, StudentDashboard, StudentEnquiry } from "@/lib/types";

const propertyIdSchema = z.object({ propertyId: z.string().uuid() });

export const getSavedPropertyIds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<string[]> => {
    const { data, error } = await context.supabase.from("saved_properties").select("property_id");
    if (error) throw new Error("Saved properties could not be loaded.");
    return (data ?? []).map((row) => row.property_id);
  });

export const toggleSavedProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => propertyIdSchema.extend({ save: z.boolean() }).parse(data))
  .handler(async ({ context, data }) => {
    if (data.save) {
      const { error } = await context.supabase.from("saved_properties").insert({
        user_id: context.userId,
        property_id: data.propertyId,
      });
      if (error && error.code !== "23505") throw new Error("This home could not be saved.");
    } else {
      const { error } = await context.supabase
        .from("saved_properties")
        .delete()
        .eq("user_id", context.userId)
        .eq("property_id", data.propertyId);
      if (error) throw new Error("This home could not be removed.");
    }
    return { saved: data.save };
  });

export const recordPropertyView = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => propertyIdSchema.parse(data))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("recently_viewed").upsert(
      {
        user_id: context.userId,
        property_id: data.propertyId,
        viewed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,property_id" },
    );
    if (error) throw new Error("This view could not be recorded.");
    return { ok: true };
  });

export const getStudentDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StudentDashboard> => {
    const [
      profileResult,
      savedResult,
      recentResult,
      enquiriesResult,
      recommendedResult,
      notificationsResult,
    ] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).maybeSingle(),
      context.supabase
        .from("saved_properties")
        .select(
          "created_at, property:properties(*, property_images(id, image_url, alt_text, sort_order, storage_path))",
        )
        .order("created_at", { ascending: false }),
      context.supabase
        .from("recently_viewed")
        .select(
          "viewed_at, property:properties(*, property_images(id, image_url, alt_text, sort_order, storage_path))",
        )
        .order("viewed_at", { ascending: false })
        .limit(50),
      context.supabase
        .from("enquiries")
        .select(
          "id, message, status, created_at, share_email, share_phone, property:properties(title, slug)",
        )
        .eq("student_id", context.userId)
        .order("created_at", { ascending: false }),
      context.supabase
        .from("properties")
        .select("*, property_images(id, image_url, alt_text, sort_order, storage_path)")
        .eq("is_published", true)
        .eq("is_demo", false)
        .eq("moderation_status", "approved")
        .order("created_at", { ascending: false })
        .limit(3),
      context.supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (
      profileResult.error ||
      savedResult.error ||
      recentResult.error ||
      enquiriesResult.error ||
      recommendedResult.error ||
      notificationsResult.error
    ) {
      throw new Error("Your dashboard could not be loaded.");
    }

    const savedRows = (savedResult.data ?? []) as unknown as { property: Property | null }[];
    const recentRows = (recentResult.data ?? []) as unknown as { property: Property | null }[];
    const enquiryRows = (enquiriesResult.data ?? []) as unknown as StudentEnquiry[];

    const { withPropertyPhotos } = await import("./property-photos.server");
    const [savedPhotos, recentPhotos, recommendedPhotos] = await Promise.all([
      withPropertyPhotos(
        context.supabase,
        savedRows.flatMap((row) => (row.property ? [row.property] : [])),
      ),
      withPropertyPhotos(
        context.supabase,
        recentRows.flatMap((row) => (row.property ? [row.property] : [])),
      ),
      withPropertyPhotos(context.supabase, recommendedResult.data ?? []),
    ]);
    return {
      profile: profileResult.data,
      savedProperties: savedPhotos,
      recentlyViewed: recentPhotos,
      enquiries: enquiryRows,
      recommended: recommendedPhotos,
      notifications: notificationsResult.data ?? [],
    };
  });

export const createEnquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        propertyId: z.string().uuid(),
        message: z.string().trim().min(10).max(1000),
        shareEmail: z.boolean(),
        sharePhone: z.boolean(),
        trap: z.string().max(200).optional(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const id = crypto.randomUUID();
    const { error } = await context.supabase.from("enquiries").insert({
      id,
      student_id: context.userId,
      property_id: data.propertyId,
      message: data.message,
      share_email: data.shareEmail,
      share_phone: data.sharePhone,
    });
    if (error) throw new Error("Your enquiry could not be sent.");

    await context.supabase.from("notifications").insert({
      student_id: context.userId,
      type: "enquiry",
      title: "Enquiry sent",
      message: "Your property enquiry was submitted successfully.",
    });

    if (!data.trap) {
      const [{ data: userData }, propertyResult, notification] = await Promise.all([
        context.supabase.auth.getUser(),
        context.supabase.from("properties").select("title").eq("id", data.propertyId).maybeSingle(),
        import("./notifications.server"),
      ]);
      const user = userData.user;
      const shared = sharedContactDetails(
        { email: user?.email ?? null, phone: user?.phone ?? null },
        data.shareEmail,
        data.sharePhone,
      );
      const contactLines = [
        shared.email ? `Shared email: ${shared.email}` : "Email not shared",
        shared.phone ? `Shared phone: ${shared.phone}` : "Phone not shared",
      ].join("\n");
      await notification.sendOwnerNotification(
        "New NESTLY property enquiry",
        `Enquiry: ${id}\nProperty: ${propertyResult.data?.title ?? "NESTLY property"}\n\n${data.message}\n\n${contactLines}`,
        `enquiry-${id}`,
      );
    }
    return { ok: true, id };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        fullName: z.string().trim().min(2).max(100).optional(),
        phone: z.string().trim().max(30).nullable().optional(),
        shareEmail: z.boolean().optional(),
        sharePhone: z.boolean().optional(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const updates: {
      full_name?: string;
      phone?: string | null;
      share_email?: boolean;
      share_phone?: boolean;
      updated_at: string;
    } = { updated_at: new Date().toISOString() };
    if (data.fullName !== undefined) updates.full_name = data.fullName;
    if (data.phone !== undefined) updates.phone = data.phone;
    if (data.shareEmail !== undefined) updates.share_email = data.shareEmail;
    if (data.sharePhone !== undefined) updates.share_phone = data.sharePhone;

    const { error } = await context.supabase
      .from("profiles")
      .update(updates)
      .eq("id", context.userId);
    if (error) throw new Error("Your profile could not be updated.");
    await context.supabase.from("notifications").insert({
      student_id: context.userId,
      type: "account",
      title: "Profile updated",
      message: "Your personal information or privacy choices were updated.",
    });
    return { ok: true };
  });

export const requestAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ reason: z.string().trim().max(1000).optional() }).parse(data),
  )
  .handler(async ({ context, data }) => {
    const id = crypto.randomUUID();
    const { error } = await context.supabase.from("account_deletion_requests").insert({
      id,
      student_id: context.userId,
      reason: data.reason || null,
    });
    if (error) throw new Error("Your deletion request could not be submitted.");

    await context.supabase.from("notifications").insert({
      student_id: context.userId,
      type: "account",
      title: "Deletion request received",
      message: "Your account deletion request was recorded for review.",
    });

    const [{ data: userData }, notification] = await Promise.all([
      context.supabase.auth.getUser(),
      import("./notifications.server"),
    ]);
    await notification.sendOwnerNotification(
      "New NESTLY account deletion request",
      `Request: ${id}\nStudent account: ${userData.user?.email ?? context.userId}\nReason: ${data.reason || "Not provided"}`,
      `deletion-${id}`,
    );
    return { ok: true, id };
  });

export const submitRecoveryRequest = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        fullName: z.string().trim().min(2).max(100),
        phone: z.string().trim().max(30).optional(),
        details: z.string().trim().max(1000).optional(),
        trap: z.string().max(200).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const id = crypto.randomUUID();
    const { error } = await supabase.from("account_recovery_requests").insert({
      id,
      full_name: data.fullName,
      phone: data.phone || null,
      details: data.details || null,
    });
    if (error) throw new Error("Your recovery request could not be submitted.");

    if (!data.trap) {
      const notification = await import("./notifications.server");
      await notification.sendOwnerNotification(
        "New NESTLY account recovery request",
        `Request: ${id}\nName: ${data.fullName}\nPhone: ${data.phone || "Not provided"}\n\n${data.details || "No additional details"}`,
        `recovery-${id}`,
      );
    }
    return { ok: true };
  });

export const reportListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        propertyId: z.string().uuid(),
        reason: z.string().trim().min(3).max(120),
        details: z.string().trim().max(1000).optional(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const id = crypto.randomUUID();
    const { error } = await context.supabase.from("listing_reports").insert({
      id,
      property_id: data.propertyId,
      reporter_id: context.userId,
      reason: data.reason,
      details: data.details || null,
    });
    if (error) throw new Error("Your report could not be submitted.");

    const notification = await import("./notifications.server");
    await notification.sendOwnerNotification(
      "New NESTLY listing report",
      `Report: ${id}\nProperty: ${data.propertyId}\nReason: ${data.reason}\n\n${data.details || "No additional details"}`,
      `report-${id}`,
    );
    return { ok: true };
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("student_id", context.userId);
    if (error) throw new Error("This notification could not be updated.");
    return { ok: true };
  });
