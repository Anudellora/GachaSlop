UPDATE pulls
SET gacha_type = source_pool,
    pity_group = 'wuwa:' || source_pool,
    pool_family = CASE source_pool
        WHEN '1' THEN 'limited_character'
        WHEN '2' THEN 'limited_weapon'
        WHEN '3' THEN 'standard'
        WHEN '4' THEN 'standard'
        ELSE 'beginner' END
WHERE account_id IN (SELECT id FROM accounts WHERE game = 'wuwa')
  AND source_pool IN ('1','2','3','4','5','6','7');
