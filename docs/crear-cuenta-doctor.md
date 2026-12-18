# Crear la cuenta del doctor (Bio Salud-Oral)

El sistema **no tiene registro de personal**: todo registro desde la web crea siempre una cuenta de **paciente**. Nadie puede darse un rol de personal desde la aplicación; la base de datos lo impide.

La cuenta del doctor (rol dueño) se crea **una sola vez, a mano**, desde Supabase. Después, el doctor agrega a su asistente desde **Ajustes → Equipo**.

- Proyecto de Supabase: `kiru-odonto` (ref `cximhhjurcbafanrjrdc`).
- Consultorio real: slug `bio-salud-oral`, con su dirección y WhatsApp ya cargados.

> Usa para el doctor un correo **distinto** del que uses como paciente: una cuenta es de personal o de paciente, nunca las dos.

## Pasos exactos para tu cuenta

### 1. Crear el usuario
1. Entra a https://supabase.com/dashboard y abre el proyecto **kiru-odonto**.
2. Ve a **Authentication → Users → Add user → Create new user**.
3. Escribe:
   - **Email**: el correo del doctor (el que usarás para entrar al panel).
   - **Password**: una contraseña segura (mínimo 8 caracteres, con letras y números).
4. Marca **Auto Confirm User**, para no depender del correo de verificación.
5. Pulsa **Create user**.

### 2. Darle el rol de doctor en el consultorio
1. Ve a **SQL Editor → New query**.
2. Pega esto, **cambiando solo el correo**:

   ```sql
   select private.vincular_doctor('correo-del-doctor@ejemplo.com', 'Dr. Javier');
   ```

3. Pulsa **Run**. Debe devolver un identificador (uuid) sin errores.
   - Si dice "No existe un usuario con el correo…", revisa que el correo sea idéntico al del paso 1.

La función solo se puede ejecutar desde el SQL Editor, como administrador: la aplicación no tiene permiso para llamarla.

### 3. Entrar al panel
1. Abre https://kiru-odonto.netlify.app/#/consultorio (o el enlace "Acceso del personal" al pie de la página pública).
2. Entra con el correo y la contraseña del paso 1.
3. Revisa **Ajustes → Datos del consultorio**:
   - Dirección: Jr. Santa Rosa esq. Jr. Paso Alegre.
   - Ciudad: Juliaca, Puno.
   - WhatsApp: 51948873381.
   - Mapa: `-15.481975,-70.116665`.
   - El horario de atención que se muestra en la portada y en la agenda.

## Agregar a la asistente
En **Ajustes → Equipo**, escribe el nombre y el correo de la asistente y pulsa **Invitar**.
- El sistema crea su cuenta con una **contraseña temporal** que se muestra **una sola vez**. Entrégasela en persona o por WhatsApp.
- En su primer ingreso, el sistema le pide crear su propia contraseña.
- Para quitarle el acceso: **Ajustes → Equipo → Quitar acceso**.

## Pacientes que llegan en persona o llaman
Desde **Agenda → "Cita por llamada o mensaje"** (o el botón **+ Nueva cita**) busca al paciente por nombre o DNI, o regístralo con "Paciente nuevo".
- Anota su **correo** para que reciba los recordatorios automáticos.
- Si después ese paciente crea su cuenta en la web con el **mismo DNI y el mismo celular**, la cuenta se vincula a su ficha, sin duplicarla.

## Si alguien olvida su contraseña
En Supabase: **Authentication → Users →** (usuario) **→ Send password recovery**. Para que el correo llegue, primero configura el SMTP (ver `docs/configurar-correo.md`).
