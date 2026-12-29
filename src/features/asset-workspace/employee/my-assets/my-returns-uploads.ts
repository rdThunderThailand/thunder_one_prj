import { ProfileFileUploadError, type ProfileFileUploadClient } from "../../services/asset-profile-file-upload";
import { completeReturnPhotoAction, reserveReturnPhotoAction, type MyReturnResult } from "./my-returns-actions";

function answer<T>(result: MyReturnResult<T>): T {
  if (!result.ok) throw new ProfileFileUploadError(result.code);
  return result.data;
}

/** Uploads a holder's return photos through the server actions, for a request and for the answer to a recall. */
export const MY_UPLOADS: ProfileFileUploadClient = {
  reserve: async (_context, input) => answer(await reserveReturnPhotoAction(input)),
  put: async (...args) => (await import("../../services/registration-upload-transport")).putRegistrationUpload(...args),
  complete: async (_context, uploadId) => answer(await completeReturnPhotoAction(uploadId)),
};
