import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { loginFromScratch } from "./helpers";

/** D71: with no class chosen, the results page opens the class whose pupil practised last. */
test("results open the class with the latest practice", async ({ page }) => {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  type Row = { id: string };
  const one = async (q: PromiseLike<{ data: unknown; error: unknown }>): Promise<Row> => {
    const { data, error } = await q;
    if (error) throw error;
    return data as Row;
  };
  const lan = await one(db.from("profiles").select("id").eq("username", "gv.lan").single());
  const teacher = await one(db.from("teachers").select("id").eq("profile_id", lan.id).single());
  const khoa = await one(db.from("students").select("id").eq("student_code", "SAMPLE-002").single());
  const level = await one(db.from("levels").select("id").eq("code", "STARTERS").single());
  const activity = await one(
    db.from("practice_activities").select("id").eq("status", "published").limit(1).single(),
  );
  // A second class of Cô Lan, sorted after SAMPLE-MOV-A, where Khoa practises now.
  const { data: existing } = await db.from("classes").select("id").eq("code", "SAMPLE-RES-B").maybeSingle();
  const cls =
    (existing as Row | null) ??
    (await one(
      db
        .from("classes")
        .insert({ code: "SAMPLE-RES-B", name: "[SAMPLE] Results B", primary_level_id: level.id })
        .select("id")
        .single(),
    ));
  await one(
    db.from("teacher_classes").upsert({ class_id: cls.id, teacher_id: teacher.id, role: "main" }).select(),
  );
  await one(db.from("class_students").upsert({ class_id: cls.id, student_id: khoa.id }).select());
  await one(
    db
      .from("progress_records")
      .insert({
        student_id: khoa.id,
        practice_activity_id: activity.id,
        activity: "practice",
        score: 1,
        max_score: 2,
      })
      .select(),
  );

  await loginFromScratch(page, "gv.lan");
  await page.goto("/teacher/results");
  await expect(page.locator("select[name=class]")).toHaveValue(cls.id);
  await expect(page.getByTestId("result-row").filter({ hasText: "Trần Đăng Khoa" })).toBeVisible();
});
