ALTER TABLE app_user DROP CONSTRAINT app_user_role_check;
ALTER TABLE app_user ADD CONSTRAINT app_user_role_check
    CHECK (role IN ('relative', 'volunteer', 'self', 'organisation', 'admin'));
ALTER TABLE app_user ADD COLUMN approved_at timestamptz;
ALTER TABLE app_user ADD COLUMN blocked boolean NOT NULL DEFAULT false;
UPDATE app_user u SET approved_at = v.training_completed_at
FROM volunteer_profile v
WHERE v.user_id = u.id AND v.id_checked_at IS NOT NULL AND v.training_completed_at IS NOT NULL;
UPDATE app_user SET approved_at = created_at WHERE role IN ('relative', 'self');