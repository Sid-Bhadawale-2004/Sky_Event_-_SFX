-- Sky Events & SFX — Seed default event categories
-- Safe to run multiple times; ON CONFLICT DO NOTHING skips existing rows.
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New Query).

INSERT INTO public.categories (name, slug) VALUES
  ('Pyro & Special Effects', 'pyro-special-effects'),
  ('Atmospheric Effects',    'atmospheric-effects'),
  ('Grand Entries',          'grand-entries'),
  ('Celebration & Decoration', 'celebration-decoration'),
  ('Car Delivery',           'car-delivery')
ON CONFLICT (name) DO NOTHING;
