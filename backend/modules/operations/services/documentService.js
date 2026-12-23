
import Project from "../../../models/Project.js";

import {
  getDownloadUrl,
  getViewUrl,
  uploadFilesToTigris,
  deleteFileFromTigris,
} from "../../../utils/tigrisHelper.js";

// ==================================================
// UPLOAD DOCUMENTS
// ==================================================

/**
 * Upload multiple files to Tigris.
 *
 * @param {Array} files - Files received from multer.
 * @param {string} folderPath - Destination folder in Tigris.
 * @returns {Promise<Array>} Uploaded document metadata.
 */
export const uploadDocuments = async (files, folderPath) => {
  if (!files?.length) {
    return [];
  }

  return await uploadFilesToTigris(files, folderPath);
};

// ==================================================
// DOCUMENT URL
// ==================================================

/**
 * Generate a view or download URL for a stored document.
 *
 * @param {Object} document - Document metadata containing key and originalName.
 * @param {"inline"|"attachment"} disposition
 * @returns {Promise<string>}
 */
export const getDocumentUrl = async (
  document,
  disposition = "attachment"
) => {
  if (!document?.key) {
    throw new Error("Document key is missing.");
  }

  if (disposition === "inline") {
    return await getViewUrl(
      document.key,
      document.originalName
    );
  }

  return await getDownloadUrl(
    document.key,
    document.originalName
  );
};

// ==================================================
// DELETE STORED DOCUMENT
// ==================================================

/**
 * Delete the actual file from Tigris.
 *
 * @param {string} key - Tigris object key.
 */
export const deleteStoredDocument = async (key) => {
  if (!key) {
    throw new Error("Document key is required.");
  }

  return await deleteFileFromTigris(key);
};

// ==================================================
// DELETE MULTIPLE STORED DOCUMENTS
// ==================================================

/**
 * Delete multiple files from Tigris.
 *
 * @param {Array} documents - Document metadata array.
 */
export const deleteStoredDocuments = async (documents = []) => {
  for (const document of documents) {
    if (document?.key) {
      await deleteFileFromTigris(document.key);
    }
  }
};

// ==================================================
// ADD DOCUMENTS TO PROJECT VAULT
// ==================================================

/**
 * Add uploaded document metadata to a Project-level vault field.
 *
 * Examples:
 * field = "purchaseDocuments"
 * field = "qcDocuments"
 *
 * @param {string} projectId
 * @param {string} field
 * @param {Array} documents
 */
export const addDocumentsToProject = async (
  projectId,
  field,
  documents
) => {
  if (!documents?.length) {
    return;
  }

  await Project.updateOne(
    { _id: projectId },
    {
      $push: {
        [`operationsData.${field}`]: {
          $each: documents,
        },
      },
    }
  );
};

// ==================================================
// REMOVE DOCUMENTS FROM PROJECT VAULT
// ==================================================

/**
 * Remove Project-level document metadata using Tigris object keys.
 *
 * @param {string} projectId
 * @param {string} field
 * @param {Array} documents
 */
export const removeDocumentsFromProject = async (
  projectId,
  field,
  documents = []
) => {
  const keys = documents
    .map((document) => document?.key)
    .filter(Boolean);

  if (!keys.length) {
    return;
  }

  await Project.updateOne(
    { _id: projectId },
    {
      $pull: {
        [`operationsData.${field}`]: {
          key: { $in: keys },
        },
      },
    }
  );
};
