-- Motivos de consulta con frecuencias realistas en la demo (para el gráfico de motivos en Reportes).
do $$
declare def text;
begin
  select pg_get_functiondef('private.sembrar_demo(uuid)'::regprocedure) into def;
  def := replace(def, 'pids uuid[] := ''{}'';', 'pesos text[] := array[''Control'',''Control'',''Control'',''Limpieza'',''Limpieza'',''Limpieza'',''Curación/resina'',''Curación/resina'',''Evaluación'',''Evaluación'',''Endodoncia'',''Extracción'',''Ortodoncia'',''Urgencia''];
  pids uuid[] := ''{}'';');
  def := replace(def, 'motivos[1 + (s + d + 48) % 8]', 'pesos[1 + (s * 5 + d * 3 + 140) % 14]');
  execute def;
end $$;
