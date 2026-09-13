/*
# Discovery preference + gender identity

## Overview
Adds two optional/controlled fields to the existing `profiles` table so users
can (a) optionally say how they identify, and (b) choose who they would like
to discover/be discovered by in Explore. Both fields live on `profiles` —
no new table, no duplicate profile structure.

## New columns on profiles
- `gender_identity` text, nullable, optional. One of:
  man | woman | non_binary | other | prefer_not_to_say
- `discovery_preference` text, NOT NULL, default 'everyone'. One of:
  men | women | men_and_women | lgbtqia | everyone | prefer_not_to_say

Both are constrained via CHECK instead of free text, per a controlled value
structure. Existing rows get the safe default ('everyone' / NULL) so no
existing data is lost or forced to answer.

## get_nearby_users
Re-created (same signature/return columns — no breaking change for callers)
to additionally filter candidates by the CALLING user's own
`discovery_preference`, read from `profiles` for `p_user_id` inside the
function body (no new parameter needed).

Filtering rules:
- men            -> only candidates with gender_identity = 'man'
- women          -> only candidates with gender_identity = 'woman'
- men_and_women  -> candidates with gender_identity in ('man','woman')
- everyone       -> no gender filter
- prefer_not_to_say -> no gender filter (do not exclude people unnecessarily)
- lgbtqia        -> no gender filter for now (see limitation below)

LIMITATION: `lgbtqia` cannot be applied correctly today because the schema
has no sexual-orientation field, and gender_identity must never be used to
infer orientation. Until a separate, optional orientation field exists,
this preference is treated as neutral (no exclusion). This is intentional,
not a bug — see the final report.

A candidate's gender_identity/discovery_preference are never returned to
the client — they only affect which rows come back, and are used solely
to filter the CALLER's own view.

## Security
- SECURITY DEFINER, RLS, current-user exclusion, visibility filter, and the
  distance radius filter are all preserved unchanged.
- No latitude/longitude is added to the return type.
*/

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS gender_identity text
    CHECK (gender_identity IN ('man', 'woman', 'non_binary', 'other', 'prefer_not_to_say'));

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS discovery_preference text NOT NULL DEFAULT 'everyone'
    CHECK (discovery_preference IN ('men', 'women', 'men_and_women', 'lgbtqia', 'everyone', 'prefer_not_to_say'));

CREATE OR REPLACE FUNCTION get_nearby_users(
  p_user_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 5000
)
RETURNS TABLE(
  id uuid,
  username text,
  display_name text,
  bio text,
  avatar_url text,
  neighborhood text,
  city text,
  interests text[],
  availability text,
  is_online boolean,
  distance_meters integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  earth_radius_m constant double precision := 6371000.0;
  p_lat_rad double precision := radians(p_lat);
  p_lng_rad double precision := radians(p_lng);
  v_pref text;
BEGIN
  SELECT discovery_preference INTO v_pref FROM profiles WHERE profiles.id = p_user_id;

  RETURN QUERY
  SELECT
    pr.id,
    pr.username,
    pr.display_name,
    pr.bio,
    pr.avatar_url,
    pr.neighborhood,
    pr.city,
    pr.interests,
    pr.availability,
    pr.is_online,
    CAST(
      earth_radius_m * 2.0 *
      asin(
        sqrt(
          power(sin((radians(ul.latitude) - p_lat_rad) / 2.0), 2) +
          cos(p_lat_rad) * cos(radians(ul.latitude)) *
          power(sin((radians(ul.longitude) - p_lng_rad) / 2.0), 2)
        )
      )
    AS integer
    ) AS distance_meters
  FROM profiles pr
  INNER JOIN user_locations ul ON ul.profile_id = pr.id
  INNER JOIN user_visibility uv ON uv.profile_id = pr.id
  WHERE uv.is_visible = true
    AND pr.id != p_user_id
    AND (
      v_pref IS NULL
      OR v_pref IN ('everyone', 'prefer_not_to_say', 'lgbtqia')
      OR (v_pref = 'men' AND pr.gender_identity = 'man')
      OR (v_pref = 'women' AND pr.gender_identity = 'woman')
      OR (v_pref = 'men_and_women' AND pr.gender_identity IN ('man', 'woman'))
    )
    AND earth_radius_m * 2.0 *
        asin(
          sqrt(
            power(sin((radians(ul.latitude) - p_lat_rad) / 2.0), 2) +
            cos(p_lat_rad) * cos(radians(ul.latitude)) *
            power(sin((radians(ul.longitude) - p_lng_rad) / 2.0), 2)
          )
        ) <= p_radius_m
  ORDER BY distance_meters ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_nearby_users(uuid, double precision, double precision, integer) TO anon, authenticated;
