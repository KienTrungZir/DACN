-- CreateTable: classroom_cameras (Multi-tenant Classroom & Campus Camera Registry)
CREATE TABLE "classroom_cameras" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "class_id" TEXT,
    "name" TEXT NOT NULL,
    "zone_type" TEXT NOT NULL DEFAULT 'CLASSROOM',
    "location" TEXT,
    "stream_protocol" TEXT NOT NULL DEFAULT 'DEMO_LIVE',
    "stream_url" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ONLINE',
    "resolution" TEXT NOT NULL DEFAULT '1080p',
    "is_audio_enabled" BOOLEAN NOT NULL DEFAULT false,
    "parent_view_enabled" BOOLEAN NOT NULL DEFAULT false,
    "parent_view_schedule" JSONB,
    "ai_enabled" BOOLEAN NOT NULL DEFAULT true,
    "ai_config" JSONB,
    "last_heartbeat_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "classroom_cameras_pkey" PRIMARY KEY ("id")
);

-- CreateTable: camera_alert_events (2-Stage AI Safety Alerts: YOLO11-pose + VLM/Classifier)
CREATE TABLE "camera_alert_events" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "camera_id" TEXT NOT NULL,
    "class_id" TEXT,
    "event_type" TEXT NOT NULL DEFAULT 'FIGHT_SUSPECTED',
    "severity" TEXT NOT NULL DEFAULT 'MEDIUM',
    "stage1_score" DOUBLE PRECISION,
    "peak_arm_speed" DOUBLE PRECISION,
    "max_pair_iou" DOUBLE PRECISION,
    "track_ids" JSONB,
    "stage2_verified" BOOLEAN NOT NULL DEFAULT false,
    "stage2_category" TEXT,
    "stage2_reason" TEXT,
    "clip_url" TEXT,
    "thumbnail_url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "reviewed_by" TEXT,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "camera_alert_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "classroom_cameras_school_id_idx" ON "classroom_cameras"("school_id");
CREATE INDEX "classroom_cameras_school_id_class_id_idx" ON "classroom_cameras"("school_id", "class_id");
CREATE INDEX "camera_alert_events_school_id_created_at_idx" ON "camera_alert_events"("school_id", "created_at");
CREATE INDEX "camera_alert_events_school_id_status_idx" ON "camera_alert_events"("school_id", "status");
CREATE INDEX "camera_alert_events_camera_id_idx" ON "camera_alert_events"("camera_id");

-- AddForeignKey
ALTER TABLE "classroom_cameras" ADD CONSTRAINT "classroom_cameras_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "classroom_cameras" ADD CONSTRAINT "classroom_cameras_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "camera_alert_events" ADD CONSTRAINT "camera_alert_events_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "camera_alert_events" ADD CONSTRAINT "camera_alert_events_camera_id_fkey" FOREIGN KEY ("camera_id") REFERENCES "classroom_cameras"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "camera_alert_events" ADD CONSTRAINT "camera_alert_events_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "camera_alert_events" ADD CONSTRAINT "camera_alert_events_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
