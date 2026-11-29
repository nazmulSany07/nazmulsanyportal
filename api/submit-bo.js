import formidable from 'formidable';
import nodemailer from 'nodemailer';
import fs from 'fs';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const form = formidable({ multiples: true, maxFileSize: 10 * 1024 * 1024 });

  form.parse(req, async (err, fields, files) => {
    if (err) {
      return res.status(400).json({ error: 'File upload parsing failed.' });
    }

    const getField = (key) => (Array.isArray(fields[key]) ? fields[key][0] : fields[key]) || '';

    const name = getField('name').trim();
    const phone = getField('phone').trim();
    const email = getField('email').trim();
    const address = getField('address').trim();
    const nid = getField('nid').trim();
    const type = getField('type').trim();
    const notes = getField('notes').trim();

    if (!name || !phone || !address || !nid || !type) {
      return res.status(400).json({ error: 'দয়া করে সব required ফিল্ড পূরণ করুন।' });
    }

    const attachments = [];
    const uploadedFiles = files.files
      ? Array.isArray(files.files)
        ? files.files
        : [files.files]
      : [];

    for (const file of uploadedFiles) {
      if (file && file.size > 0) {
        attachments.push({
          filename: file.originalFilename || 'document',
          content: fs.createReadStream(file.filepath),
        });
      }
    }

    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD,
        },
      });

      const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px;">
          <h2 style="color: #0b1220; border-bottom: 2px solid #4f7cff; padding-bottom: 10px;">New BO Account Application</h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
            <tr><td style="padding: 8px; font-weight: bold; width: 150px;">Full Name:</td><td style="padding: 8px;">${name}</td></tr>
            <tr style="background:#f8fafc;"><td style="padding: 8px; font-weight: bold;">Phone:</td><td style="padding: 8px;">${phone}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Email:</td><td style="padding: 8px;">${email || 'N/A'}</td></tr>
            <tr style="background:#f8fafc;"><td style="padding: 8px; font-weight: bold;">Address:</td><td style="padding: 8px;">${address}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">NID Number:</td><td style="padding: 8px;">${nid}</td></tr>
            <tr style="background:#f8fafc;"><td style="padding: 8px; font-weight: bold;">Investor Type:</td><td style="padding: 8px;">${type}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Notes:</td><td style="padding: 8px;">${notes || 'None'}</td></tr>
            <tr style="background:#f8fafc;"><td style="padding: 8px; font-weight: bold;">Attachments:</td><td style="padding: 8px;">${attachments.length} file(s) attached</td></tr>
          </table>
        </div>
      `;

      await transporter.sendMail({
        from: `"Nazmul Sany Portal" <${process.env.GMAIL_USER}>`,
        to: 'nazmul.sany07@gmail.com',
        replyTo: email || undefined,
        subject: `New BO Application: ${name} (${phone})`,
        html: htmlBody,
        attachments,
      });

      return res.status(200).json({ success: true, message: 'আবেদন সফলভাবে পাঠানো হয়েছে!' });
    } catch (mailError) {
      console.error('Mail error:', mailError);
      return res.status(500).json({ error: 'ইমেইল পাঠাতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।' });
    }
  });
}
