UPDATE app_user SET approved_at = created_at
WHERE approved_at IS NULL AND role NOT IN ('volunteer', 'organisation');
