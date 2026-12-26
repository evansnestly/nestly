import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { propertySubmissionSchema, canManageProperty } from "./management-rules";
const modeSchema = z.enum(["landlord", "admin"]);
const idSchema = z.object({ id: z.string().uuid() });

export const getMyRoles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { managementRoles } = await import("./management.server");
    return managementRoles(context.supabase, context.userId);
  });
export const requestLandlordAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("landlord_access_requests")
      .insert({ user_id: context.userId });
    if (error && error.code !== "23505") throw new Error("Your access request could not be saved.");
    return { ok: true };
  });
export const getMyLandlordRequest = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("landlord_access_requests")
      .select("status")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Your landlord access request could not be loaded.");
    return data?.status ?? null;
  });
export const getManagementData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        mode: modeSchema,
        page: z.number().int().min(0).optional(),
        propertiesPage: z.number().int().min(0).optional(),
        enquiriesPage: z.number().int().min(0).optional(),
        status: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, data.mode);
    const propertiesPage = data.propertiesPage ?? data.page ?? 0;
    const enquiriesPage = data.enquiriesPage ?? data.page ?? 0;
    const propertyStart = propertiesPage * 20;
    const enquiryStart = enquiriesPage * 20;
    let properties = context.supabase
      .from("properties")
      .select("*, property_images(*)", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(propertyStart, propertyStart + 19);
    if (data.mode === "landlord") properties = properties.eq("owner_id", context.userId);
    if (data.status) properties = properties.eq("moderation_status", data.status);
    const [homes, enquiries, plots, profile, pending, approved, rejected, inactive] =
      await Promise.all([
        properties,
        context.supabase
          .from("enquiries")
          .select("*, property:properties!inner(title, owner_id)", { count: "exact" })
          .order("created_at", { ascending: false })
          .order("id")
          .range(enquiryStart, enquiryStart + 19),
        context.supabase.from("plots").select("*").order("name").limit(100),
        context.supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("id", context.userId)
          .maybeSingle(),
        ...["pending", "approved", "rejected", "inactive"].map((status) => {
          let query = context.supabase
            .from("properties")
            .select("id", { count: "exact", head: true })
            .eq("moderation_status", status);
          if (data.mode === "landlord") query = query.eq("owner_id", context.userId);
          return query;
        }),
      ]);
    if (
      [homes, enquiries, plots, profile, pending, approved, rejected, inactive].some(
        (r) => r?.error,
      )
    )
      throw new Error("Dashboard information could not be loaded.");
    const { withPropertyPhotos } = await import("./property-photos.server");
    const photoHomes = await withPropertyPhotos(context.supabase, homes.data ?? []);
    const contacts = await Promise.all(
      (enquiries.data ?? []).map(async (enquiry) => {
        const result = await context.supabase.rpc("enquiry_contact", { _enquiry_id: enquiry.id });
        if (result.error) throw new Error("Enquiry details could not be loaded.");
        return { ...enquiry, contact: result.data?.[0] ?? { email: null, phone: null } };
      }),
    );
    return {
      properties: photoHomes,
      total: homes.count ?? 0,
      enquiries: contacts,
      enquiryTotal: enquiries.count ?? 0,
      plots: plots.data ?? [],
      profile: profile.data,
      stats: {
        pending: pending?.count ?? 0,
        approved: approved?.count ?? 0,
        rejected: rejected?.count ?? 0,
        inactive: inactive?.count ?? 0,
      },
    };
  });
export const saveManagedProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => propertySubmissionSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    const roles = await requireManagement(context.supabase, context.userId, "landlord");
    const { id, ...fields } = data;
    const row = {
      ...fields,
      moderation_status: "pending",
      is_published: false,
      is_demo: false,
      updated_at: new Date().toISOString(),
    };
    if (id) {
      const { data: property, error } = await context.supabase
        .from("properties")
        .select("owner_id")
        .eq("id", id)
        .maybeSingle();
      if (error || !property || !canManageProperty(roles, context.userId, property.owner_id))
        throw new Error("This property cannot be edited.");
      const result = await context.supabase
        .from("properties")
        .update(row)
        .eq("id", id)
        .select("id")
        .single();
      if (result.error) throw new Error("Property changes could not be saved.");
      return result.data;
    }
    const propertyId = crypto.randomUUID();
    const result = await context.supabase
      .from("properties")
      .insert({
        ...row,
        id: propertyId,
        owner_id: context.userId,
        slug: `${fields.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${propertyId}`,
        landlord_display_name: "NESTLY landlord",
      })
      .select("id")
      .single();
    if (result.error) throw new Error("Your property could not be submitted.");
    return result.data;
  });

export const updateManagedAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    idSchema.extend({ availability: z.enum(["available", "limited", "unavailable"]) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    const roles = await requireManagement(context.supabase, context.userId, "landlord");
    const property = await context.supabase
      .from("properties")
      .select("owner_id")
      .eq("id", data.id)
      .maybeSingle();
    if (
      property.error ||
      !property.data ||
      !canManageProperty(roles, context.userId, property.data.owner_id)
    )
      throw new Error("This property cannot be updated.");
    const { error } = await context.supabase
      .from("properties")
      .update({ availability: data.availability })
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) throw new Error("Property availability could not be updated.");
    return { ok: true };
  });

export const moderateProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    idSchema.extend({ status: z.enum(["approved", "rejected", "inactive", "pending"]) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "admin");
    const { error } = await context.supabase
      .from("properties")
      .update({ moderation_status: data.status, is_published: data.status === "approved" })
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) throw new Error("The listing decision could not be saved.");
    return { ok: true };
  });
export const deleteManagedProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => idSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    const roles = await requireManagement(context.supabase, context.userId, "landlord");
    const property = await context.supabase
      .from("properties")
      .select("owner_id, property_images(storage_path)")
      .eq("id", data.id)
      .single();
    if (property.error || !canManageProperty(roles, context.userId, property.data.owner_id))
      throw new Error("This property cannot be removed.");
    const pause = await context.supabase
      .from("properties")
      .update({ is_published: false, moderation_status: "pending" })
      .eq("id", data.id);
    if (pause.error) throw new Error("This property could not be prepared for removal.");
    const paths = property.data.property_images.flatMap((i) =>
      i.storage_path ? [i.storage_path] : [],
    );
    if (paths.length) {
      const removed = await context.supabase.storage.from("property-photos").remove(paths);
      if (removed.error)
        throw new Error(
          "Photographs could not be removed. The listing remains unpublished; try again.",
        );
    }
    const { error } = await context.supabase.from("properties").delete().eq("id", data.id);
    if (error) throw new Error("The property could not be deleted. Please try again.");
    return { ok: true };
  });
export const attachPropertyPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        propertyId: z.string().uuid(),
        path: z.string().max(500),
        alt: z.string().trim().max(160),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    const roles = await requireManagement(context.supabase, context.userId, "landlord");
    const result = await context.supabase
      .from("properties")
      .select("owner_id, moderation_status")
      .eq("id", data.propertyId)
      .single();
    if (result.error || !canManageProperty(roles, context.userId, result.data.owner_id))
      throw new Error("This property's photos cannot be changed.");
    if (
      !data.path.startsWith(`${result.data.owner_id}/${data.propertyId}/`) ||
      data.path.includes("..")
    )
      throw new Error("Invalid photograph path.");
    const photoCount = await context.supabase
      .from("property_images")
      .select("id", { count: "exact", head: true })
      .eq("property_id", data.propertyId);
    if (photoCount.error || (photoCount.count ?? 0) >= 12)
      throw new Error("A property can have up to 12 photographs.");
    const { error } = await context.supabase.from("property_images").insert({
      property_id: data.propertyId,
      image_url: "",
      storage_path: data.path,
      alt_text: data.alt,
      sort_order: photoCount.count ?? 0,
    });
    if (error) throw new Error("Your photograph could not be attached to this property.");
    return { ok: true };
  });
export const removePropertyPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => idSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "landlord");
    const image = await context.supabase
      .from("property_images")
      .select("storage_path")
      .eq("id", data.id)
      .single();
    if (image.error) throw new Error("This photograph is not available.");
    // RLS requires ownership of a pending property or administrator permission.
    if (image.data.storage_path) {
      const removed = await context.supabase.storage
        .from("property-photos")
        .remove([image.data.storage_path]);
      if (removed.error || !removed.data.length)
        throw new Error("Save the listing for review before changing its photographs.");
    }
    const { error } = await context.supabase
      .from("property_images")
      .delete()
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) throw new Error("This photograph could not be removed.");
    return { ok: true };
  });
export const updateManagedEnquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    idSchema.extend({ status: z.enum(["sent", "reviewing", "responded", "closed"]) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "landlord");
    const { error } = await context.supabase
      .from("enquiries")
      .update({ status: data.status })
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) throw new Error("This enquiry could not be updated.");
    return { ok: true };
  });
export const getAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ page: z.number().int().positive() }).parse(d))
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "admin");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.auth.admin.listUsers({ page: data.page, perPage: 20 });
    if (result.error) throw new Error("Registered accounts could not be loaded.");
    const ids = result.data.users.map((u) => u.id);
    const [roles, requests, profiles] = ids.length
      ? await Promise.all([
          context.supabase.from("user_roles").select("user_id, role").in("user_id", ids),
          context.supabase
            .from("landlord_access_requests")
            .select("user_id, status")
            .in("user_id", ids),
          supabaseAdmin.from("profiles").select("id, full_name").in("id", ids),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
        ];
    if (roles.error || requests.error || profiles.error)
      throw new Error("Account details could not be loaded.");
    return {
      total: "total" in result.data ? Number(result.data.total) : 0,
      users: result.data.users.map((u) => ({
        id: u.id,
        email: u.email ?? "",
        name: profiles.data?.find((p) => p.id === u.id)?.full_name ?? "",
        bannedUntil: u.banned_until ?? null,
        roles: (roles.data ?? []).filter((r) => r.user_id === u.id).map((r) => r.role),
        request: requests.data?.find((r) => r.user_id === u.id)?.status ?? null,
      })),
    };
  });
export const manageLandlordRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), grant: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "admin");
    if (data.userId === context.userId) throw new Error("You cannot change your own access.");
    const result = data.grant
      ? await context.supabase.from("user_roles").insert({ user_id: data.userId, role: "landlord" })
      : await context.supabase
          .from("user_roles")
          .delete()
          .eq("user_id", data.userId)
          .eq("role", "landlord");
    if (result.error && result.error.code !== "23505")
      throw new Error("Landlord access could not be changed.");
    const request = await context.supabase
      .from("landlord_access_requests")
      .update({ status: data.grant ? "approved" : "rejected" })
      .eq("user_id", data.userId);
    if (request.error)
      throw new Error("Access changed, but the request status could not be updated. Please retry.");
    return { ok: true };
  });
export const manageUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), suspended: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "admin");
    if (data.userId === context.userId) throw new Error("You cannot suspend your own account.");
    const target = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId);
    if (target.error || target.data.some((r) => r.role === "admin"))
      throw new Error("Administrator accounts cannot be changed here.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: data.suspended ? "876000h" : "none",
    });
    if (error) throw new Error("Account access could not be changed.");
    if (data.suspended) {
      const removed = await context.supabase
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", "landlord");
      if (removed.error)
        throw new Error("Account suspended, but landlord access removal needs a retry.");
    }
    return { ok: true };
  });
export const savePlot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(2).max(80),
        remove: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { requireManagement } = await import("./management.server");
    await requireManagement(context.supabase, context.userId, "admin");
    const result =
      data.remove && data.id
        ? await context.supabase.from("plots").delete().eq("id", data.id)
        : data.id
          ? await context.supabase.from("plots").update({ name: data.name }).eq("id", data.id)
          : await context.supabase.from("plots").insert({ name: data.name });
    if (result.error) throw new Error("This plot could not be changed. Names must be unique.");
    return { ok: true };
  });
