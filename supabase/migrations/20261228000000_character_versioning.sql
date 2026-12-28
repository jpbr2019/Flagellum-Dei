ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS gender text NOT NULL DEFAULT 'Masculino',
  ADD COLUMN IF NOT EXISTS appearance jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS inventory jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS paragon_points integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS resonance integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prestige_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bonus_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS cleared_difficulties jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_farming boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_claim_at timestamptz,
  ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.increment_character_version()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.version := OLD.version + 1;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS characters_increment_version ON public.characters;
CREATE TRIGGER characters_increment_version
BEFORE UPDATE ON public.characters
FOR EACH ROW
EXECUTE FUNCTION public.increment_character_version();
