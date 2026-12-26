# Plantillas de email — Test de las Líneas

Listas para integrar con Resend/SendGrid. Variables entre `{{ }}`.

---

## 1. Bienvenida al panel profesional (nuevo doctor)

**Asunto:** Tu acceso al panel de Test de las Líneas está listo

**Cuerpo:**

---

Hola, {{ nombre }}.

Tu cuenta profesional en **Test de las Líneas** ha sido activada.

Desde tu panel podrás registrar pacientes, compartir evaluaciones y consultar los resultados del Test de las Líneas de forma segura y organizada.

---

**Tus credenciales de acceso:**

Correo: `{{ email }}`
Contraseña inicial: `{{ password }}`

Accede en: **{{ url_panel }}**

---

Te recomendamos cambiar tu contraseña en el primer ingreso desde la configuración de tu cuenta.

Si tienes dudas o necesitas asistencia, responde a este correo.

— Equipo de Test de las Líneas

---

## 2. Licencia por vencer (aviso 30 días antes)

**Asunto:** Tu licencia vence el {{ fecha_vencimiento }} — renuévala para mantener el acceso

**Cuerpo:**

---

Hola, {{ nombre }}.

Tu licencia de **Test de las Líneas** vence el **{{ fecha_vencimiento }}**.

A partir de esa fecha tu cuenta pasará a modo de solo lectura: podrás consultar evaluaciones anteriores y exportar el historial, pero no podrás registrar nuevos pacientes ni iniciar evaluaciones.

---

Para renovar tu licencia, comunícate con el administrador de la plataforma o responde a este correo.

— Equipo de Test de las Líneas

---

## 3. Licencia vencida

**Asunto:** Tu licencia de Test de las Líneas ha vencido

**Cuerpo:**

---

Hola, {{ nombre }}.

Tu licencia de **Test de las Líneas** venció el **{{ fecha_vencimiento }}**.

Tu cuenta está en modo de solo lectura. Puedes seguir consultando evaluaciones anteriores y exportar el historial completo, pero necesitas renovar tu licencia para continuar registrando pacientes y aplicando evaluaciones.

---

Contacta al administrador de la plataforma para renovar tu acceso.

— Equipo de Test de las Líneas

---

## 4. Restablecimiento de contraseña

**Asunto:** Restablece tu contraseña de Test de las Líneas

**Cuerpo:**

---

Hola.

Recibimos una solicitud para restablecer la contraseña de tu cuenta en **Test de las Líneas**.

Haz clic en el siguiente enlace para crear una nueva contraseña. El enlace es válido por 24 horas.

**[Restablecer contraseña]({{ url_reset }})**

Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña actual permanece sin cambios.

— Equipo de Test de las Líneas

---

## Notas de integración

- Remitente sugerido: `no-reply@testdelaslineas.com` con nombre "Test de las Líneas"
- Para Supabase Auth (plantillas 1 y 4): configurar en Dashboard → Authentication → Email Templates
- Para plantillas de negocio (2 y 3): disparar desde un cron job o webhook cuando `valid_until - 30d` cruce la fecha actual
