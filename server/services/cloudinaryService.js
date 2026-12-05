const crypto = require('crypto');

exports.uploadImage = async (file) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error('Community image uploads are not configured on the server');
    error.status = 503;
    throw error;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'rovix/communities';
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');
  const formData = new FormData();
  formData.set('file', new Blob([file.buffer], { type: file.mimetype }), file.originalname);
  formData.set('api_key', apiKey);
  formData.set('timestamp', String(timestamp));
  formData.set('folder', folder);
  formData.set('signature', signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: 'POST',
    body: formData
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.secure_url) {
    const error = new Error(result.error?.message || 'Image storage upload failed');
    error.status = 502;
    throw error;
  }

  return result.secure_url;
};
