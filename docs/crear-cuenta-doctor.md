# Crear la cuenta del doctor (Bio Salud-Oral)

El sistema **no tiene registro público**. La cuenta del doctor se crea una sola vez desde Supabase. Después, el doctor agrega a su asistente desde **Ajustes → Equipo**.

Proyecto de Supabase: `kiru-odonto` (ref `cximhhjurcbafanrjrdc`). El consultorio real ya existe con el identificador (slug) `bio-salud-oral`.

## 1. Crear el usuario
1. Entra a https://supabase.com/dashboard y abre el proyecto **kiru-odonto**.
2. Ve a **Authentication → Users → Add user → Create new user**.
3. Escribe el **correo** del doctor y una **contraseña** segura (mínimo 8 caracteres, con letras y números).
4. Marca **Auto Confirm User** para que pueda entrar sin confirmar el correo.
5. Pulsa **Create user**.

## 2. Vincularlo al consultorio como doctor
1. Ve a **SQL Editor → New query**.
2. Ejecuta, cambiando el correo y el nombre:

```sql
select private.vincular_doctor('correo-del-doctor@ejemplo.com', 'Dr. Javier');
```

La función busca el usuario por su correo y lo vincula al consultorio `bio-salud-oral` con rol **doctor**. Solo se puede ejecutar desde el SQL Editor (como administrador): la app no tiene permiso para llamarla.

## 3. Primer ingreso
1. Abre https://kiru-odonto.netlify.app/#/consultorio (también hay un enlace "Acceso del personal" al pie de la página pública).
2. Entra con el correo y la contraseña del paso 1.
3. En **Ajustes → Datos del consultorio**, completa:
   - **Dirección** y **ciudad**: se muestran en la página pública y en los recordatorios.
   - **WhatsApp del consultorio**: lo usan el botón "Pedir cita por WhatsApp" y los horarios libres de la portada.
   - **Ubicación en el mapa (opcional)**: si el mapa no marca bien el local.
   - **Días y horario de atención**: la portada y la agenda usan exactamente este horario.

## 4. Agregar a la asistente
En **Ajustes → Equipo**, escribe el nombre y el correo de la asistente y pulsa **Invitar**.
- El sistema crea su cuenta con una **contraseña temporal** y la muestra **una sola vez**. Entrégasela en persona o por WhatsApp.
- Al entrar por primera vez, la asistente debe crear su propia contraseña.
- Para quitarle el acceso: **Ajustes → Equipo → Quitar acceso**.
- Si olvida su contraseña: quita su acceso y vuelve a invitarla con otro correo. También puedes cambiársela desde Supabase (Authentication → Users → Send password recovery o Reset password).

La invitación usa la Edge Function `invitar-asistente` (`supabase/functions/invitar-asistente`), que corre en el servidor con la clave de servicio. Esa clave nunca llega al navegador.

## ¿Y el doctor olvidó su contraseña?
En Supabase: **Authentication → Users →** (usuario) **→ Reset password** o **Send password recovery**. Para que el correo de recuperación llegue a cualquier dirección, conviene configurar un SMTP propio en **Authentication → Emails → SMTP Settings**: el servicio de correo incluido en Supabase solo envía a miembros del equipo del proyecto.
