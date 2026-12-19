const ApiError = require('../utils/ApiError');

const formatZodIssues = (issues = []) => {
  return issues.map((issue) => ({
    field: issue.path && issue.path.length > 0 ? issue.path.join('.') : 'input',
    message: issue.message,
  }));
};

/**
 * Middleware validasi terpusat menggunakan Zod
 * Mendukung validasi body, query, dan params
 */
const validate = (schemas = {}) => {
  return (req, _res, next) => {
    const allErrors = [];

    if (schemas.params) {
      const parsedParams = schemas.params.safeParse(req.params);
      if (!parsedParams.success) {
        allErrors.push(...formatZodIssues(parsedParams.error.issues));
      } else {
        req.params = parsedParams.data;
      }
    }

    if (schemas.query) {
      const parsedQuery = schemas.query.safeParse(req.query);
      if (!parsedQuery.success) {
        allErrors.push(...formatZodIssues(parsedQuery.error.issues));
      } else {
        req.query = parsedQuery.data;
      }
    }

    if (schemas.body) {
      const parsedBody = schemas.body.safeParse(req.body || {});
      if (!parsedBody.success) {
        allErrors.push(...formatZodIssues(parsedBody.error.issues));
      } else {
        req.body = parsedBody.data;
      }
    }

    if (allErrors.length > 0) {
      return next(new ApiError(400, allErrors[0].message || 'Validasi input gagal.', allErrors));
    }

    return next();
  };
};

module.exports = validate;
