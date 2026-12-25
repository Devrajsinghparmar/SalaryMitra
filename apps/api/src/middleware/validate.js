export const validates = (schemas) => (req, res, next) => {
  try {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.params) req.params = schemas.params.parse(req.params);
    if (schemas.query) req.query = schemas.query.parse(req.query);
    next();
  } catch (err) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.errors ?? err.message,
    });
  }
};export const validate = (schemas) => (req, res, next) => {
  try {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.params) {
      const parsedParams = schemas.params.parse(req.params);
      Object.assign(req.params, parsedParams);
    }
    if (schemas.query) {
      const parsedQuery = schemas.query.parse(req.query);
      req.validatedQuery = parsedQuery;
    }
    next();
  } catch (err) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.errors ?? err.message,
    });
  }
};