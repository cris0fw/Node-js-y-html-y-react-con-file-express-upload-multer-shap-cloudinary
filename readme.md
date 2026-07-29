# Carga de archivos node js y frontend

---

### Metodo 1 File upload + html, javascript y react

-PAQUETES

```bash
pnpm install express-fileupload
```

-Primero vamos a definir el controlador

```ts
import express, { Request, Response, NextFunction } from "express";
import fileUpload, { UploadedFile } from "express-fileupload";
import path from "path";
import { fileURLToPath } from "url";

import fileExtLimiter from "./middleware/fileExtLimiter";
import fileSizeLimiter from "./middleware/FileSizeLimiter";
import filesPayloadExists from "./middleware/FilesPayloadExist";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.post(
  "/upload",
  fileUpload({ createParentPath: true }),
  filesPayloadExists,
  fileExtLimiter([".png", ".jpg", ".jpeg"]),
  fileSizeLimiter,
  (req: Request, res: Response, next: NextFunction) => {
    const files = req.files;
    const uploadedFiles: string[] = [];

    if (!files) {
      return next();
    }

    Object.keys(files).forEach((key) => {
      const fileOrFiles = files[key];

      const fileList: UploadedFile[] = Array.isArray(fileOrFiles)
        ? fileOrFiles
        : [fileOrFiles];

      fileList.forEach((file) => {
        uploadedFiles.push(file.name);
        const filePath = path.join(__dirname, "files", file.name);
        file.mv(filePath, (err: Error) => {
          if (err)
            return res.status(500).json({ status: "error", message: err });
        });
      });
    });

    return res.json({
      status: "success",
      // Si es solo un archivo colocarias: file.name
      message: uploadedFiles, // uploadedFiles si son varios archivos
    });
  },
);
```

### Midleware Ext Limiter

-Este middleware sirve para darle que tipo de extencion queres png, jpeg, etc etc

```ts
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
```

### Middleware File Size Limiter

Este middleware sirve para el limite de peso de la imagen

```ts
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
```

### Middleware file payload exist

Este middleware controla si no hay una imagen cargada dara error

```ts
import { Request, Response, NextFunction } from "express";

const filesPayloadExists = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.files) {
    return res.status(400).json({
      status: "error",
      message: "Missing files",
    });
  }

  next();
};

export default filesPayloadExists;
```

## HTML Y JAVASCRIPT

-Primero en nodejs establecemos la ruta inicial

```ts
app.get("/", (req: Request, res: Response) => {
  return res.sendFile(path.join(__dirname, "index.html"));
});
```

Y en el index.html colocamos:

```html
<body>
  <h1>Node js file uploader</h1>
  <form id="uploadForm" enctype="multipart/form-data">
    <input type="file" id="myFiles" accept="image/*" multiple />
    <button>Submit</button>
  </form>
  <h3></h3>
  <h2></h2>
</body>
```

-Y en el javascript:

```js
const form = document.getElementById("uploadForm");

const sendFiles = async () => {
  const input = document.getElementById("myFiles");
  const formData = new FormData();

  for (const file of input.files) {
    formData.append("files", file);
  }

  const response = await fetch("http://localhost:4000/upload", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  document.querySelector("h2").textContent = `Status: ${data.status}`;
  document.querySelector("h3").textContent = data.message;

  console.log(data);
};

form.addEventListener("submit", (e) => {
  e.preventDefault();
  sendFiles();
});
```

## React usando formData / multi/part multer 

```tsx
import { useState } from "react";
import axios from "axios";

const UploadImage = () => {
  const [image, setImage] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!image) return;

    const formData = new FormData();

    formData.append("files", image);

    const { data } = await axios.post("http://localhost:4000/upload", formData);

    console.log(data);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          if (e.target.files) {
            setImage(e.target.files[0]);
          }
        }}
      />

      <button>Subir imagen</button>
    </form>
  );
};

export default UploadImage;
```

## React query

-Servicio

```ts
export const uploadUser = async (formData: FormData) => {
  const { data } = await axios.post("/upload", formData);

  return data;
};
```

-Hook

```ts
import { useMutation } from "@tanstack/react-query";

export const useUploadUser = () => {
  return useMutation({
    mutationFn: uploadUser,
  });
};
```

# Metodo 2 Multer + sharp + cloudinary

```bash
pnpm install cloudinary
```

```bash
pnpm install multer
```

```bash
pnpm install sharp
```

-Middleware de multer

```ts
import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
});

export default upload;
```

-Utils cloudinary configuracion

```ts
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
dotenv.config();

cloudinary.config({
  cloud_name: "db4yerdo5",
  api_key: "627518469261258",
  api_secret: "QtyVnsO3wKq0hEPOg_TqaT0JpV0",
});

export default cloudinary;
```

-Ejemplo de ruta

```ts
authRouter.post(
  "/profile-user",
  protectRoute,
  upload.single("image"),
  createUser,
);
```

-Ejemplo de ruta

```ts
const createUser = async (req: Request, res: Response) => {
  const image = req.file;
  const { username, email, age } = req.body;

  if (!image) {
    return res.status(400).json({
      message: "Image is required",
    });
  }

  try {
    const optimizedImageBuffer = await sharp(image.buffer)
      .resize({ width: 800, height: 800, fit: "inside" })
      .toFormat("jpeg", { quality: 80 })
      .toBuffer();

    const fileuri = `data:image/jpeg;base64,${optimizedImageBuffer.toString(
      "base64",
    )}`;

    const cloudResponse = await cloudinary.uploader.upload(fileuri);

    const user = await User.create({
      username,
      email,
      age,
      image: cloudResponse.secure_url,
    });

    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};
```

-Index solo añadimos este detalle:

```ts
app.use(express.json({ limit: "5mb" }));
```

-Cloudinary opciones STREAM

```ts
const result = await new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    { folder: "profiles" },
    (error, result) => {
      if (error) return reject(error);
      resolve(result);
    },
  );

  stream.end(optimizedBuffer);
});
```

---
