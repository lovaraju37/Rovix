const metadataService = require('../services/metadataService');

// @desc    Fetch preview metadata for a URL
// @route   POST /api/metadata/preview
exports.preview = async (req, res) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ message: 'A URL is required' });
    }

    const normalizedUrl = metadataService.normalizeMediaInput(url);

    // Validate first — sends a clean 400 instead of a 500 on bad input
    try {
      metadataService.validateUrl(normalizedUrl);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    const preview = await metadataService.getPreview(normalizedUrl);
    res.json(preview);
  } catch (err) {
    console.error('Metadata preview error:', err.message);
    if (err.name === 'AbortError') {
      return res.status(422).json({ message: 'The site took too long to respond' });
    }
    res.status(422).json({ message: `Could not fetch a preview: ${err.message}` });
  }
};
