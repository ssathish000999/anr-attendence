import { ApiError } from "../utils/ApiError.js";

export function validate(schema, target = "body") {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const msg = firstIssue?.message || "Validation failed";
      return next(new ApiError(400, msg, parsed.error.issues));
    }
    req[target] = parsed.data;
    next();
  };
}
