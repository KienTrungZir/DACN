-- AlterEnum: Add SCHOOL_NURSE role (non-breaking)
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SCHOOL_NURSE';

-- CreateTable: notification_acknowledgements
CREATE TABLE IF NOT EXISTS "notification_acknowledgements" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "notification_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acknowledged_at" TIMESTAMP(3),
    "ip_address" TEXT,
    CONSTRAINT "notification_acknowledgements_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "notification_acknowledgements_notification_id_user_id_key" ON "notification_acknowledgements"("notification_id", "user_id");
CREATE INDEX IF NOT EXISTS "notification_acknowledgements_school_id_idx" ON "notification_acknowledgements"("school_id");
CREATE INDEX IF NOT EXISTS "notification_acknowledgements_notification_id_idx" ON "notification_acknowledgements"("notification_id");

ALTER TABLE "notification_acknowledgements" ADD CONSTRAINT "notification_acknowledgements_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notification_acknowledgements" ADD CONSTRAINT "notification_acknowledgements_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notification_acknowledgements" ADD CONSTRAINT "notification_acknowledgements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: consent_forms
CREATE TABLE IF NOT EXISTS "consent_forms" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'FIELD_TRIP',
    "target_scope" TEXT NOT NULL DEFAULT 'CLASS',
    "grade_level" INTEGER,
    "class_id" TEXT,
    "deadline" TIMESTAMP(3) NOT NULL,
    "attachments" JSONB DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "consent_forms_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "consent_forms_school_id_idx" ON "consent_forms"("school_id");
CREATE INDEX IF NOT EXISTS "consent_forms_school_id_class_id_idx" ON "consent_forms"("school_id", "class_id");

ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "consent_forms" ADD CONSTRAINT "consent_forms_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: consent_responses
CREATE TABLE IF NOT EXISTS "consent_responses" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "form_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "parent_id" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "note" TEXT,
    "ip_address" TEXT,
    "responded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "consent_responses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "consent_responses_form_id_student_id_key" ON "consent_responses"("form_id", "student_id");
CREATE INDEX IF NOT EXISTS "consent_responses_school_id_idx" ON "consent_responses"("school_id");
CREATE INDEX IF NOT EXISTS "consent_responses_form_id_idx" ON "consent_responses"("form_id");

ALTER TABLE "consent_responses" ADD CONSTRAINT "consent_responses_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consent_responses" ADD CONSTRAINT "consent_responses_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "consent_forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consent_responses" ADD CONSTRAINT "consent_responses_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consent_responses" ADD CONSTRAINT "consent_responses_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: tuition_invoices
CREATE TABLE IF NOT EXISTS "tuition_invoices" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "semester_id" TEXT,
    "invoice_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "items" JSONB NOT NULL DEFAULT '[]',
    "total_amount" INTEGER NOT NULL,
    "paid_amount" INTEGER NOT NULL DEFAULT 0,
    "due_date" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNPAID',
    "paid_at" TIMESTAMP(3),
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "tuition_invoices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tuition_invoices_invoice_code_key" ON "tuition_invoices"("invoice_code");
CREATE INDEX IF NOT EXISTS "tuition_invoices_school_id_idx" ON "tuition_invoices"("school_id");
CREATE INDEX IF NOT EXISTS "tuition_invoices_school_id_student_id_idx" ON "tuition_invoices"("school_id", "student_id");
CREATE INDEX IF NOT EXISTS "tuition_invoices_school_id_status_idx" ON "tuition_invoices"("school_id", "status");

ALTER TABLE "tuition_invoices" ADD CONSTRAINT "tuition_invoices_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tuition_invoices" ADD CONSTRAINT "tuition_invoices_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tuition_invoices" ADD CONSTRAINT "tuition_invoices_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "semesters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tuition_invoices" ADD CONSTRAINT "tuition_invoices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: tuition_payments
CREATE TABLE IF NOT EXISTS "tuition_payments" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'VIETQR_WEBHOOK',
    "provider" TEXT NOT NULL DEFAULT 'SEPAY',
    "external_tx_id" TEXT NOT NULL,
    "verified_by" TEXT,
    "note" TEXT,
    "raw_payload" JSONB,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tuition_payments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tuition_payments_external_tx_id_key" ON "tuition_payments"("external_tx_id");
CREATE INDEX IF NOT EXISTS "tuition_payments_school_id_idx" ON "tuition_payments"("school_id");
CREATE INDEX IF NOT EXISTS "tuition_payments_invoice_id_idx" ON "tuition_payments"("invoice_id");

ALTER TABLE "tuition_payments" ADD CONSTRAINT "tuition_payments_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tuition_payments" ADD CONSTRAINT "tuition_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "tuition_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tuition_payments" ADD CONSTRAINT "tuition_payments_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: medication_requests
CREATE TABLE IF NOT EXISTS "medication_requests" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "parent_id" TEXT NOT NULL,
    "medicine_name" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "schedule_times" JSONB NOT NULL DEFAULT '[]',
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "prescription_image_url" TEXT NOT NULL,
    "allergy_notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING_NURSE',
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "nurse_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "medication_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "medication_requests_school_id_idx" ON "medication_requests"("school_id");
CREATE INDEX IF NOT EXISTS "medication_requests_school_id_student_id_idx" ON "medication_requests"("school_id", "student_id");
CREATE INDEX IF NOT EXISTS "medication_requests_school_id_status_idx" ON "medication_requests"("school_id", "status");

ALTER TABLE "medication_requests" ADD CONSTRAINT "medication_requests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "medication_requests" ADD CONSTRAINT "medication_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "medication_requests" ADD CONSTRAINT "medication_requests_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "medication_requests" ADD CONSTRAINT "medication_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: medication_logs
CREATE TABLE IF NOT EXISTS "medication_logs" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "administered_date" DATE NOT NULL,
    "time_slot" TEXT NOT NULL,
    "administered_by" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'GIVEN',
    "note" TEXT,
    "administered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "medication_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "medication_logs_school_id_idx" ON "medication_logs"("school_id");
CREATE INDEX IF NOT EXISTS "medication_logs_request_id_idx" ON "medication_logs"("request_id");

ALTER TABLE "medication_logs" ADD CONSTRAINT "medication_logs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "medication_logs" ADD CONSTRAINT "medication_logs_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "medication_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "medication_logs" ADD CONSTRAINT "medication_logs_administered_by_fkey" FOREIGN KEY ("administered_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
