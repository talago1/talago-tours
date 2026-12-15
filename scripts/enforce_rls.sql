-- ============================================================================
-- TALAGO PLATFORM: ROW LEVEL SECURITY (RLS) HARDENING SCRIPT
-- Enforces RLS on Tour, Destination, Zone, Booking, CustomerProfile, MediaAsset, reviews
-- ============================================================================

-- 1. Tour Table
ALTER TABLE "Tour" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tour_public_read" ON "Tour";
CREATE POLICY "tour_public_read" ON "Tour" FOR SELECT USING (true);

DROP POLICY IF EXISTS "tour_admin_manage" ON "Tour";
CREATE POLICY "tour_admin_manage" ON "Tour" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- 2. Destination Table
ALTER TABLE "Destination" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "dest_public_read" ON "Destination";
CREATE POLICY "dest_public_read" ON "Destination" FOR SELECT USING (true);

DROP POLICY IF EXISTS "dest_admin_manage" ON "Destination";
CREATE POLICY "dest_admin_manage" ON "Destination" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- 3. Zone Table
ALTER TABLE "Zone" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "zone_public_read" ON "Zone";
CREATE POLICY "zone_public_read" ON "Zone" FOR SELECT USING (true);

DROP POLICY IF EXISTS "zone_admin_manage" ON "Zone";
CREATE POLICY "zone_admin_manage" ON "Zone" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- 4. Booking Table
ALTER TABLE "Booking" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "booking_admin_service" ON "Booking";
CREATE POLICY "booking_admin_service" ON "Booking" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

DROP POLICY IF EXISTS "booking_customer_read_own" ON "Booking";
CREATE POLICY "booking_customer_read_own" ON "Booking" FOR SELECT USING (
  "customerEmail" = auth.jwt() ->> 'email'
);

-- 5. CustomerProfile Table
ALTER TABLE "CustomerProfile" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "customer_profile_admin_service" ON "CustomerProfile";
CREATE POLICY "customer_profile_admin_service" ON "CustomerProfile" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

DROP POLICY IF EXISTS "customer_profile_read_own" ON "CustomerProfile";
CREATE POLICY "customer_profile_read_own" ON "CustomerProfile" FOR SELECT USING (
  email = auth.jwt() ->> 'email'
);

DROP POLICY IF EXISTS "customer_profile_update_own" ON "CustomerProfile";
CREATE POLICY "customer_profile_update_own" ON "CustomerProfile" FOR UPDATE USING (
  email = auth.jwt() ->> 'email'
);

-- 6. MediaAsset Table
ALTER TABLE "MediaAsset" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "media_asset_public_read" ON "MediaAsset";
CREATE POLICY "media_asset_public_read" ON "MediaAsset" FOR SELECT USING (true);

DROP POLICY IF EXISTS "media_asset_admin_manage" ON "MediaAsset";
CREATE POLICY "media_asset_admin_manage" ON "MediaAsset" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- 7. Reviews Table
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reviews_public_read_approved" ON "reviews";
CREATE POLICY "reviews_public_read_approved" ON "reviews" FOR SELECT USING (
  status = 'APPROVED' OR
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin'
);

DROP POLICY IF EXISTS "reviews_customer_insert" ON "reviews";
CREATE POLICY "reviews_customer_insert" ON "reviews" FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "reviews_admin_manage" ON "reviews";
CREATE POLICY "reviews_admin_manage" ON "reviews" FOR ALL USING (
  auth.role() = 'service_role' OR
  auth.jwt() ->> 'role' = 'admin' OR
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- ─── Milestone 1 Foundation Tables (RLS enabled, zero anon read policies) ───
ALTER TABLE "user_role_assignments" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_user_role_assignments" ON "user_role_assignments";
CREATE POLICY "m1_service_only_user_role_assignments" ON "user_role_assignments" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "role_permissions" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_role_permissions" ON "role_permissions";
CREATE POLICY "m1_service_only_role_permissions" ON "role_permissions" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "supplier_profiles" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_supplier_profiles" ON "supplier_profiles";
CREATE POLICY "m1_service_only_supplier_profiles" ON "supplier_profiles" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "affiliate_profiles" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_affiliate_profiles" ON "affiliate_profiles";
CREATE POLICY "m1_service_only_affiliate_profiles" ON "affiliate_profiles" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "auth_challenges" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_auth_challenges" ON "auth_challenges";
CREATE POLICY "m1_service_only_auth_challenges" ON "auth_challenges" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "countries" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_countries" ON "countries";
CREATE POLICY "m1_service_only_countries" ON "countries" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "regions" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_regions" ON "regions";
CREATE POLICY "m1_service_only_regions" ON "regions" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "cities" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_cities" ON "cities";
CREATE POLICY "m1_service_only_cities" ON "cities" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "feature_flags" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_feature_flags" ON "feature_flags";
CREATE POLICY "m1_service_only_feature_flags" ON "feature_flags" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_audit_logs" ON "audit_logs";
CREATE POLICY "m1_service_only_audit_logs" ON "audit_logs" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "secret_credentials" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m1_service_only_secret_credentials" ON "secret_credentials";
CREATE POLICY "m1_service_only_secret_credentials" ON "secret_credentials" FOR ALL USING (auth.role() = 'service_role');

-- ─── Milestone 2 Experience Domain Tables (RLS enabled, zero anon read policies) ───
ALTER TABLE "experiences" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m2_service_only_experiences" ON "experiences";
CREATE POLICY "m2_service_only_experiences" ON "experiences" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "experience_translations" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m2_service_only_experience_translations" ON "experience_translations";
CREATE POLICY "m2_service_only_experience_translations" ON "experience_translations" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "experience_schedule_slots" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m2_service_only_experience_schedule_slots" ON "experience_schedule_slots";
CREATE POLICY "m2_service_only_experience_schedule_slots" ON "experience_schedule_slots" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "experience_date_overrides" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m2_service_only_experience_date_overrides" ON "experience_date_overrides";
CREATE POLICY "m2_service_only_experience_date_overrides" ON "experience_date_overrides" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "experience_bookings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m2_service_only_experience_bookings" ON "experience_bookings";
CREATE POLICY "m2_service_only_experience_bookings" ON "experience_bookings" FOR ALL USING (auth.role() = 'service_role');

-- ─── Milestone 3 Stays & Property Marketplace Tables (RLS enabled, zero anon read policies) ───
ALTER TABLE "stay_properties" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m3_service_only_stay_properties" ON "stay_properties";
CREATE POLICY "m3_service_only_stay_properties" ON "stay_properties" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "stay_translations" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m3_service_only_stay_translations" ON "stay_translations";
CREATE POLICY "m3_service_only_stay_translations" ON "stay_translations" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "stay_units" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m3_service_only_stay_units" ON "stay_units";
CREATE POLICY "m3_service_only_stay_units" ON "stay_units" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "stay_unit_date_locks" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m3_service_only_stay_unit_date_locks" ON "stay_unit_date_locks";
CREATE POLICY "m3_service_only_stay_unit_date_locks" ON "stay_unit_date_locks" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "stay_bookings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m3_service_only_stay_bookings" ON "stay_bookings";
CREATE POLICY "m3_service_only_stay_bookings" ON "stay_bookings" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "property_enquiries" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m3_service_only_property_enquiries" ON "property_enquiries";
CREATE POLICY "m3_service_only_property_enquiries" ON "property_enquiries" FOR ALL USING (auth.role() = 'service_role');

-- ─── Milestone 4 & 6 Tables (RLS enabled, zero anon read policies) ───
ALTER TABLE "affiliate_clicks" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m4_service_only_affiliate_clicks" ON "affiliate_clicks";
CREATE POLICY "m4_service_only_affiliate_clicks" ON "affiliate_clicks" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "affiliate_conversions" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m4_service_only_affiliate_conversions" ON "affiliate_conversions";
CREATE POLICY "m4_service_only_affiliate_conversions" ON "affiliate_conversions" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "payout_withdrawals" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m4_service_only_payout_withdrawals" ON "payout_withdrawals";
CREATE POLICY "m4_service_only_payout_withdrawals" ON "payout_withdrawals" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "payment_records" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m6_service_only_payment_records" ON "payment_records";
CREATE POLICY "m6_service_only_payment_records" ON "payment_records" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "refund_records" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m6_service_only_refund_records" ON "refund_records";
CREATE POLICY "m6_service_only_refund_records" ON "refund_records" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "platform_threads" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m6_service_only_platform_threads" ON "platform_threads";
CREATE POLICY "m6_service_only_platform_threads" ON "platform_threads" FOR ALL USING (auth.role() = 'service_role');

ALTER TABLE "platform_messages" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "m6_service_only_platform_messages" ON "platform_messages";
CREATE POLICY "m6_service_only_platform_messages" ON "platform_messages" FOR ALL USING (auth.role() = 'service_role');
