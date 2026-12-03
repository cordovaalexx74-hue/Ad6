import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

export const enviarCorreoCredenciales = async (correoDestino, nombre, passwordTemporal) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: correoDestino,
    subject: '¡Tu solicitud ha sido aprobada - Touristiq!',
    html: `
      <h2>¡Hola, ${nombre}!</h2>
      <p>Nos alegra informarte que tu solicitud de agencia turística ha sido <b>aprobada</b>.</p>
      <p>Tus credenciales de acceso para la plataforma de asociados son:</p>
      <ul>
        <li><b>Correo:</b> ${correoDestino}</li>
        <li><b>Contraseña temporal:</b> ${passwordTemporal}</li>
      </ul>
      <p>Te recomendamos iniciar sesión y cambiar tu contraseña lo antes posible.</p>
      <br>
      <p>Atentamente,<br>El equipo de Touristiq</p>
    `
  };

  await transporter.sendMail(mailOptions);
};
export const enviarCorreoSuspensionTour = async (correoDestino, nombreEmpresa, nombreTour, motivo) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: correoDestino,
    subject: `Tu tour "${nombreTour}" ha sido suspendido - Touristiq`,
    html: `
      <h2>Hola, ${nombreEmpresa}</h2>
      <p>Te informamos que tu tour <b>"${nombreTour}"</b> ha sido <b>suspendido</b> temporalmente de nuestra plataforma.</p>
      <p><b>Motivo:</b></p>
      <p style="background:#f8f9fa; padding:12px; border-left:4px solid #d33;">${motivo}</p>
      <p>El tour ya no aparecerá disponible para nuevas reservas mientras dure la suspensión. Las reservas ya realizadas no se ven afectadas.</p>
      <p>Si consideras que esta suspensión fue un error o quieres presentar tu descargo, puedes hacerlo desde tu panel de asociado, en la sección "Mis Tours".</p>
      <br>
      <p>Atentamente,<br>El equipo de Touristiq</p>
    `
  };
  await transporter.sendMail(mailOptions);
};
export const enviarCorreoHabilitacionTour = async (correoDestino, nombreEmpresa, nombreTour) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: correoDestino,
    subject: `Tu tour "${nombreTour}" ha sido habilitado de nuevo - Touristiq`,
    html: `
      <h2>Hola, ${nombreEmpresa}</h2>
      <p>Nos alegra informarte que tu tour <b>"${nombreTour}"</b> ha sido <b>habilitado nuevamente</b> y ya se encuentra disponible en la plataforma.</p>
      <br>
      <p>Atentamente,<br>El equipo de Touristiq</p>
    `
  };
  await transporter.sendMail(mailOptions);
};
