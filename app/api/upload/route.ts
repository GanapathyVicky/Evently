import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { uploadImage } from "@/src/lib/cloudinary";

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    await requireOrg();
    const contentLength = request.headers.get("content-length");
    if (contentLength && Number(contentLength) > MAX_UPLOAD_BYTES) {
      return fail("Request body is too large", 413);
    }
    const formData = await request.formData();
    const file = formData.get("file");
    const folderValue = formData.get("folder");
    const folder =
      typeof folderValue === "string" && folderValue.startsWith("evently/")
        ? folderValue
        : "evently/events";

    if (!(file instanceof File) || file.size === 0) {
      return fail("A file is required", 400, { file: ["A file is required"] });
    }

    const url = await uploadImage(file, folder);
    return ok({ url }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
