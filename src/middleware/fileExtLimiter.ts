import path from "path";
import { Request, Response, NextFunction } from "express";
import { UploadedFile } from "express-fileupload";

const fileExtLimiter = (allowedExtArray: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const files = req.files;

    const fileExtensions: string[] = [];

    if (!files) {
      return next();
    }

    Object.keys(files).forEach((key) => {
      const fileOrFiles = files[key];

      const fileList: UploadedFile[] = Array.isArray(fileOrFiles)
        ? fileOrFiles
        : [fileOrFiles];

      fileList.forEach((file) => {
        fileExtensions.push(path.extname(file.name));
      });
    });

    const allowed = fileExtensions.every((ext) =>
      allowedExtArray.includes(ext),
    );

    if (!allowed) {
      const message = `Upload failed. Only ${allowedExtArray.toString()}`;
      return res.status(422).json({ status: "error", message });
    }

    next();
  };
};

export default fileExtLimiter;
