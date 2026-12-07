import { createClient } from "npm:@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL")!;
const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!);
const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!);
const admin = createClient(url, secretKeys.default, { auth: { persistSession: false, autoRefreshToken: false } });
const publicClient = createClient(url, publishableKeys.default, { auth: { persistSession: false, autoRefreshToken: false } });
const allowedRoles = ["management", "accountant", "teacher", "staff", "parent", "student"];
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: cors });
const bearer = (req: Request) => (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");

async function managementUser(req: Request) {
  const token = bearer(req);
  if (!token) return { error: "Management login जरूरी है।" };
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "लॉगिन सत्र समाप्त है। दोबारा लॉगिन करें।" };
  const { data: profile, error: profileError } = await admin.from("profiles").select("role,is_active").eq("id", data.user.id).single();
  if (profileError || !profile?.is_active || !["owner", "principal", "management"].includes(profile.role)) return { error: "केवल सक्रिय Management अकाउंट यह काम कर सकता है।" };
  return { user: data.user, profile };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });
  try {
    const body = await req.json();
    const action = String(body.action || "");
    if (action === "code_login") {
      const code = String(body.code || "").trim().toUpperCase();
      const isEmployeeId = /^(TCH|STF)-\d{4}-[A-F0-9]{8}$/.test(code);
      let userId = "";
      let role = "";
      if (isEmployeeId) {
        const { data: employee, error: employeeError } = await admin.from("school_employee_profiles")
          .select("profile_id,employee_role,is_active,is_approved").eq("employee_id", code).maybeSingle();
        if (employeeError || !employee || !employee.is_active || !employee.is_approved) return reply(403, { error: "यह Employee ID अभी Management से अप्रूव नहीं है।" });
        const expectedRole = code.startsWith("TCH-") ? "teacher" : "staff";
        if (employee.employee_role !== expectedRole) return reply(403, { error: "यह ID सही Teacher/Staff भूमिका की नहीं है।" });
        const { data: profile, error: profileError } = await admin.from("profiles").select("is_active,role").eq("id", employee.profile_id).single();
        if (profileError || !profile?.is_active || profile.role !== employee.employee_role) return reply(403, { error: "Employee ID बंद है या कर्मचारी सक्रिय नहीं है।" });
        if (profile.role === "teacher") {
          const { error: accessFlagError } = await admin.from("profiles").update({ teacher_access_approved: true, teacher_access_enabled: true }).eq("id", employee.profile_id);
          if (accessFlagError) return reply(500, { error: "Teacher की अनुमति सेटिंग अपडेट नहीं हो पाई। Management से संपर्क करें।" });
        }
        userId = employee.profile_id;
        role = profile.role;
      } else {
        if (!/^(?:SSM-[A-F0-9]{20}|STD-\d{4}-[A-F0-9]{8})$/.test(code)) return reply(400, { error: "Management से मिला सही Student/Access Code डालें।" });
        const { data: access, error: accessError } = await admin.from("school_access_codes").select("assigned_user_id,assigned_role,is_active").eq("code", code).maybeSingle();
        if (accessError || !access?.is_active || !access.assigned_user_id) return reply(403, { error: "यह Access Code अभी किसी सक्रिय यूजर को जारी नहीं है।" });
        const { data: profile, error: profileError } = await admin.from("profiles").select("is_active,role").eq("id", access.assigned_user_id).single();
        if (profileError || !profile?.is_active || profile.role !== access.assigned_role) return reply(403, { error: "यह कोड बंद है या यूजर सक्रिय नहीं है।" });
        if (!["parent", "student"].includes(profile.role)) return reply(403, { error: "यह Parent/Student लॉगिन कोड नहीं है।" });
        userId = access.assigned_user_id;
        role = profile.role;
      }
      // Use a deterministic, non-deliverable internal email alias. The supplied ID/code
      // remains the password; no SMS or email OTP is sent or required.
      const loginEmail = "id-" + code.toLowerCase() + "@login.saraswatishishumandir.in";
      const { error: repairError } = await admin.auth.admin.updateUserById(userId, {
        email: loginEmail, email_confirm: true, password: code
      });
      if (repairError) {
        console.error("school-access internal login credential update failed", repairError);
        return reply(401, { error: "ID का सुरक्षित Login खाता तैयार नहीं हो पाया। Management से संपर्क करें।" });
      }
      const { data: loginData, error: loginError } = await publicClient.auth.signInWithPassword({
        email: loginEmail, password: code
      });
      if (loginError || !loginData.session) {
        console.error("school-access internal login failed", loginError);
        return reply(401, { error: "ID सही है, लेकिन Login सेवा ने प्रवेश नहीं दिया। कृपया दोबारा प्रयास करें।" });
      }
      return reply(200, { session: loginData.session, role });
    }
    if (action === "check_account_status") {
      const token = bearer(req);
      if (!token) return reply(401, { active: false, error: "लॉगिन सत्र समाप्त है।" });
      const { data: userData, error: userError } = await admin.auth.getUser(token);
      if (userError || !userData.user) return reply(401, { active: false, error: "लॉगिन सत्र समाप्त है।" });
      const userId = userData.user.id;
      const { data: profile, error: profileError } = await admin.from("profiles").select("role,is_active").eq("id", userId).maybeSingle();
      if (profileError || !profile || !profile.is_active) return reply(200, { active: false });
      if (["teacher","staff"].includes(profile.role)) {
        const { data: employee, error: employeeError } = await admin.from("school_employee_profiles").select("is_active,is_approved").eq("profile_id",userId).maybeSingle();
        if (employeeError) return reply(503,{active:true,warning:"Employee status temporarily unavailable"});
        return reply(200,{active:!!employee?.is_active&&!!employee?.is_approved});
      }
      const { data: accessCode, error: codeError } = await admin.from("school_access_codes").select("is_active").eq("assigned_user_id", userId).maybeSingle();
      if (codeError) return reply(503, { active: true, warning: "Status check temporarily unavailable" });
      return reply(200, { active: accessCode ? accessCode.is_active === true : true });
    }
    const auth = await managementUser(req);
    if (auth.error) return reply(401, { error: auth.error });
    if (action === "list_codes") {
      const { data, error } = await admin.from("school_access_codes").select("id,code,assigned_role,assigned_user_id,is_active,created_at,assigned_at,assigned_full_name,assigned_phone,assigned_address,assigned_class,assigned_admission_no,assigned_subject,assigned_roll_number,assigned_parent_name,assigned_parent_phone,assigned_designation,assigned_department,assigned_child_name").in("assigned_role", ["student","parent"]).order("created_at", { ascending: true }).limit(2000);
      if (error) return reply(500, { error: "Access Code सूची नहीं खुली।" });
      return reply(200, { codes: data || [] });
    }
    if (action === "set_employee_status") {
      const profileId = String(body.profile_id || "").trim();
      const active = body.is_active;
      if (!profileId || typeof active !== "boolean") return reply(400, { error: "कर्मचारी और Active/Decline स्थिति चुनें।" });
      const { data: employee, error: employeeReadError } = await admin.from("school_employee_profiles").select("profile_id,employee_role").eq("profile_id", profileId).maybeSingle();
      if (employeeReadError || !employee) return reply(404, { error: "कर्मचारी रिकॉर्ड नहीं मिला।" });
      if (active) {
        const unban = await admin.auth.admin.updateUserById(profileId, { ban_duration: "none" });
        if (unban.error) return reply(500, { error: "कर्मचारी का प्रतिबंध नहीं हट पाया।" });
      }
      const { error: employeeUpdateError } = await admin.from("school_employee_profiles").update({ is_active: active, is_approved: active, updated_at: new Date().toISOString() }).eq("profile_id", profileId);
      if (employeeUpdateError) return reply(500, { error: "कर्मचारी स्थिति अपडेट नहीं हुई।" });
      const profileChanges: Record<string, unknown> = { is_active: active };
      if (employee.employee_role === "teacher") {
        profileChanges.teacher_access_approved = active;
        profileChanges.teacher_access_enabled = active;
        if (active) {
          profileChanges.teacher_access_approved_at = new Date().toISOString();
          profileChanges.teacher_access_approved_by = auth.user.id;
        }
      }
      const { error: profileUpdateError } = await admin.from("profiles").update(profileChanges).eq("id", profileId);
      if (profileUpdateError) return reply(500, { error: "कर्मचारी प्रोफाइल/अनुमति अपडेट नहीं हुई।" });
      if (!active) {
        const ban = await admin.auth.admin.updateUserById(profileId, { ban_duration: "876000h" });
        if (ban.error) return reply(200, { ok: true, is_active: false, warning: "डेटाबेस एक्सेस बंद है; Auth प्रतिबंध में त्रुटि हुई।" });
      }
      return reply(200, { ok: true, profile_id: profileId, is_active: active });
    }
    if (action === "set_code_status") {
      const codeId = String(body.code_id || "").trim();
      const active = body.is_active;
      if (!codeId || typeof active !== "boolean") return reply(400, { error: "कोड और Active/Decline स्थिति चुनें।" });
      const { data: codeRow, error: codeReadError } = await admin.from("school_access_codes")
        .select("id,code,assigned_role,assigned_user_id,is_active").eq("id", codeId).maybeSingle();
      if (codeReadError || !codeRow) return reply(404, { error: "यह Access Code नहीं मिला।" });
      if (["teacher","staff"].includes(String(codeRow.assigned_role || ""))) return reply(403, { error: "Teacher/Staff अब Employee ID से लॉगिन करते हैं; पुराने Access Codes इस्तेमाल न करें।" });
      if (!["owner", "principal"].includes(auth.profile.role) && ["owner", "principal", "management", "accountant"].includes(String(codeRow.assigned_role || "")))
        return reply(403, { error: "Management केवल Teacher/Staff/Student/Parent कोड नियंत्रित कर सकता है।" });
      const userId = codeRow.assigned_user_id;
      if (active) {
        if (userId) {
          const unban = await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
          if (unban.error) return reply(500, { error: "यूजर का Auth प्रतिबंध नहीं हट पाया।" });
        }
        const { error: codeUpdateError } = await admin.from("school_access_codes").update({ is_active: true }).eq("id", codeId);
        if (codeUpdateError) return reply(500, { error: "कोड Active नहीं हुआ।" });
        if (userId) {
          const { error: profileUpdateError } = await admin.from("profiles").update({ is_active: true }).eq("id", userId);
          if (profileUpdateError) {
            await admin.from("school_access_codes").update({ is_active: false }).eq("id", codeId);
            await admin.auth.admin.updateUserById(userId, { ban_duration: "876000h" });
            return reply(500, { error: "यूजर प्रोफाइल Active नहीं हुई; कोड बंद रखा गया है।" });
          }
        }
      } else {
        if (userId) {
          const { error: profileUpdateError } = await admin.from("profiles").update({ is_active: false }).eq("id", userId);
          if (profileUpdateError) return reply(500, { error: "यूजर का एक्सेस बंद नहीं हो पाया।" });
        }
        const { error: codeUpdateError } = await admin.from("school_access_codes").update({ is_active: false }).eq("id", codeId);
        if (codeUpdateError) return reply(500, { error: "कोड Decline नहीं हुआ।" });
        if (userId) {
          const ban = await admin.auth.admin.updateUserById(userId, { ban_duration: "876000h" });
          if (ban.error) return reply(200, { ok: true, is_active: false, warning: "Code और प्रोफाइल बंद हैं; Auth ban में त्रुटि हुई, पर डेटाबेस एक्सेस रोक दिया गया है।" });
        }
      }
      return reply(200, { ok: true, code_id: codeId, is_active: active, message: active ? "Access Code Active है।" : "Access Code Decline है; यूजर का ऐप एक्सेस बंद है।" });
    }
    if (action !== "create") return reply(400, { error: "Invalid action" });
    const fullName = String(body.full_name || "").trim();
    let phone = String(body.phone || "").replace(/[\s()-]/g, "");
    if (/^\d{10}$/.test(phone)) phone = "+91" + phone;
    const role = String(body.role || "");
    if (!fullName || !/^\+[1-9]\d{7,14}$/.test(phone) || !allowedRoles.includes(role)) return reply(400, { error: "नाम, सही फोन और भूमिका भरें।" });
    if (auth.profile.role === "management" && role === "management") return reply(403, { error: "Management अकाउंट केवल Owner/Principal बना सकता है।" });
    const isEmployee = ["teacher","staff"].includes(role);
    const useEmployeeId = isEmployee && body.employee_details && typeof body.employee_details === "object";
    let code = "";
    let available: { id: string; code: string } | null = null;
    let employeeId: string | null = null;
    if (useEmployeeId) {
      const random = new Uint8Array(4); crypto.getRandomValues(random);
      employeeId = (role === "teacher" ? "TCH-" : "STF-") + new Date().getFullYear() + "-" + Array.from(random, x => x.toString(16).padStart(2,"0")).join("").toUpperCase();
      code = employeeId;
    } else {
      const poolRole = role === "parent" ? "student" : role;
      if (![ "student", "parent" ].includes(role) && !isEmployee) return reply(400, { error: "इस भूमिका के लिए अलग अनुमोदित अकाउंट प्रक्रिया आवश्यक है।" });
      if (isEmployee && !useEmployeeId) return reply(400, { error: "Teacher/Staff के लिए Employee विवरण और Employee ID जरूरी है।" });
      const { data, error: poolError } = await admin.from("school_access_codes").select("id,code").eq("assigned_role", poolRole).is("assigned_user_id", null).eq("is_active", true).order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (poolError || !data) return reply(503, { error: "अभी कोई खाली Student/Access Code नहीं है।" });
      available = data; code = data.code;
    }
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      phone, password: code, phone_confirm: true,
      user_metadata: { full_name: fullName, role, login_id: code },
    });
    if (createError || !created.user) return reply(400, { error: createError?.message || "अकाउंट नहीं बन पाया। फोन नंबर पहले से उपयोग में हो सकता है।" });
    const { error: profileError } = await admin.from("profiles").update({ full_name: fullName, phone, login_id: code, role, is_active: false }).eq("id", created.user.id);
    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return reply(500, { error: "अकाउंट प्रोफाइल सेव नहीं हुई।" });
    }
    if (useEmployeeId) {
      const details = body.employee_details && typeof body.employee_details === "object" ? body.employee_details : {};
      const { error: employeeError } = await admin.from("school_employee_profiles").insert({
        profile_id: created.user.id, employee_id: employeeId!, employee_role: role, full_name: fullName, phone,
        details, is_approved: false, is_active: true
      });
      if (employeeError) { await admin.auth.admin.deleteUser(created.user.id); return reply(500, { error: "Employee ID/विवरण सेव नहीं हुआ।" }); }
    } else {
      const details = body.assignment_details && typeof body.assignment_details === "object" ? body.assignment_details : {};
      const { data: assigned, error: assignError } = await admin.from("school_access_codes").update({
        assigned_user_id: created.user.id, assigned_role: role, assigned_at: new Date().toISOString(), is_active: false,
        assigned_full_name: fullName, assigned_phone: phone,
        assigned_address: String(details.address || "").slice(0,500) || null,
        assigned_class: String(details.class_name || "").slice(0,80) || null,
        assigned_admission_no: String(details.admission_no || "").slice(0,80) || null,
        assigned_subject: String(details.subject || "").slice(0,120) || null,
        assigned_roll_number: String(details.roll_number || "").slice(0,40) || null,
        assigned_parent_name: String(details.parent_name || (role === "parent" ? fullName : "")).slice(0,120) || null,
        assigned_child_name: String(details.child_name || "").slice(0,120) || null,
        assigned_parent_phone: String(details.parent_phone || "").slice(0,20) || null,
        assigned_designation: String(details.designation || "").slice(0,120) || null,
        assigned_department: String(details.department || "").slice(0,120) || null
      }).eq("id", available!.id).is("assigned_user_id", null).select("id").maybeSingle();
      if (assignError || !assigned) { await admin.auth.admin.deleteUser(created.user.id); return reply(409, { error: "कोड किसी दूसरे अकाउंट को जारी हो गया। दोबारा प्रयास करें।" }); }
    }
    return reply(201, { ok: true, access_code: useEmployeeId ? null : code, employee_id: useEmployeeId ? employeeId : null, user_id: created.user.id, phone, role, message: "अकाउंट बना और Management Approval के लिए Pending है।" });
  } catch (error) {
    console.error("school-access", error);
    return reply(500, { error: "सर्वर में अस्थायी समस्या है।" });
  }
});