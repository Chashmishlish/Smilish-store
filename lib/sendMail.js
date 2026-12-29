import nodemailer from 'nodemailer'

export const sendMail = async (subject, receiver, body) => {
  try {
    const port = Number(process.env.NODEMAILER_PORT)
    const missingConfig = ['NODEMAILER_HOST', 'NODEMAILER_EMAIL', 'NODEMAILER_PASSWORD']
      .filter((key) => !process.env[key])
    if (!Number.isInteger(port) || port < 1 || port > 65535) missingConfig.push('NODEMAILER_PORT')
    if (missingConfig.length) {
      console.error('Email delivery is not configured:', missingConfig.join(', '))
      return { success: false, message: 'Email delivery is temporarily unavailable.' }
    }

    const transporter = nodemailer.createTransport({
      host: process.env.NODEMAILER_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.NODEMAILER_EMAIL,
        pass: process.env.NODEMAILER_PASSWORD,
      },
    })
    await transporter.sendMail({
      from: `"Shehzadi Alishba" <${process.env.NODEMAILER_EMAIL}>`,
      to: receiver,
      subject,
      html: body,
    })
    return { success: true }
  } catch (error) {
    console.error('Mailer Error:', error?.message || 'Unknown email delivery error')
    return { success: false, message: error?.message || 'Email delivery failed.' }
  }
}

export default sendMail
