import express, { Request, Response, NextFunction } from "express";
import fileUpload, { UploadedFile } from "express-fileupload";
import path from "path";
import { fileURLToPath } from "url";
const PORT = process.env.port || 4000;

import fileExtLimiter from "./middleware/fileExtLimiter";
import fileSizeLimiter from "./middleware/FileSizeLimiter";
import filesPayloadExists from "./middleware/FilesPayloadExist";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.get("/", (req: Request, res: Response) => {
  return res.sendFile(path.join(__dirname, "index.html"));
});

app.post(
  "/upload",
  fileUpload({ createParentPath: true }),
  filesPayloadExists,
  fileExtLimiter([".png", ".jpg", ".jpeg"]),
  fileSizeLimiter,
  (req: Request, res: Response, next: NextFunction) => {
    const files = req.files;

    if (!files) {
      return next();
    }

    Object.keys(files).forEach((key) => {
      const fileOrFiles = files[key];

      const fileList: UploadedFile[] = Array.isArray(fileOrFiles)
        ? fileOrFiles
        : [fileOrFiles];

      fileList.forEach((file) => {
        const filePath = path.join(__dirname, "files", file.name);
        file.mv(filePath, (err: Error) => {
          if (err)
            return res.status(500).json({ status: "error", message: err });
        });
      });
    });

    return res.json({
      status: "success",
      message: Object.keys(files).toString(),
    });
  },
);

app.listen(PORT, () => console.log(`Todo esta funcionando en puerto ${PORT}`));
