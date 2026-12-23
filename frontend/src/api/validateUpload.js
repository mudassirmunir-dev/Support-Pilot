export function validateUpload(file) {
  if (!file) return "Choose a PDF to upload.";
  if (!/\.pdf$/i.test(file.name)) return "Only PDF files are supported.";
  if (!file.size) return "This PDF is empty. Choose another file.";
  if (file.size > 5 * 1024 * 1024) return "Choose a PDF of 5 MB or less.";
  return "";
}
