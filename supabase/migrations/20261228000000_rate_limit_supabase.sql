-- Tabla para registrar requests de rate limit
CREATE TABLE IF NOT EXISTS public.rate_limit_requests (
  id bigserial PRIMARY KEY,
  key text NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rate_limit_requests_key_time_idx
  ON public.rate_limit_requests (key, requested_at);

-- Función que cuenta requests recientes y registra el nuevo intento
-- Retorna true si el request está permitido, false si se debe rechazar
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key text,
  p_window_seconds int,
  p_max_requests int
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_count int;
  v_window_start timestamptz;
BEGIN
  v_window_start := now() - (p_window_seconds || ' seconds')::interval;

  -- Limpiar entradas viejas (más de 2x el window)
  DELETE FROM public.rate_limit_requests
  WHERE key = p_key AND requested_at < now() - ((p_window_seconds * 2) || ' seconds')::interval;

  -- Contar requests en la ventana actual
  SELECT count(*) INTO v_count
  FROM public.rate_limit_requests
  WHERE key = p_key AND requested_at >= v_window_start;

  IF v_count >= p_max_requests THEN
    RETURN false;
  END IF;

  -- Registrar este request
  INSERT INTO public.rate_limit_requests (key, requested_at) VALUES (p_key, now());
  RETURN true;
END;
$$;

-- RLS: solo service_role puede acceder (se llama desde el servidor)
ALTER TABLE public.rate_limit_requests ENABLE ROW LEVEL SECURITY;
-- No policies needed: service_role bypasses RLS
