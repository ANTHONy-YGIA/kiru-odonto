-- La dirección de la demo no repite la ciudad (ya está en la columna ciudad).
-- (crear_consultorio_demo se actualizó en 20261217000003 con 'Jr. Ilave 315')
update public.consultorios set direccion = 'Jr. Ilave 315' where es_demo and direccion = 'Jr. Ilave 315, Juliaca';
