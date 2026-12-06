-- Agent-generated guides: one row per app slug, the full guide as JSONB.
-- Re-generating an app overwrites the guide and bumps `runs`.
CREATE TABLE IF NOT EXISTS generated_guides (
  slug        text        PRIMARY KEY,
  name        text        NOT NULL,
  tier        smallint    NOT NULL CHECK (tier BETWEEN 1 AND 4),
  guide       jsonb       NOT NULL,
  runs        integer     NOT NULL DEFAULT 1,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- The library lists newest first.
CREATE INDEX IF NOT EXISTS generated_guides_updated_at_idx ON generated_guides (updated_at DESC);
