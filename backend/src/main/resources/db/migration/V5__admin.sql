-- The admin role and app_user.blocked come from V4
ALTER TABLE app_user ADD COLUMN approved_at timestamptz;
-- families and persons with dementia need no approval
UPDATE app_user SET approved_at = created_at WHERE role IN ('relative', 'self');
-- volunteers that were checked before keep their approval
UPDATE app_user u SET approved_at = v.training_completed_at
FROM volunteer_profile v
WHERE v.user_id = u.id AND v.id_checked_at IS NOT NULL AND v.training_completed_at IS NOT NULL;
