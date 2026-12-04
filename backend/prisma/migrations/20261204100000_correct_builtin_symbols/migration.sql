-- Only change the known incorrect pictograms on Pravnya's built-in templates.
-- Preserve every other property, user-created template, and child's saved copy.
UPDATE "AacBoardTemplate" t
SET "pages" = (
  SELECT COALESCE(jsonb_agg(
    CASE WHEN jsonb_typeof(page->'cells') = 'array' THEN
      jsonb_set(page, '{cells}', (
        SELECT COALESCE(jsonb_agg(
          CASE WHEN cell->>'label' IN ('water', 'पानी', 'arasaac:2816')
                    AND cell->'picture'->>'symbolId' = 'arasaac:2816'
            THEN jsonb_set(
              CASE WHEN cell->>'label' = 'arasaac:2816' THEN jsonb_set(cell, '{label}', '"water"'::jsonb) ELSE cell END,
              '{picture,symbolId}', '"arasaac:4768"'::jsonb)
            ELSE cell END ORDER BY cell_ord), '[]'::jsonb)
        FROM jsonb_array_elements(page->'cells') WITH ORDINALITY AS c(cell, cell_ord)
      )) ELSE page END ORDER BY page_ord), '[]'::jsonb)
  FROM jsonb_array_elements(t."pages"::jsonb) WITH ORDINALITY AS p(page, page_ord)
)
WHERE t."tenantId" IS NULL AND t."builtInKey" IS NOT NULL
  AND jsonb_typeof(t."pages"::jsonb) = 'array';

UPDATE "VisualScheduleTemplate" t
SET "steps" = (
  SELECT COALESCE(jsonb_agg(
    CASE
      WHEN step->>'label' IN ('Bath', 'नहाओ', 'Step in', 'बाथ में बैठो') AND step->'picture'->>'symbolId' = 'arasaac:25843'
        THEN jsonb_set(step, '{picture,symbolId}', '"arasaac:6058"'::jsonb)
      WHEN step->>'label' IN ('Water bottle', 'पानी की बोतल') AND step->'picture'->>'symbolId' = 'arasaac:2816'
        THEN jsonb_set(step, '{picture,symbolId}', '"arasaac:38604"'::jsonb)
      WHEN step->>'label' IN ('A drink of water', 'पानी पिओ', 'Water and a snack', 'पानी और नाश्ता') AND step->'picture'->>'symbolId' = 'arasaac:2816'
        THEN jsonb_set(step, '{picture,symbolId}', '"arasaac:4768"'::jsonb)
      ELSE step END ORDER BY step_ord), '[]'::jsonb)
  FROM jsonb_array_elements(t."steps"::jsonb) WITH ORDINALITY AS s(step, step_ord)
)
WHERE t."tenantId" IS NULL AND t."builtInKey" IS NOT NULL
  AND jsonb_typeof(t."steps"::jsonb) = 'array';
