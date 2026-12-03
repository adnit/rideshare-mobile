-- Java 11 · Përgjigjja bëhet njoftim. Ekzekuto në Neon SQL Editor, në databazën e RideShare.

-- Njoftimi personal: një rekord për marrësin, i lidhur me kërkesën.
-- created_at plotësohet kur krijohet; read_at mbetet bosh (null) deri në hapje.
-- UNIQUE (kerkesa_id, lloji): e njëjta përgjigje e së njëjtës kërkesë nuk krijon njoftim të dytë.
CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGSERIAL PRIMARY KEY,
  marres_id TEXT NOT NULL REFERENCES profilet (github_id) ON DELETE CASCADE,
  kerkesa_id BIGINT NOT NULL REFERENCES kerkesat (id) ON DELETE CASCADE,
  lloji TEXT NOT NULL CHECK (lloji IN ('pranuar')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ,
  UNIQUE (kerkesa_id, lloji)
);
CREATE INDEX IF NOT EXISTS njoftimet_marresi ON njoftimet (marres_id, created_at DESC);

-- Pranimi i javës 10, tani edhe me njoftimin: kërkesa, vendet dhe njoftimi ruhen në të njëjtin transaksion.
-- Marrësi është udhëtari i asaj kërkese (nga databaza), jo një fushë që vjen nga telefoni.
CREATE OR REPLACE FUNCTION prano_kerkesen(p_kerkesa BIGINT, p_shofer TEXT) RETURNS TEXT
LANGUAGE plpgsql AS $$
DECLARE
  k kerkesat%ROWTYPE;
  u udhetimet%ROWTYPE;
BEGIN
  SELECT * INTO k FROM kerkesat WHERE id = p_kerkesa FOR UPDATE;
  IF NOT FOUND THEN RETURN 'nuk-u-gjet'; END IF;
  SELECT * INTO u FROM udhetimet WHERE id = k.udhetim_id FOR UPDATE;
  IF u.shofer_id IS DISTINCT FROM p_shofer THEN RETURN 'ndaluar'; END IF;
  IF k.statusi = 'pranuar' THEN RETURN 'tashme'; END IF;
  IF u.vende <= 0 THEN RETURN 'pa-vende'; END IF;
  UPDATE kerkesat SET statusi = 'pranuar', perditesuar = now() WHERE id = p_kerkesa;
  UPDATE udhetimet SET vende = vende - 1 WHERE id = u.id;
  INSERT INTO njoftimet (marres_id, kerkesa_id, lloji) VALUES (k.udhetar_id, k.id, 'pranuar')
    ON CONFLICT (kerkesa_id, lloji) DO NOTHING;
  RETURN 'pranuar';
END;
$$;

SELECT id, marres_id, kerkesa_id, lloji, created_at, read_at FROM njoftimet ORDER BY id;
