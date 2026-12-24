-- CreateTable: meal_cut_requests
CREATE TABLE IF NOT EXISTS "meal_cut_requests" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "parent_id" TEXT NOT NULL,
    "meal_date" DATE NOT NULL,
    "reason" TEXT,
    "refund_amount" INTEGER NOT NULL DEFAULT 35000,
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "meal_cut_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "meal_cut_requests_student_id_meal_date_key" ON "meal_cut_requests"("student_id", "meal_date");
CREATE INDEX IF NOT EXISTS "meal_cut_requests_school_id_meal_date_idx" ON "meal_cut_requests"("school_id", "meal_date");

ALTER TABLE "meal_cut_requests" ADD CONSTRAINT "meal_cut_requests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "meal_cut_requests" ADD CONSTRAINT "meal_cut_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "meal_cut_requests" ADD CONSTRAINT "meal_cut_requests_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: student_dietary_profiles
CREATE TABLE IF NOT EXISTS "student_dietary_profiles" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "allergens" JSONB NOT NULL DEFAULT '[]',
    "other_allergy" TEXT,
    "substitute_note" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "student_dietary_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "student_dietary_profiles_student_id_key" ON "student_dietary_profiles"("student_id");
CREATE INDEX IF NOT EXISTS "student_dietary_profiles_school_id_idx" ON "student_dietary_profiles"("school_id");

ALTER TABLE "student_dietary_profiles" ADD CONSTRAINT "student_dietary_profiles_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_dietary_profiles" ADD CONSTRAINT "student_dietary_profiles_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_dietary_profiles" ADD CONSTRAINT "student_dietary_profiles_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
