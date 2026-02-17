import multer from "multer";
import path from "path";
// Check file type
const fileFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|gif/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (!mimetype || !extname) {
    req.fileValidationError =
      "Invalid file type. Only JPEG and PNG files are allowed.";
    return cb(null, false); // Reject file
  }
  cb(null, true);
};
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const ext = file.mimetype.split("/")[0];

    cb(null, "./public");
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}.${file.originalname}`);
  },
});

export const upload = multer({
  storage,
  fileFilter: fileFilter,
});
