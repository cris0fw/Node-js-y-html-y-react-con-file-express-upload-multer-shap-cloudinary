import { Request, Response, NextFunction } from "express";

const MB = 5;
const FILE_SIZE_LIMIT = MB * 1024 * 1024;

const fileSizeLimiter = (req: Request, res: Response, next: NextFunction) => {
  const files = req.files;

  const filesOverLimit: string[] = [];

  if (!files) {
    return next();
  }

  Object.keys(files).forEach((key) => {
    const file = files[key];

    if (Array.isArray(file)) {
      file.forEach((f) => {
        if (f.size > FILE_SIZE_LIMIT) {
          filesOverLimit.push(f.name);
        }
      });
    } else {
      if (file.size > FILE_SIZE_LIMIT) {
        filesOverLimit.push(file.name);
      }
    }
  });

  if (filesOverLimit.length) {
    const properVerb = filesOverLimit.length > 1 ? "are" : "is";

    const sentence =
      `Upload failed. ${filesOverLimit.toString()} ${properVerb} Over the file size limit of ${MB} MB`.replaceAll(
        ",",
        ", ",
      );

    const message =
      filesOverLimit.length < 3
        ? sentence.replace(",", " and")
        : sentence.replace(/,(?=[^,]*$)/, " and");

    return res.status(403).json({ status: "error", message });
  }

  next();
};

export default fileSizeLimiter;
