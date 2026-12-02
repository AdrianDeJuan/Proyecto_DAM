function createProductDetailsController(productDetailsService) {
  return {
    async summary(req, res) {
      const data = await productDetailsService.createSummary(req.validatedBody);
      return res.status(200).json({ success: true, data, error: null });
    },

    async chat(req, res) {
      const data = await productDetailsService.chat(req.validatedBody);
      return res.status(200).json({ success: true, data, error: null });
    }
  };
}

module.exports = createProductDetailsController;
